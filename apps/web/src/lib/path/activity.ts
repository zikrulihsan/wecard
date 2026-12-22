/**
 * Kebiasaan harian di jalur level: target soal per hari dan hari beruntun.
 * Disimpan di perangkat (localStorage), jadi tamu yang belum masuk pun
 * merasakannya. Hasil level tamu juga dititip di sini supaya bisa disimpan
 * ke akun begitu ia masuk.
 */

/** Target harian: satu level (10 soal). Kecil supaya mudah dijaga tiap hari. */
export const DAILY_GOAL = 10;

const KEEP_DAYS = 60;

type ActivityLog = { days: Record<string, number>; best: number };

export type DailyStatus = {
  /** Soal yang dijawab hari ini. */
  today: number;
  goal: number;
  /** Hari beruntun sampai hari ini (atau kemarin, kalau hari ini belum main). */
  streak: number;
  /** true kalau beruntunnya masih menunggu main hari ini. */
  atRisk: boolean;
  best: number;
};

function activityKey(seriesSlug: string) {
  return `flipcard:path-activity:${seriesSlug}`;
}

function pendingKey(seriesSlug: string) {
  return `flipcard:path-pending:${seriesSlug}`;
}

/** Tanggal lokal perangkat, YYYY-MM-DD. */
export function dayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shiftDay(key: string, delta: number) {
  const [year, month, day] = key.split("-").map(Number);
  return dayKey(new Date(year, month - 1, day + delta));
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Penyimpanan penuh atau diblokir (mode privat): kebiasaan harian
    // cuma pelengkap, jadi diam saja.
  }
}

function readLog(seriesSlug: string): ActivityLog {
  const log = readJson<Partial<ActivityLog>>(activityKey(seriesSlug), {});
  return { days: log.days ?? {}, best: log.best ?? 0 };
}

function streakEndingAt(days: Record<string, number>, key: string) {
  let streak = 0;
  let cursor = key;
  while ((days[cursor] ?? 0) > 0) {
    streak += 1;
    cursor = shiftDay(cursor, -1);
  }
  return streak;
}

function statusFrom(log: ActivityLog, today: string): DailyStatus {
  const todayCount = log.days[today] ?? 0;
  const streak = todayCount > 0
    ? streakEndingAt(log.days, today)
    : streakEndingAt(log.days, shiftDay(today, -1));
  return {
    today: todayCount,
    goal: DAILY_GOAL,
    streak,
    atRisk: todayCount === 0 && streak > 0,
    best: Math.max(log.best, streak),
  };
}

export function readDailyStatus(seriesSlug: string): DailyStatus {
  return statusFrom(readLog(seriesSlug), dayKey());
}

/**
 * Catat soal yang baru dijawab. Mengembalikan status sebelum dan sesudah,
 * supaya layar selesai bisa merayakan target yang baru tercapai.
 */
export function recordActivity(seriesSlug: string, answered: number) {
  const today = dayKey();
  const log = readLog(seriesSlug);
  const before = statusFrom(log, today);
  if (answered <= 0) return { before, after: before };
  log.days[today] = (log.days[today] ?? 0) + answered;
  const oldest = shiftDay(today, -KEEP_DAYS);
  for (const key of Object.keys(log.days)) {
    if (key < oldest) delete log.days[key];
  }
  const after = statusFrom(log, today);
  log.best = after.best;
  writeJson(activityKey(seriesSlug), log);
  return { before, after };
}

/** Hasil level yang dimainkan tamu, menunggu disimpan setelah ia masuk. */
export type PendingResult = { sectionId: string; stage: number; correct: number; total: number };

export function readPendingResults(seriesSlug: string): PendingResult[] {
  const list = readJson<PendingResult[]>(pendingKey(seriesSlug), []);
  return Array.isArray(list) ? list : [];
}

/** Simpan hasil terbaik per level saja. */
export function addPendingResult(seriesSlug: string, result: PendingResult) {
  const list = readPendingResults(seriesSlug);
  const index = list.findIndex((item) => item.sectionId === result.sectionId && item.stage === result.stage);
  if (index < 0) list.push(result);
  else if (result.correct * list[index].total > list[index].correct * result.total) list[index] = result;
  writeJson(pendingKey(seriesSlug), list);
}

export function clearPendingResults(seriesSlug: string) {
  try {
    window.localStorage.removeItem(pendingKey(seriesSlug));
  } catch {
    // Lihat writeJson.
  }
}
