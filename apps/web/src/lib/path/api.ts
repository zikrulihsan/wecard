import type { DeckLanguage, DeckTheme, GameCard } from "@flipcard/types";
import { takeEarly } from "@/lib/cache";
import { assignStances } from "@/lib/cards/stance";
import { toGameCards } from "@/lib/cards/to-game-cards";
import { resolveDeckLanguage } from "@/lib/deck-language";
import { resolveDeckTheme } from "@/lib/deck-theme";
import { createClient } from "@/lib/supabase/client";
import { pathStars, pickMixed } from "@/lib/path/rules";

/**
 * Jalur level seri kuis (migration 00016): materi → topik → level → ujian
 * bab. Peta dan progres datang dari `path_map`; hasil main
 * disimpan lewat `record_path_result`.
 */

export type PathResult = {
  stars: number;
  passed: boolean;
  bestCorrect: number | null;
  bestTotal: number | null;
};

export type PathLevel = PathResult & { stage: number; cardTotal: number; free: boolean };
export type PathExam = PathResult & { cardTotal: number };

export type PathTopic = {
  id: string;
  name: string;
  icon: string | null;
  levels: PathLevel[];
  exam: PathExam;
};

export type PathVolume = {
  id: string;
  name: string;
  volume: number;
  theme: DeckTheme;
  priceIdr: number;
  owned: boolean;
  topics: PathTopic[];
};

export type PathMap = {
  id: string;
  slug: string;
  name: string;
  theme: DeckTheme;
  language: DeckLanguage;
  priceIdr: number;
  owned: boolean;
  volumes: PathVolume[];
};

export type PathNode =
  | { kind: "level"; volume: PathVolume; topic: PathTopic; level: PathLevel }
  | { kind: "exam"; volume: PathVolume; topic: PathTopic };

type RawResult = { stars?: number; passed?: boolean; best_correct?: number | null; best_total?: number | null };

function toResult(raw: RawResult | null | undefined): PathResult {
  return {
    stars: raw?.stars ?? 0,
    passed: raw?.passed ?? false,
    bestCorrect: raw?.best_correct ?? null,
    bestTotal: raw?.best_total ?? null,
  };
}

type RawMap = {
  id: string; slug: string; name: string; theme: unknown; language: unknown; price_idr: number; owned: boolean;
  volumes: {
    id: string; name: string; volume: number; theme: unknown; price_idr: number | null; owned: boolean;
    topics: {
      id: string; name: string; icon: string | null;
      levels: (RawResult & { stage: number; card_total: number; free: boolean })[] | null;
      exam: RawResult & { card_total: number };
    }[];
  }[];
};

export const PATH_MAP_KEY = "path-map:";

export function fetchPathMap(slug: string): Promise<PathMap | null> {
  const load = () => loadPathMap(slug);
  return takeEarly<PathMap | null>(PATH_MAP_KEY + slug)?.catch(load) ?? load();
}

export async function loadPathMap(slug: string): Promise<PathMap | null> {
  const { data, error } = await createClient().rpc("path_map", { p_slug: slug });
  if (error) throw error;
  if (!data) return null;
  const raw = data as RawMap;
  return {
    id: raw.id,
    slug: raw.slug,
    name: raw.name,
    theme: resolveDeckTheme(raw.theme),
    language: resolveDeckLanguage(raw.language),
    priceIdr: raw.price_idr,
    owned: raw.owned,
    volumes: (raw.volumes ?? []).map((volume) => ({
      id: volume.id,
      name: volume.name,
      volume: volume.volume,
      theme: resolveDeckTheme(volume.theme),
      priceIdr: volume.price_idr ?? 0,
      owned: raw.owned || volume.owned,
      topics: (volume.topics ?? []).map((topic) => ({
        id: topic.id,
        name: topic.name,
        icon: topic.icon,
        levels: (topic.levels ?? []).map((level) => ({
          ...toResult(level),
          stage: level.stage,
          cardTotal: level.card_total,
          free: level.free,
        })),
        exam: { ...toResult(topic.exam), cardTotal: topic.exam?.card_total ?? 0 },
      })),
    })),
  };
}

/** Level ke-n terbuka kalau semua level sebelumnya lulus. */
export function isLevelUnlocked(topic: PathTopic, level: PathLevel) {
  return topic.levels.every((other) => other.stage >= level.stage || other.passed);
}

/** Boleh dimainkan dari sisi akses (gratis atau sudah dibeli). */
export function canAccessLevel(volume: PathVolume, level: PathLevel) {
  return level.free || volume.owned;
}

export function isExamUnlocked(topic: PathTopic) {
  return topic.levels.length > 0 && topic.levels.every((level) => level.passed);
}

/**
 * Langkah yang paling masuk akal berikutnya, untuk tombol "Lanjutkan":
 * level terbuka pertama yang belum lulus (urut materi lalu topik), lalu
 * ujian bab yang sudah terbuka. `buy` artinya semua yang
 * gratis sudah lulus dan sisanya ada di paket. `volumeIndex` membatasi
 * pencarian ke satu materi lebih dulu (tab yang sedang dibuka).
 */
export type NextStep = { kind: "play"; node: PathNode } | { kind: "buy" } | { kind: "done" };

export function findNextStep(map: PathMap, volumeIndex?: number): NextStep {
  const ordered = volumeIndex === undefined
    ? map.volumes
    : [map.volumes[volumeIndex], ...map.volumes.filter((_, index) => index !== volumeIndex)].filter(Boolean);
  let lockedByPaywall = false;
  for (const volume of ordered) {
    for (const topic of volume.topics) {
      for (const level of topic.levels) {
        if (level.passed || !isLevelUnlocked(topic, level)) continue;
        if (canAccessLevel(volume, level)) return { kind: "play", node: { kind: "level", volume, topic, level } };
        lockedByPaywall = true;
      }
    }
  }
  for (const volume of ordered) {
    for (const topic of volume.topics) {
      if (topic.exam.passed || !isExamUnlocked(topic)) continue;
      if (volume.owned) return { kind: "play", node: { kind: "exam", volume, topic } };
      lockedByPaywall = true;
    }
  }
  return lockedByPaywall ? { kind: "buy" } : { kind: "done" };
}

/** Total bintang yang sudah didapat dan yang bisa didapat. */
export function countStars(map: PathMap) {
  let earned = 0;
  let max = 0;
  for (const volume of map.volumes) {
    for (const topic of volume.topics) {
      for (const level of topic.levels) {
        earned += level.stars;
        max += 3;
      }
    }
  }
  return { earned, max };
}

const CARD_COLUMNS = "id, content_text, card_type, difficulty, special_kind, details, level, path_level, sort_order, section:sections!inner(name, slug, sort_order, category_id)";

type CardQueryRow = {
  id: string; content_text: string; card_type: unknown; difficulty: unknown; special_kind: unknown;
  details: unknown; level: unknown; path_level: number | null; sort_order: number;
  section: { name: string; slug: string; sort_order: number; category_id: string } | { name: string; slug: string; sort_order: number; category_id: string }[] | null;
};

function toCards(rows: CardQueryRow[]) {
  return rows
    .map((row) => {
      const section = Array.isArray(row.section) ? row.section[0] : row.section;
      return {
        ...row,
        section_name: section?.name ?? "",
        section_slug: section?.slug ?? "",
        categoryId: section?.category_id ?? "",
        sectionOrder: section?.sort_order ?? 0,
      };
    })
    .sort((a, b) => a.sectionOrder - b.sectionOrder || (a.path_level ?? 0) - (b.path_level ?? 0) || a.sort_order - b.sort_order);
}

/** Kartu satu level atau seluruh topik (untuk ujian bab). RLS menyaring yang terkunci. */
export async function fetchTopicCards(topicId: string, stage?: number): Promise<GameCard[]> {
  let query = createClient().from("cards").select(CARD_COLUMNS).eq("section_id", topicId);
  query = stage === undefined ? query.not("path_level", "is", null) : query.eq("path_level", stage);
  const { data, error } = await query;
  if (error) throw error;
  return assignStances(toGameCards(toCards((data ?? []) as CardQueryRow[])));
}

/**
 * Soal latihan campuran dari semua materi. RLS menyaring yang terkunci, jadi
 * yang belum membeli mendapat soal gratis saja. Daftar id diambil dulu,
 * supaya isi kartu yang diunduh hanya yang terpilih.
 */
export async function fetchMixedCards(map: PathMap, { volumeId, max, skip = [] }: {
  /** Hanya dari satu materi. */
  volumeId?: string;
  max?: number;
  /** Soal yang baru saja dimainkan; tetap dipakai kalau sisanya tidak cukup. */
  skip?: string[];
} = {}): Promise<{ cards: GameCard[]; volumeOf: Record<string, string>; topicOf: Record<string, string> }> {
  const volumeIds = volumeId ? [volumeId] : map.volumes.map((volume) => volume.id);
  const { data: index, error: indexError } = await createClient()
    .from("cards")
    .select("id, section_id, section:sections!inner(category_id)")
    .in("section.category_id", volumeIds)
    .eq("is_hidden", false);
  if (indexError) throw indexError;
  const rows = (index ?? []).map((row) => {
    const section = Array.isArray(row.section) ? row.section[0] : row.section;
    return { id: row.id as string, topicId: row.section_id as string, categoryId: section?.category_id as string | undefined };
  });
  const pools = volumeIds.map((id) => rows.filter((row) => row.categoryId === id).map((row) => row.id));
  const fresh = pools.map((pool) => pool.filter((id) => !skip.includes(id)));
  const enough = fresh.every((pool) => pool.length >= Math.ceil((max ?? 0) / volumeIds.length));
  const ids = pickMixed(enough ? fresh : pools, max);
  if (ids.length === 0) return { cards: [], volumeOf: {}, topicOf: {} };
  const { data, error } = await createClient().from("cards").select(CARD_COLUMNS).in("id", ids);
  if (error) throw error;
  const picked = rows.filter((row) => ids.includes(row.id));
  const volumeOf = Object.fromEntries(picked.map((row) => [row.id, row.categoryId ?? ""]));
  const topicOf = Object.fromEntries(picked.map((row) => [row.id, row.topicId]));
  return { cards: assignStances(toGameCards(toCards((data ?? []) as CardQueryRow[]))), volumeOf, topicOf };
}

/**
 * Kartu satu jenis soal di satu volume (mode "Per jenis soal"): kartu jalur
 * dan soal tambahan yang details.deck-nya sama. RLS menyaring yang terkunci,
 * jadi pemain yang belum membeli hanya mendapat soal gratisnya.
 */
export async function fetchDeckCards(volumeId: string, deck: string): Promise<GameCard[]> {
  const { data, error } = await createClient()
    .from("cards")
    .select(CARD_COLUMNS)
    .eq("section.category_id", volumeId)
    .eq("details->>deck", deck)
    .eq("is_hidden", false);
  if (error) throw error;
  // Urut dari mudah ke sulit, lintas topik jalur dan section soal tambahan.
  const rows = toCards((data ?? []) as CardQueryRow[])
    .sort((a, b) => Number(a.level ?? 0) - Number(b.level ?? 0) || a.id.localeCompare(b.id));
  return assignStances(toGameCards(rows));
}

export type RecordOutcome =
  | { ok: true; stars: number; passed: boolean; firstPass: boolean }
  | { ok: false; code: string };

export async function recordPathResult(
  map: PathMap,
  node: PathNode,
  correct: number,
  total: number
): Promise<RecordOutcome> {
  const { data, error } = await createClient().rpc("record_path_result", {
    p_series: map.id,
    p_kind: node.kind,
    p_section: node.topic.id,
    p_stage: node.kind === "level" ? node.level.stage : 0,
    p_correct: correct,
    p_total: total,
  });
  if (error) return { ok: false, code: error.message };
  const result = data as { ok: boolean; code?: string; stars?: number; passed?: boolean; first_pass?: boolean };
  if (!result?.ok) return { ok: false, code: result?.code ?? "unknown" };
  return { ok: true, stars: result.stars ?? 0, passed: result.passed ?? false, firstPass: result.first_pass ?? false };
}

/** Hasil level yang belum masuk ke server (main sebagai tamu). */
export type LocalLevelResult = { sectionId: string; stage: number; correct: number; total: number };

/**
 * Tempelkan hasil level lokal ke peta, supaya tamu melihat bintang dan
 * kemajuannya sendiri. Hanya menaikkan, tidak pernah menurunkan hasil server.
 */
export function applyLocalResults(map: PathMap, results: LocalLevelResult[]): PathMap {
  if (results.length === 0) return map;
  return {
    ...map,
    volumes: map.volumes.map((volume) => ({
      ...volume,
      topics: volume.topics.map((topic) => ({
        ...topic,
        levels: topic.levels.map((level) => {
          const local = results.find((item) => item.sectionId === topic.id && item.stage === level.stage);
          if (!local || local.total !== level.cardTotal) return level;
          const stars = pathStars(local.correct, local.total);
          if (stars <= level.stars) return level;
          return { ...level, stars, passed: level.passed || stars >= 1, bestCorrect: local.correct, bestTotal: local.total };
        }),
      })),
    })),
  };
}

/** Simpan hasil tamu ke akun setelah ia masuk. Mengembalikan jumlah yang tersimpan. */
export async function saveLocalResults(map: PathMap, results: LocalLevelResult[]) {
  let saved = 0;
  for (const result of results) {
    const volume = map.volumes.find((item) => item.topics.some((topic) => topic.id === result.sectionId));
    const topic = volume?.topics.find((item) => item.id === result.sectionId);
    const level = topic?.levels.find((item) => item.stage === result.stage);
    if (!volume || !topic || !level) continue;
    const outcome = await recordPathResult(map, { kind: "level", volume, topic, level }, result.correct, result.total);
    if (outcome.ok) saved += 1;
  }
  return saved;
}
