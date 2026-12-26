import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { m, useReducedMotion } from "framer-motion";
import { ChevronDown, Crown, Layers, Lock, Medal, Play, RotateCcw, Shuffle, Star, X } from "lucide-react";
import type { CardTimerSettings, DeckTheme, GameCard } from "@flipcard/types";
import { cachedPremiumCatalog } from "@/lib/premium";
import { WonFan } from "@/components/game/won-fan";
import { LocalPlay } from "@/components/game/local-play";
import { PackScreen, packShown } from "@/components/game/pack";
import { scoreQuiz } from "@/components/game/quiz-score";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardLoader } from "@/components/ui/card-loader";
import { LoadError } from "@/components/ui/load-error";
import { BackLink } from "@/components/nav/back-link";
import { LevelTimerPicker } from "@/components/premium/level-timer-picker";
import { PathLink } from "@/components/premium/path-link";
import { TrialCard, TrialDone, TrialPickCard, TrialPickScreen } from "@/components/premium/trial-result";
import { OPTION_LETTERS } from "@/lib/cards/formats";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { prepareSounds } from "@/lib/game/sounds";
import { useT } from "@/lib/i18n";
import {
  DAILY_GOAL,
  addPendingResult,
  clearPendingResults,
  readDailyStatus,
  readPendingResults,
  recordActivity,
} from "@/lib/path/activity";
import { levelTimerSettings, useLevelTimer } from "@/lib/path/level-timer";
import {
  MIXED_PICK,
  SECOND_ROUND_CARDS,
  buildTrial,
  hasPickRound,
  isExamSeries,
  isTrialing,
  limitFree,
  readTrial,
  saveTrial,
  type Trial,
} from "@/lib/path/trial";
import { trackTrialPick, trackTrialResult, type OfferSource } from "@/lib/analytics";
import practiceIndex from "@/content/latihan-per-jenis.json";
import {
  applyLocalResults,
  canAccessLevel,
  countStars,
  fetchDeckCards,
  fetchMixedCards,
  fetchPathMap,
  fetchTopicCards,
  findNextStep,
  isExamUnlocked,
  isLevelUnlocked,
  recordPathResult,
  saveLocalResults,
  type PathLevel,
  type PathMap,
  type PathNode,
  type PathTopic,
  type PathVolume,
  type RecordOutcome,
} from "@/lib/path/api";
import {
  EXAM_MAX_CARDS,
  MIXED_MAX_CARDS,
  PASS_PERCENT,
  SECONDS_PER_CARD,
  TWO_STAR_PERCENT,
  passMark,
  pathStars,
  pickExamCards,
} from "@/lib/path/rules";
import { formatIdr } from "@/lib/pricing";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { cn } from "@/lib/utils";
import NotFound from "@/pages/not-found";

type LoadState = { status: "loading" | "error" | "ready"; map?: PathMap | null };
type Playing = {
  node: PathNode;
  cards: GameCard[];
  timer?: CardTimerSettings;
  attempt: number;
  /** Ulangi soal yang salah: tidak dinilai ke server, hanya latihan. */
  review?: boolean;
};
type Notice = { text: string; buy?: boolean; trial?: boolean };
type PracticeDeck = { slug: string; name: string; description: string; total: number; free: number };
type Practice = {
  /** Dek per jenis soal; kosong untuk latihan campuran semua materi. */
  source?: { volume: PathVolume; deck: PracticeDeck };
  cards: GameCard[];
  /** Semua kartu yang dimainkan di putaran penuh, untuk "Ulangi dek". */
  deckCards: GameCard[];
  attempt: number;
  /** Belum membeli: hanya soal gratis yang ikut. */
  sample: boolean;
  /** Ulangi soal yang salah. */
  review?: boolean;
  /** Latihan campuran: materi (volume) tiap kartu. */
  volumeOf?: Record<string, string>;
  /** Latihan campuran: topik tiap kartu. */
  topicOf?: Record<string, string>;
  /** Putaran gratis; yang kedua dari materi pilihan pemain (`pick`). */
  trial?: { round: 1 } | { round: 2; first: Trial; pick: string };
};

/** Semua soal satu materi: yang ada di jalur dan yang hanya di mode per jenis soal. */
function volumeTotal(map: PathMap, volume: PathVolume) {
  const decks = practiceDecks(map.slug, volume).reduce((count, deck) => count + deck.total, 0);
  const path = volume.topics.reduce((count, topic) => count + topic.exam.cardTotal, 0);
  return Math.max(decks, path);
}

/** Dek mode "Per jenis soal" (dibuat bank_build.py) untuk satu volume seri. */
function practiceDecks(seriesSlug: string, volume: PathVolume): PracticeDeck[] {
  if (practiceIndex.series !== seriesSlug) return [];
  return practiceIndex.volumes.find((item) => item.volume === volume.volume)?.decks ?? [];
}

/** "Latihan SKD CPNS · Vol. 1: TWK — Wawasan Kebangsaan" → "TWK". */
function volumeTabLabel(map: PathMap, volume: PathVolume) {
  const prefix = `${map.name} · `;
  const name = volume.name.startsWith(prefix) ? volume.name.slice(prefix.length) : volume.name;
  const afterVolume = name.replace(/^Vol\.\s*\d+:\s*/, "");
  return afterVolume.split(" — ")[0] || name;
}

/** Seri dengan banyak volume memakai daftar chapter yang bisa dibuka, bukan tab. */
const MAX_VOLUME_TABS = 4;

/** Bagian nama setelah " — ": "Kelahiran — Tahun Gajah & Masa Kecil" → "Tahun Gajah & Masa Kecil". */
function volumeSubtitle(volume: PathVolume) {
  return volume.name.split(" — ").slice(1).join(" — ");
}

/** Nama panjang tiap volume menurut id. */
function volumeNames(map: PathMap) {
  return Object.fromEntries(map.volumes.map((volume) => [volume.id, volumeSubtitle(volume)]));
}

/** Jawaban benar (atau terbaik, untuk soal berpoin) dalam bentuk teks. */
function answerText(card: GameCard) {
  const options = card.details?.options ?? [];
  const scores = card.details?.scores;
  const index = scores ? scores.indexOf(Math.max(...scores)) : card.details?.correctIndex ?? 0;
  return `${OPTION_LETTERS[index] ?? ""}. ${options[index] ?? card.details?.answer ?? ""}`;
}

function StarRow({ stars, className, size = "size-3" }: { stars: number; className?: string; size?: string }) {
  return (
    <span className={cn("flex items-center justify-center gap-0.5", className)} aria-hidden>
      {[1, 2, 3].map((value) => (
        <Star
          key={value}
          className={cn(size, value <= stars ? "fill-amber-400 text-amber-400" : "text-neutral-300")}
        />
      ))}
    </span>
  );
}


/**
 * Jalur level seri kuis, dibuka dari halaman seri. Tiap materi (volume) jadi
 * tab, tiap topik (section) berisi level 1..n lalu ujian bab, dan di bawahnya
 * latihan campuran. Yang belum membeli mendapat dua putaran gratis
 * (lib/path/trial.ts) tanpa harus masuk; hasilnya dititip di perangkat dan
 * disimpan ke akun begitu ia masuk.
 * Tombol "Lanjutkan", target harian, dan hari beruntun membuat orang tahu
 * harus mulai dari mana dan punya alasan kembali besok.
 */
/**
 * Dipasang di halaman detail seri (/seri/:slug): `top` (banner) dan `middle`
 * (kartu beli) dari halaman detail, lalu tombol main, daftar level, dan per
 * jenis soal di bawahnya. Rute lama /seri/:slug/jalur dialihkan ke sana.
 */
export type PathEmbed = {
  slug: string;
  top: ReactNode;
  middle: ReactNode;
  /** Bilah di tepi bawah halaman daftar; tidak ikut ke layar main. */
  bar: ReactNode;
  /** `volumeId`: materi yang langsung terpilih di lembar bayar. */
  onBuy: (from: OfferSource, volumeId?: string) => void;
  refresh: number;
};

export default function PathPage({ embed }: { embed?: PathEmbed } = {}) {
  const t = useT();
  const navigate = useNavigate();
  const { slug: routeSlug = "" } = useParams();
  const slug = embed?.slug ?? routeSlug;
  const embedRefresh = embed?.refresh ?? 0;
  const [searchParams, setSearchParams] = useSearchParams();
  const signedIn = useSignedIn();
  // Dibuka dari episode di halaman detail seri (?topik=<section>&main=1):
  // langsung main level berikutnya di topik itu, tanpa singgah di peta.
  // Tanpa topik (?main=1 saja, dari tombol "Mulai mainkan gratis"): langkah berikutnya di seluruh jalur.
  const autoTopic = useRef(searchParams.get("topik") || searchParams.get("main") === "1"
    ? { id: searchParams.get("topik") ?? "", play: searchParams.get("main") === "1" }
    : null);
  // ?campur=1 (tombol coba gratis di landing): langsung latihan campuran.
  const autoMixed = useRef(searchParams.get("campur") === "1");
  const [autoPending, setAutoPending] = useState(() => searchParams.get("main") === "1" || searchParams.get("campur") === "1");
  const fromDetail = useRef(false);
  const startRef = useRef<((map: PathMap, node: PathNode) => Promise<void>) | null>(null);
  const mixedRef = useRef<((map: PathMap) => void) | null>(null);
  const openRef = useRef<((map: PathMap, request: { id: string; play: boolean }) => void) | null>(null);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState(() => Math.max(0, Number(searchParams.get("materi") ?? "1") - 1) || 0);
  // Chapter yang dibuka di seri bervolume banyak; undefined = belum memilih, ikut langkah berikutnya.
  const [chapters, setChapters] = useState<number[] | undefined>(() => (searchParams.has("materi") ? [tab] : undefined));
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Soalnya sedang diunduh: bungkus kartunya sudah tampil, berwarna tema ini. */
  const [opening, setOpening] = useState<DeckTheme | null>(null);
  const openingId = useRef(0);
  const [mode, setMode] = useState<"path" | "type">(() => (searchParams.get("mode") === "jenis" ? "type" : "path"));
  const [practice, setPractice] = useState<Practice | null>(null);
  const [levelTimer, setLevelTimer] = useLevelTimer();

  // Menekan yang terkunci: tawarkan langsung kalau lembar bayarnya ada di halaman ini.
  function askToBuy(text: string) {
    if (embed) embed.onBuy("locked");
    else setNotice({ text, buy: true });
  }
  const buyRef = useRef(askToBuy);
  useEffect(() => { buyRef.current = askToBuy; });

  // Episode dari halaman detail: buka tab topiknya, lalu main level terbuka
  // berikutnya (atau ujian bab kalau semua level lulus). Kalau terkunci,
  // tampilkan petanya di topik itu dengan pesan kenapa.
  function openFromDetail(loaded: PathMap, request: { id: string; play: boolean }) {
    setSearchParams((params) => {
      params.delete("topik");
      params.delete("main");
      return params;
    }, { replace: true });
    const trial = readTrial(slug);
    // Belum membeli dan belum tes: semua ajakan main berawal dari tes.
    if (request.play && isTrialing(loaded) && !trial) {
      mixedRef.current?.(loaded);
      return;
    }
    const map = limitFree(signedIn !== true ? applyLocalResults(loaded, readPendingResults(slug)) : loaded, trial);
    if (!request.id) {
      const step = findNextStep(map);
      if (step.kind === "play") {
        fromDetail.current = true;
        startRef.current?.(map, step.node).finally(() => setAutoPending(false));
      } else {
        setAutoPending(false);
      }
      return;
    }
    const volume = map.volumes.find((item) => item.topics.some((topic) => topic.id === request.id));
    const topic = volume?.topics.find((item) => item.id === request.id);
    if (volume) {
      setTab(map.volumes.indexOf(volume));
      setChapters([map.volumes.indexOf(volume)]);
    }
    const scroll = () => window.setTimeout(() => document.getElementById(`topik-${request.id}`)?.scrollIntoView({ block: "center" }), 60);
    if (!volume || !topic || !request.play) {
      setAutoPending(false);
      scroll();
      return;
    }
    const level = topic.levels.find((item) => !item.passed && isLevelUnlocked(topic, item));
    const node: PathNode | null = level && canAccessLevel(volume, level) ? { kind: "level", volume, topic, level }
      : !level && volume.owned && isExamUnlocked(topic) && !topic.exam.passed ? { kind: "exam", volume, topic }
      : null;
    if (!node) {
      setAutoPending(false);
      if (level) askToBuy(t.path.lockedPaid);
      scroll();
      return;
    }
    fromDetail.current = true;
    startRef.current?.(map, node).finally(() => setAutoPending(false));
  }

  useEffect(() => {
    let active = true;
    fetchPathMap(slug)
      .then((map) => {
        if (!active) return;
        setState({ status: "ready", map });
        if (autoMixed.current) {
          autoMixed.current = false;
          if (map) mixedRef.current?.(map);
          else setAutoPending(false);
          return;
        }
        const request = autoTopic.current;
        if (request && map) {
          autoTopic.current = null;
          openRef.current?.(map, request);
        }
      })
      .catch((cause) => {
        console.error("[jalur] gagal memuat peta", cause);
        if (active) setState({ status: "error" });
      });
    return () => { active = false; };
    // signedIn dan embedRefresh ikut dependensi: progres dan kepemilikan
    // berubah setelah masuk atau setelah pembayaran lunas.
  }, [slug, reload, signedIn, embedRefresh]);

  // Supaya bunyinya sudah siap saat tombol mulai diketuk.
  useEffect(() => { prepareSounds(); }, []);
  const refresh = useCallback(() => setReload((value) => value + 1), []);

  // Hasil yang dimainkan sebagai tamu disimpan ke akun begitu ia masuk.
  useEffect(() => {
    if (signedIn !== true || !state.map) return;
    const pending = readPendingResults(slug);
    if (pending.length === 0) return;
    let active = true;
    saveLocalResults(state.map, pending)
      .then((saved) => {
        clearPendingResults(slug);
        if (active && saved > 0) {
          setNotice({ text: t.path.guestSaved(saved) });
          refresh();
        }
      })
      .catch((cause) => console.error("[jalur] hasil tamu belum tersimpan", cause));
    return () => { active = false; };
  }, [signedIn, state.map, slug, refresh, t]);

  /** Tampilkan bungkus seketika, unduh soalnya di belakangnya, lalu mulai main. */
  const openPack = useCallback(async <T,>(theme: DeckTheme, load: () => Promise<T>, play: (loaded: T) => void) => {
    const id = ++openingId.current;
    setNotice(null);
    setOpening(theme);
    try {
      const [loaded] = await Promise.all([load(), packShown()]);
      if (id !== openingId.current) return;
      play(loaded);
    } catch (cause) {
      if (id !== openingId.current) return;
      console.error("[jalur] gagal membuka soal", cause);
      // Kembali ke peta supaya pesannya terlihat.
      setPlaying(null);
      setPractice(null);
      setNotice({ text: t.path.loadCardsError });
    }
    setOpening(null);
  }, [t]);

  const start = useCallback((map: PathMap, node: PathNode) => openPack(node.volume.theme, async () => {
    const cards = node.kind === "level"
      ? await fetchTopicCards(node.topic.id, node.level.stage)
      : pickExamCards(await fetchTopicCards(node.topic.id));
    if (cards.length === 0) throw new Error("tidak ada kartu");
    return cards;
  }, (cards) => {
    setPractice(null);
    setPlaying({
      node,
      cards,
      // Timer level pilihan pemain; kalau habis, soal dihitung salah dan
      // pembahasan dibuka. Ujian bab selalu berwaktu.
      timer: node.kind === "level" ? levelTimerSettings(levelTimer) : { seconds: SECONDS_PER_CARD, autoAdvance: true },
      attempt: Date.now(),
    });
  }), [openPack, levelTimer]);

  useEffect(() => { startRef.current = start; }, [start]);
  useEffect(() => { openRef.current = openFromDetail; });

  const startPractice = useCallback((volume: PathVolume, deck: PracticeDeck) => openPack(volume.theme, () => fetchDeckCards(volume.id, deck.slug), (cards) => {
    if (cards.length === 0) {
      buyRef.current(t.path.typeLocked);
      return;
    }
    setPractice({
      source: { volume, deck },
      cards,
      deckCards: cards,
      attempt: Date.now(),
      sample: !volume.owned && cards.length < deck.total,
    });
  }), [openPack, t]);

  const startMixed = useCallback((map: PathMap) => openPack(map.theme, async () => {
    const mixed = await fetchMixedCards(map);
    if (mixed.cards.length === 0) throw new Error("tidak ada kartu");
    return mixed;
  }, ({ cards, volumeOf, topicOf }) => {
    setPractice({ cards, deckCards: cards, attempt: Date.now(), sample: false, volumeOf, topicOf, trial: isTrialing(map) ? { round: 1 } : undefined });
  }), [openPack]);

  /** Putaran gratis kedua, dari materi yang dipilih pemain. */
  function startPick(map: PathMap, first: Trial, pick: string) {
    const volume = map.volumes.find((item) => item.id === pick);
    trackTrialPick(slug, volume ? volumeTabLabel(map, volume) : MIXED_PICK);
    void openPack(volume?.theme ?? map.theme, async () => {
      const picked = await fetchMixedCards(map, { volumeId: volume?.id, max: SECOND_ROUND_CARDS, skip: first.seen });
      if (picked.cards.length === 0) throw new Error("tidak ada kartu");
      return picked;
    }, ({ cards, volumeOf, topicOf }) => {
      setPractice({ cards, deckCards: cards, attempt: Date.now(), sample: false, volumeOf, topicOf, trial: { round: 2, first, pick } });
    });
  }

  /** Keluar dari layar main. */
  function leavePlay() {
    openingId.current++;
    setOpening(null);
    setAutoPending(false);
    setPractice(null);
    setPlaying(null);
    // Dimulai dari episode di halaman detail: keluar kembali ke sana.
    if (fromDetail.current && !embed) {
      if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
      else navigate(`/seri/${slug}`, { replace: true });
    }
    fromDetail.current = false;
  }

  useEffect(() => {
    mixedRef.current = (map) => {
      setSearchParams((params) => {
        params.delete("campur");
        return params;
      }, { replace: true });
      // Tes gratis hanya sekali: yang sudah tes melihat hasilnya di halaman ini.
      if (isTrialing(map) && readTrial(slug)) setAutoPending(false);
      else startMixed(map).finally(() => setAutoPending(false));
    };
  });

  if (state.status === "ready" && !state.map) return <NotFound />;

  // Tamu: tempelkan hasil yang dititip di perangkat supaya kemajuannya terlihat.
  const trial = readTrial(slug);
  const map = state.map
    ? limitFree(signedIn !== true ? applyLocalResults(state.map, readPendingResults(slug)) : state.map, trial)
    : state.map;
  const trialing = Boolean(map && isTrialing(map));
  // Level gratis dari materi terlemah, selama belum lulus.
  const freeNode = map && trial && trialing ? freeLevel(map, trial) : null;
  const pagePath = embed ? `/seri/${slug}` : `/seri/${slug}/jalur`;
  // Di halaman detail lembar bayar muncul di atas layar yang sedang dibuka.
  const goBuy = embed
    ? (from: OfferSource = "locked", volumeId?: string) => {
      setNotice(null);
      embed.onBuy(from, volumeId);
    }
    : () => navigate(`/seri/${slug}`);
  const goSignIn = () => navigate(`/login?redirect=${encodeURIComponent(pagePath)}`);
  const buyLink = (className: string, children: ReactNode) => embed
    ? <button type="button" onClick={() => goBuy()} className={cn("w-full text-left", className)}>{children}</button>
    : <Link to={`/seri/${slug}`} className={className}>{children}</Link>;

  // Tampil di atas layar yang sedang dibuka, sampai layar mainnya siap.
  const pack = (opening || autoPending) && (
    <PackScreen
      theme={opening ?? map?.theme ?? cachedPremiumCatalog()?.find((series) => series.slug === slug)?.volumes[0]?.theme}
      seriesSlug={slug}
      quizMode
      onExit={leavePlay}
    />
  );

  if (practice && map) {
    const { source, cards, attempt, sample, review } = practice;
    const pickedId = practice.trial?.round === 2 ? practice.trial.pick : null;
    const picked = map.volumes.find((item) => item.id === pickedId);
    return (
      <>
      {pack}
      <LocalPlay
        key={attempt}
        theme={source?.volume.theme ?? picked?.theme ?? map.theme}
        language={map.language}
        cards={cards}
        play={source ? { source: "series_practice", deck: `${slug}/${source.deck.slug}` } : { source: "series_mixed", deck: slug }}
        seriesSlug={slug}
        badge={review ? t.path.reviewBadge : picked ? volumeTabLabel(map, picked) : !source ? t.path.mixed : sample ? t.path.typeSampleBadge : source.deck.name}
        timer={levelTimerSettings(levelTimer)}
        quiz
        onExit={() => setPractice(null)}
        renderDone={(results) => practice.trial && !review && state.map ? (
          <TrialOutcome
            key={attempt}
            map={state.map}
            practice={practice}
            results={results}
            onBuy={(volumeId) => goBuy("trial_result", volumeId)}
            onPick={(first, pick) => startPick(map, first, pick)}
            onReview={(wrong) => setPractice({ ...practice, cards: wrong, attempt: Date.now(), review: true })}
            onFree={(node) => { setPractice(null); start(map, node); }}
            onBack={(volumeIndex) => { setPractice(null); setTab(volumeIndex); window.scrollTo(0, 0); }}
          />
        ) : (
          <PracticeDone
            seriesSlug={slug}
            theme={source?.volume.theme ?? map.theme}
            practice={practice}
            results={results}
            onRetry={() => !source ? startMixed(map) : setPractice({ ...practice, cards: practice.deckCards, attempt: Date.now(), review: false })}
            onReview={(wrong) => setPractice({ ...practice, cards: wrong, attempt: Date.now(), review: true })}
            onBack={() => setPractice(null)}
            map={map}
            onBuy={() => goBuy()}
          />
        )}
      />
      </>
    );
  }

  if (playing && map) {
    const { node, cards, timer, attempt, review } = playing;
    const theme = node.volume.theme;
    const label = review ? t.path.reviewBadge
      : node.kind === "level" ? t.path.level(node.level.stage)
      : t.path.exam;
    return (
      <>
      {pack}
      <LocalPlay
        key={attempt}
        theme={theme}
        language={map.language}
        cards={cards}
        play={{ source: `series_${node.kind}`, deck: slug }}
        seriesSlug={slug}
        badge={label}
        timer={timer}
        quiz
        onExit={leavePlay}
        renderDone={(results) => review ? (
          <ReviewDone
            seriesSlug={slug}
            map={map}
            node={node}
            cards={cards}
            results={results}
            attempt={attempt}
            onBack={() => setPlaying(null)}
            onStart={(next) => start(map, next)}
            onBuy={() => goBuy()}
          />
        ) : (
          <PathDone
            seriesSlug={slug}
            map={map}
            node={node}
            cards={cards}
            results={results}
            attempt={attempt}
            signedIn={signedIn === true}
            onSaved={refresh}
            onRetry={() => start(map, node)}
            onReview={(wrong) => setPlaying({ node, cards: wrong, attempt: Date.now(), review: true })}
            onBack={() => setPlaying(null)}
            onStart={(next) => start(map, next)}
            onSignIn={goSignIn}
            onBuy={() => goBuy("free_level")}
          />
        )}
      />
      </>
    );
  }

  const lastVolume = (map?.volumes.length ?? 1) - 1;
  const asChapters = (map?.volumes.length ?? 0) > MAX_VOLUME_TABS;
  const upcoming = map && asChapters ? findNextStep(map) : null;
  const upcomingIndex = map && upcoming?.kind === "play" ? map.volumes.indexOf(upcoming.node.volume) : -1;
  // Tidak ada yang bisa dimainkan: semua tertutup, supaya yang terlihat bukan deretan gembok.
  const openChapters = chapters ?? (upcomingIndex >= 0 ? [upcomingIndex] : []);
  const volumeIndex = Math.min(asChapters ? Math.max(0, upcomingIndex) : tab, lastVolume);
  const volume = map?.volumes[volumeIndex];
  const theme = map ? deckThemeStyle(map.theme) : null;
  const stars = map ? countStars(map) : null;
  const daily = readDailyStatus(slug);
  const nextStep = map ? findNextStep(map, volumeIndex) : null;
  const decks = volume && !asChapters ? practiceDecks(slug, volume) : [];
  // Ajakan menyimpan progres baru berarti setelah main sekali.
  const played = Boolean(stars && stars.earned > 0) || daily.streak > 0 || daily.today > 0;

  /** Yang terkunci: sebelum tes, jelaskan dan tawarkan tesnya; sesudahnya, buka lembar bayar. */
  function lockedTap(map: PathMap) {
    if (isTrialing(map) && !trial) setNotice({ text: t.trialTest.lockedFirst(MIXED_MAX_CARDS), trial: true });
    else askToBuy(t.path.lockedPaid);
  }

  function openLevel(map: PathMap, volume: PathVolume, topic: PathTopic, level: PathLevel) {
    if (!canAccessLevel(volume, level)) {
      lockedTap(map);
      return;
    }
    if (!isLevelUnlocked(topic, level)) {
      setNotice({ text: t.path.lockedPrevious });
      return;
    }
    start(map, { kind: "level", volume, topic, level });
  }

  // Chapter lain dibiarkan apa adanya, jadi halaman tidak bergeser saat satu baris ditekan.
  function toggleChapter(index: number) {
    setChapters(openChapters.includes(index) ? openChapters.filter((item) => item !== index) : [...openChapters, index]);
  }

  function openExam(map: PathMap, volume: PathVolume, topic: PathTopic) {
    if (!volume.owned) {
      askToBuy(t.path.lockedPaid);
      return;
    }
    if (!isExamUnlocked(topic)) {
      setNotice({ text: t.path.lockedLevels });
      return;
    }
    start(map, { kind: "exam", volume, topic });
  }

  function topicList(map: PathMap, volume: PathVolume, flat = false) {
    return volume.topics.map((topic) => (
      <TopicPath
        key={topic.id}
        volume={volume}
        topic={topic}
        flat={flat}
        highlight={nextStep?.kind === "play" && nextStep.node.kind === "level" && nextStep.node.topic.id === topic.id ? nextStep.node.level.stage : null}
        onLevel={(level) => openLevel(map, volume, topic, level)}
        onExam={() => openExam(map, volume, topic)}
      />
    ));
  }

  return (
    <div
      style={map ? deckThemeVars(map.theme) : undefined}
      className="relative isolate min-h-dvh bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-4 py-8 pb-32"
    >
      {pack}
      <div className="mx-auto max-w-screen-sm space-y-5">
        {embed ? embed.top : <BackLink href={`/seri/${slug}`} right={<LanguageSwitcher />}>{map?.name ?? "FlipCard"}</BackLink>}
        {state.status === "loading" ? <CardLoader label={t.path.loading} /> :
          state.status === "error" || !map || !theme || !volume || !stars || !nextStep ? (
            <LoadError title={t.path.notFound} onRetry={() => { setState({ status: "loading" }); refresh(); }} />
          ) : (
            <>
              {embed && (
                <>
                  <div className="space-y-2">
                    {trialing && trial && hasPickRound(slug) && !trial.second ? (
                      <TrialPickCard trial={trial} names={volumeNames(map)} onPick={(pick) => startPick(map, trial, pick)} />
                    ) : trialing && trial ? (
                      <TrialCard
                        slug={slug}
                        trial={trial.second?.result ?? trial}
                        freeCount={freeNode?.level.cardTotal ?? 0}
                        topicName={freeNode?.topic.name ?? ""}
                                    onFree={() => { if (freeNode) start(map, freeNode); }}
                        onBuy={() => goBuy("trial_result", trial.second && trial.second.pick !== MIXED_PICK ? trial.second.pick : undefined)}
                      />
                    ) : (
                      <PathLink
                        seriesSlug={map.slug}
                        title={!trialing ? t.path.playNow : isExamSeries(slug) ? t.trialTest.start : t.trialTest.startGeneral}
                        badge={trialing ? t.path.free : undefined}
                        hint={trialing ? t.trialTest.startHint(MIXED_MAX_CARDS) : t.path.playNowHint(MIXED_MAX_CARDS, levelTimer || null)}
                                        onClick={() => startMixed(map)}
                      />
                    )}
                    {!trialing && <PlayNext map={map} onStart={(node) => start(map, node)} />}
                  </div>
                  {embed.middle}
                </>
              )}

              {signedIn === false && !trialing && (!embed || played) && (
                <Link
                  to={`/login?redirect=${encodeURIComponent(pagePath)}`}
                  className="block rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
                >
                  {t.path.guestNote}
                </Link>
              )}

              {embed && <h2 id="pilih-topik" className="scroll-mt-4 pt-2 text-lg font-semibold">{t.path.pickTopicTitle}</h2>}

              {!asChapters && (
                <nav className="grid auto-cols-fr grid-flow-col gap-2" aria-label={t.premium.volumes}>
                  {map.volumes.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(index)}
                      className={cn(
                        "min-w-0 truncate rounded-full px-3 py-2.5 text-sm font-semibold transition-colors",
                        item.id === volume.id ? "bg-neutral-900 text-white" : "bg-white text-neutral-600 shadow-sm"
                      )}
                      aria-pressed={item.id === volume.id}
                    >
                      {volumeTabLabel(map, item)}
                    </button>
                  ))}
                </nav>
              )}

              {decks.length > 0 && (
                <div className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 shadow-sm" role="tablist" aria-label={t.path.modeLabel}>
                  {(["path", "type"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      role="tab"
                      aria-selected={mode === item}
                      onClick={() => setMode(item)}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors",
                        mode === item ? "bg-neutral-100 text-neutral-900" : "text-neutral-500"
                      )}
                    >
                      {item === "path" ? <Medal className="size-4" /> : <Layers className="size-4" />}
                      {item === "path" ? t.path.modePath : t.path.modeType}
                    </button>
                  ))}
                </div>
              )}

              <LevelTimerPicker value={levelTimer} onChange={setLevelTimer} />

              {mode === "type" && decks.length > 0 ? (
                <section className="space-y-3">
                  <p className="text-sm leading-relaxed text-muted-foreground">{t.path.typeIntro}</p>
                  <ul className="space-y-3">
                    {decks.map((deck) => {
                      return (
                        <li key={deck.slug}>
                          <button
                            type="button"
                                                onClick={() => (volume.owned ? startPractice(volume, deck) : lockedTap(map))}
                            className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm transition-transform active:scale-[0.99] disabled:opacity-60"
                          >
                            <span className="min-w-0 flex-1 space-y-1">
                              <span className="block font-semibold leading-snug">{deck.name}</span>
                              <span className="block text-xs leading-relaxed text-muted-foreground">{deck.description}</span>
                              <span className="block text-xs font-medium text-neutral-500">
                                {t.path.typeCount(deck.total)}
                              </span>
                            </span>
                            {volume.owned
                              ? <Play className="size-5 shrink-0 text-primary" />
                              : <Lock className="size-5 shrink-0 text-neutral-400" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {!volume.owned && (
                    buyLink("flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm", <>
                      <Crown className="size-5 shrink-0 text-amber-500" />
                      <span className="flex-1 text-muted-foreground">{t.path.typePaidNote}</span>
                      <span className="shrink-0 font-semibold text-primary">{t.path.buy}</span>
                    </>)
                  )}
                </section>
              ) : (
                <>
                {asChapters ? (
                  <ol className="space-y-3">
                    {map.volumes.map((item, index) => (
                      <ChapterRow
                        key={item.id}
                        number={index + 1}
                        title={volumeTabLabel(map, item)}
                        volume={item}
                        open={openChapters.includes(index)}
                        onToggle={() => toggleChapter(index)}
                      >
                        {topicList(map, item, true)}
                      </ChapterRow>
                    ))}
                  </ol>
                ) : (
                  <section className="space-y-3">{topicList(map, volume)}</section>
                )}

                {(asChapters ? map.volumes.some((item) => !item.owned) : !volume.owned) && (
                  buyLink("flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm", <>
                    <Crown className="size-5 shrink-0 text-amber-500" />
                    <span className="flex-1 text-muted-foreground">{t.path.paidNote}</span>
                    <span className="shrink-0 font-semibold text-primary">{t.path.buy}</span>
                  </>)
                )}

                </>
              )}

              {!trialing && <p className="text-center text-xs text-muted-foreground">{t.path.rules(PASS_PERCENT)}</p>}
            </>
          )}
      </div>

      {embed?.bar}

      {notice && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            role="status"
            className="mx-auto flex max-w-screen-sm items-center gap-3 rounded-2xl bg-neutral-900 px-4 py-3 text-sm text-white shadow-xl"
          >
            <span className="flex-1">{notice.text}</span>
            {notice.trial && map && (
              <button type="button" onClick={() => startMixed(map)} className="shrink-0 cursor-pointer rounded-full bg-white px-4 py-2 font-semibold text-neutral-900">
                {t.trialTest.lockedStart}
              </button>
            )}
            {notice.buy && (
              embed
                ? <button type="button" onClick={() => goBuy()} className="shrink-0 font-semibold text-amber-300">{t.path.buy}</button>
                : <Link to={`/seri/${slug}`} className="shrink-0 font-semibold text-amber-300">{t.path.buy}</Link>
            )}
            <button type="button" onClick={() => setNotice(null)} aria-label={t.path.close} className="shrink-0">
              <X className="size-4" />
            </button>
          </m.div>
        </div>
      )}
    </div>
  );
}


/**
 * Lanjutan jalur level di bawah tombol "Main sekarang", untuk yang sudah
 * pernah lulus level: langsung memutar level atau ujian bab berikutnya.
 * Di bawahnya selalu ada jalan ke daftar topik, karena daftarnya sendiri
 * baru terlihat setelah kartu beli.
 */
function PlayNext({ map, onStart }: { map: PathMap; onStart: (node: PathNode) => void }) {
  const t = useT();
  const toTopics = () => document.getElementById("pilih-topik")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const step = countStars(map).earned > 0 ? findNextStep(map) : null;
  const node = step?.kind === "play" ? step.node : null;
  return (
    <>
      {node && (
        <PathLink
          light
          seriesSlug={map.slug}
          title={node.kind === "exam" ? t.path.playExam
            // Level 1 berarti topik baru, bukan lanjutan dari yang terakhir dimainkan.
            : node.level.stage === 1 ? t.path.playStart(1) : t.path.playNextLevel(node.level.stage)}
          hint={node.topic.name}
          icon={<Medal className="size-5" />}
          onClick={() => onStart(node)}
        />
      )}
      <PathLink
        light
        seriesSlug={map.slug}
        title={node ? t.path.pickTopicOther : t.path.pickTopicSelf}
        hint={map.volumes.map((volume) => volumeTabLabel(map, volume)).join(" · ")}
        icon={<Layers className="size-5" />}
        onClick={toTopics}
      />
    </>
  );
}

/** Level gratis dari materi terlemah; null kalau sudah lulus. */
function freeLevel(map: PathMap, trial: Trial): Extract<PathNode, { kind: "level" }> | null {
  for (const volume of map.volumes) {
    const topic = volume.topics.find((item) => item.id === trial.topicId);
    const level = topic?.levels.find((item) => item.free && !item.passed);
    if (topic && level) return { kind: "level", volume, topic, level };
  }
  return null;
}

/**
 * Putaran gratis selesai: simpan hasilnya sekali, lalu tampilkan langkah
 * berikutnya. Setelah putaran pertama di CPNS itu memilih materi untuk main
 * sekali lagi; selebihnya hasil dan tawaran.
 */
function TrialOutcome({ map: raw, practice, results, onBuy, onPick, onReview, onFree, onBack }: {
  /** Peta dari server, sebelum level gratisnya dibatasi. */
  map: PathMap;
  practice: Practice;
  results: Record<string, boolean>;
  onBuy: (volumeId?: string) => void;
  onPick: (first: Trial, pick: string) => void;
  onReview: (wrong: GameCard[]) => void;
  onFree: (node: PathNode) => void;
  onBack: (volumeIndex: number) => void;
}) {
  const { cards, attempt } = practice;
  const second = practice.trial?.round === 2 ? practice.trial : null;
  const [trial] = useState(() => buildTrial(raw, cards, results, practice.volumeOf ?? {}, practice.topicOf ?? {},
    (volume) => ({ label: volumeTabLabel(raw, volume), questions: volumeTotal(raw, volume) })));
  useActivityOnce(raw.slug, attempt, Object.keys(results).length, () => {
    if (!trial) return;
    saveTrial(raw.slug, second
      ? { ...second.first, second: { pick: second.pick, result: trial } }
      : { ...trial, seen: cards.map((card) => card.id) });
    trackTrialResult(raw.slug, second ? 2 : 1, trial.correct, trial.volumes.find((item) => item.id === trial.weakestId)?.label ?? "");
  });
  if (!trial) return null;
  const node = freeLevel(limitFree(raw, trial), trial);
  const wrong = cards.filter((card) => results[card.id] !== true);
  const hero = <WonFan cards={cards} results={results} seriesSlug={raw.slug} />;
  const wrongList = wrong.length > 0 && <WrongList wrong={wrong} onReview={() => onReview(wrong)} />;
  const back = () => onBack(Math.max(0, raw.volumes.findIndex((volume) => volume.id === trial.weakestId)));
  if (!second && hasPickRound(raw.slug)) {
    return (
      <div style={deckThemeVars(raw.theme)}>
        <TrialPickScreen
          trial={trial}
          names={volumeNames(raw)}
          priceIdr={raw.priceIdr}
          hero={hero}
          onPick={(pick) => onPick({ ...trial, seen: cards.map((card) => card.id) }, pick)}
          onBuy={() => onBuy()}
          onBack={back}
        >
          {wrongList}
        </TrialPickScreen>
      </div>
    );
  }
  const picked = raw.volumes.find((volume) => volume.id === second?.pick);
  return (
    <div style={deckThemeVars(raw.theme)}>
      <TrialDone
        slug={raw.slug}
        trial={trial}
        priceIdr={raw.priceIdr}
        freeCount={node?.level.cardTotal ?? 0}
        hero={hero}
        single={picked && picked.priceIdr > 0 ? {
          priceIdr: picked.priceIdr,
          all: raw.volumes.reduce((sum, volume) => sum + volumeTotal(raw, volume), 0),
          onBuy: () => onBuy(picked.id),
        } : undefined}
        onBuy={() => onBuy()}
        onFree={() => { if (node) onFree(node); }}
        onBack={back}
      >
        {wrongList}
      </TrialDone>
    </div>
  );
}

/** Tawaran di layar selesai: satu alasan, harga, satu tombol. */
function OfferCard({ title, body, priceIdr, onBuy }: { title: string; body: string; priceIdr: number; onBuy: () => void }) {
  const t = useT();
  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 text-left shadow-md ring-1 ring-pink-200">
      <div className="space-y-1">
        <h2 className="font-semibold leading-snug">{title}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
      <Button size="lg" className="h-12 w-full rounded-full text-base font-semibold" onClick={onBuy}>
        {t.checkout.offerCta(formatIdr(priceIdr))}
      </Button>
      <p className="text-center text-xs text-muted-foreground">{t.checkout.onceShort}</p>
    </section>
  );
}

/** Dua baris di bawah lingkaran: nama level, lalu bintangnya atau isinya. */
function LevelCaption({ title, stars, free = false, count }: { title: string; stars: number; free?: boolean; count: number }) {
  const t = useT();
  return (
    <>
      <span className="text-xs font-semibold text-neutral-700">{title}</span>
      {stars > 0
        ? <StarRow stars={stars} className="h-4" />
        : <span className={cn("text-[11px] leading-4", free ? "font-semibold text-emerald-700" : "text-muted-foreground")}>{free ? t.path.free : t.path.levelCards(count)}</span>}
    </>
  );
}

/** Lama buka-tutup chapter; sama dengan `duration-300` di panelnya. */
const CHAPTER_MS = 300;

/** Satu chapter di daftar: judulnya selalu terlihat, topiknya muncul saat dibuka. */
function ChapterRow({ number, title, volume, open, onToggle, children }: {
  number: number;
  title: string;
  volume: PathVolume;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const t = useT();
  const levels = volume.topics.flatMap((topic) => topic.levels);
  const passed = levels.filter((level) => level.passed).length;
  const subtitle = volumeSubtitle(volume);
  const panelId = `chapter-${volume.id}`;
  const reduceMotion = useReducedMotion();
  const rowRef = useRef<HTMLLIElement>(null);
  const revealTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(revealTimer.current), []);

  function toggle() {
    window.clearTimeout(revealTimer.current);
    onToggle();
    if (open) return;
    // Dibuka di dekat tepi bawah: setelah terbuka penuh, geser secukupnya supaya topiknya terlihat.
    revealTimer.current = window.setTimeout(() => {
      rowRef.current?.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    }, reduceMotion ? 0 : CHAPTER_MS);
  }

  return (
    // Margin gulir bawah setinggi bilah harga yang menempel di tepi layar.
    <li ref={rowRef} className="scroll-mb-28 scroll-mt-4 overflow-hidden rounded-2xl bg-white shadow-sm">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggle}
          className="flex w-full cursor-pointer items-center gap-3 rounded-2xl p-4 text-left outline-none transition-colors hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-400 active:bg-neutral-100"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-muted-foreground">
              {t.premium.chapter(number)}{passed > 0 && ` · ${t.path.levelsPassed(passed, levels.length)}`}
            </span>
            <span className="block font-semibold leading-snug">{title}</span>
            {subtitle && <span className="block text-sm leading-snug text-muted-foreground">{subtitle}</span>}
          </span>
          <ChevronDown aria-hidden className={cn("size-5 shrink-0 text-neutral-400 transition-transform duration-300 ease-out motion-reduce:transition-none", open && "rotate-180")} />
        </button>
      </h3>
      {/* Tinggi mengikuti isi lewat baris grid 0fr ke 1fr; saat tertutup isinya tidak bisa difokus. */}
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="divide-y divide-neutral-100 border-t border-neutral-100">{children}</div>
        </div>
      </div>
    </li>
  );
}

function TopicPath({
  volume,
  topic,
  flat = false,
  highlight,
  onLevel,
  onExam,
}: {
  volume: PathVolume;
  topic: PathTopic;
  /** Di dalam kartu chapter: tanpa kartu sendiri. */
  flat?: boolean;
  /** Level yang jadi langkah berikutnya di seluruh jalur; hanya ia yang berdenyut. */
  highlight: number | null;
  onLevel: (level: PathLevel) => void;
  onExam: () => void;
}) {
  const t = useT();
  const theme = deckThemeStyle(volume.theme);
  const examOpen = volume.owned && isExamUnlocked(topic);
  const passedCount = topic.levels.filter((level) => level.passed).length;
  const reduceMotion = useReducedMotion();
  return (
    <article id={`topik-${topic.id}`} className={cn("scroll-mt-4 space-y-3 p-4", !flat && "rounded-2xl bg-white shadow-sm")}>
      <header className="flex items-center gap-2">
        <span className="text-xl" aria-hidden>{topic.icon ?? "📘"}</span>
        <h2 className="flex-1 font-semibold leading-snug">{topic.name}</h2>
        {topic.exam.passed ? (
          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
            <Medal className="size-3.5" />{t.path.examBadge}
          </span>
        ) : passedCount > 0 ? (
          <span className="shrink-0 text-xs font-medium text-muted-foreground">{t.path.levelsPassed(passedCount, topic.levels.length)}</span>
        ) : null}
      </header>
      <ol className="relative flex items-start">
        {/* Garis jalur di belakang lingkaran level. */}
        <span aria-hidden className="absolute inset-x-[12.5%] top-6 h-1 rounded-full bg-neutral-100" />
        <span
          aria-hidden
          className={cn("absolute left-[12.5%] top-6 h-1 rounded-full bg-gradient-to-r transition-all", theme.card)}
          style={{ width: `${(Math.min(passedCount, topic.levels.length) / (topic.levels.length || 1)) * 75}%` }}
        />
        {topic.levels.map((level) => {
          const access = canAccessLevel(volume, level);
          const unlocked = access && isLevelUnlocked(topic, level);
          const current = unlocked && !level.passed;
          return (
            <li key={level.stage} className="relative flex flex-1 flex-col items-center gap-1">
              {/* Denyut di luar tombol supaya tidak terpotong. */}
              <div className="relative size-12">
                {current && highlight === level.stage && !reduceMotion && (
                  <m.span
                    aria-hidden
                    className={cn("pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br", theme.card)}
                    style={{ willChange: "transform, opacity" }}
                    // Mulai dari tak terlihat lalu muncul pelan sambil membesar:
                    // kalau langsung pekat di awal, tiap putaran terlihat seperti
                    // kilatan yang meloncat, terutama di iPhone.
                    initial={{ scale: 1, opacity: 0 }}
                    animate={{ scale: [1, 1.4], opacity: [0, 0.28, 0] }}
                    transition={{
                      scale: { duration: 2.4, repeat: Infinity, ease: [0.25, 0.1, 0.25, 1] },
                      opacity: { duration: 2.4, repeat: Infinity, times: [0, 0.3, 1], ease: "easeInOut" },
                    }}
                  />
                )}
                <button
                  type="button"
                          onClick={() => onLevel(level)}
                  aria-label={`${t.path.level(level.stage)} · ${t.path.levelCards(level.cardTotal)}${!access ? ` · ${t.path.lockedPaid}` : ""}`}
                  className={cn(
                    "relative flex size-12 cursor-pointer items-center justify-center rounded-full text-base font-bold transition-transform hover:scale-105 active:scale-95",
                    (level.passed || current) && cn("bg-gradient-to-br shadow", theme.card),
                    level.passed && "text-white",
                    current && "p-[3px] text-neutral-900",
                    !unlocked && "bg-neutral-100 text-neutral-400"
                  )}
                >
                  {current ? (
                    <span className="flex size-full items-center justify-center rounded-full bg-white">{level.stage}</span>
                  ) : unlocked || level.passed ? level.stage : <Lock className="size-4" />}
                </button>
              </div>
              <LevelCaption
                title={t.path.level(level.stage)}
                stars={level.stars}
                free={level.free && !volume.owned}
                count={level.cardTotal}
              />
            </li>
          );
        })}
        <li className="relative flex flex-1 flex-col items-center gap-1">
          <button
            type="button"
              onClick={onExam}
            aria-label={`${t.path.exam} · ${t.path.examHint(topic.exam.cardTotal)}`}
            className={cn(
              "flex size-12 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95",
              topic.exam.passed ? "bg-amber-400 text-white shadow"
                : examOpen ? "bg-white text-amber-600 ring-4 ring-amber-300"
                : "bg-neutral-100 text-neutral-400"
            )}
          >
            {examOpen || topic.exam.passed ? <Medal className="size-5" /> : <Lock className="size-4" />}
          </button>
          <LevelCaption title={t.path.exam} stars={topic.exam.stars} count={Math.min(topic.exam.cardTotal, EXAM_MAX_CARDS)} />
        </li>
      </ol>
    </article>
  );
}

type ActivityOutcome = ReturnType<typeof recordActivity>;

/**
 * Catatan aktivitas per percobaan. Disimpan di luar komponen supaya render
 * ganda (StrictMode) tidak menghitung soal yang sama dua kali.
 */
const recordedAttempts = new Map<number, ActivityOutcome>();

function useActivityOnce(seriesSlug: string, attempt: number, answered: number, extra?: () => void) {
  const [outcome] = useState(() => {
    const known = recordedAttempts.get(attempt);
    if (known) return known;
    const result = recordActivity(seriesSlug, answered);
    recordedAttempts.set(attempt, result);
    extra?.();
    return result;
  });
  return outcome;
}

/** Target harian dan hari beruntun di layar selesai. */
function DailyProgress({ outcome }: { outcome: ActivityOutcome }) {
  const t = useT();
  const { before, after } = outcome;
  const reached = before.today < DAILY_GOAL && after.today >= DAILY_GOAL;
  const streakUp = after.streak > before.streak;
  const progress = Math.min(after.today / after.goal, 1);
  return (
    <m.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className={cn("space-y-2 rounded-2xl px-4 py-3 text-left", reached ? "bg-amber-100" : "bg-white/70")}
    >
      <div className="flex items-center justify-between text-sm font-semibold">
        <span>{reached ? t.path.dailyReached : t.path.dailyGoal(after.today, after.goal)}</span>
        <span className="text-orange-600">🔥 {t.path.streak(after.streak)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
        <m.div
          className="h-full origin-left rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
          initial={{ scaleX: Math.min(before.today / before.goal, 1) }}
          animate={{ scaleX: progress }}
          transition={{ delay: 0.7, duration: 0.6, ease: "easeOut" }}
        />
      </div>
      {streakUp && <p className="text-xs text-neutral-600">{t.path.streakUp(after.streak)}</p>}
    </m.div>
  );
}

/** Daftar soal yang salah dengan jawaban benarnya, dan tombol ulangi. */
function WrongList({ wrong, onReview }: { wrong: GameCard[]; onReview: () => void }) {
  const t = useT();
  const shown = wrong.slice(0, 4);
  return (
    <div className="space-y-2 rounded-2xl bg-white/70 px-4 py-3 text-left">
      <p className="text-sm font-semibold">{t.path.wrongTitle(wrong.length)}</p>
      <ul className="space-y-2">
        {shown.map((card) => (
          <li key={card.id} className="text-xs leading-relaxed">
            <p className="line-clamp-2 text-neutral-500">{card.content}</p>
            <p className="font-semibold text-emerald-700">✓ {answerText(card)}</p>
          </li>
        ))}
      </ul>
      {wrong.length > shown.length && (
        <p className="text-xs text-muted-foreground">{t.path.wrongMore(wrong.length - shown.length)}</p>
      )}
      <Button variant="outline" className="w-full rounded-full" onClick={onReview}>
        <RotateCcw className="size-4" />{t.path.reviewWrong(wrong.length)}
      </Button>
    </div>
  );
}

function markExamPassed(map: PathMap, topicId: string): PathMap {
  return {
    ...map,
    volumes: map.volumes.map((volume) => ({
      ...volume,
      topics: volume.topics.map((topic) => topic.id === topicId
        ? { ...topic, exam: { ...topic.exam, passed: true, stars: Math.max(topic.exam.stars, 1) } }
        : topic),
    })),
  };
}

/** Langkah sesudah lulus: level berikutnya, topik gratis lain, ujian, atau beli. */
function nextAfterPass(map: PathMap, node: PathNode): { node?: PathNode; buy?: boolean } | null {
  if (node.kind === "level") {
    const following = node.topic.levels.find((level) => level.stage > node.level.stage);
    if (following && canAccessLevel(node.volume, following)) {
      return { node: { kind: "level", volume: node.volume, topic: node.topic, level: following } };
    }
    if (!following && node.volume.owned) {
      return { node: { kind: "exam", volume: node.volume, topic: node.topic } };
    }
  }
  // Topik ini mentok (berbayar atau sudah habis): cari langkah terbuka lain.
  const passedMap = node.kind === "level"
    ? applyLocalResults(map, [{ sectionId: node.topic.id, stage: node.level.stage, correct: node.level.cardTotal, total: node.level.cardTotal }])
    : markExamPassed(map, node.topic.id);
  const step = findNextStep(passedMap);
  if (step.kind === "play") return { node: step.node };
  if (step.kind === "buy") return { buy: true };
  return null;
}

/** Layar selesai: skor, bintang, target harian, soal yang salah, langkah berikutnya. */
function PathDone({
  seriesSlug,
  map,
  node,
  cards,
  results,
  attempt,
  signedIn,
  onSaved,
  onRetry,
  onReview,
  onBack,
  onStart,
  onSignIn,
  onBuy,
}: {
  seriesSlug: string;
  map: PathMap;
  node: PathNode;
  cards: GameCard[];
  results: Record<string, boolean>;
  attempt: number;
  signedIn: boolean;
  onSaved: () => void;
  onRetry: () => void;
  onReview: (wrong: GameCard[]) => void;
  onBack: () => void;
  onStart: (node: PathNode) => void;
  onSignIn: () => void;
  onBuy: () => void;
}) {
  const t = useT();
  const { correct, total } = scoreQuiz(cards, results);
  const stars = pathStars(correct, total);
  const passed = stars >= 1;
  const wrong = cards.filter((card) => results[card.id] !== true);
  const answered = Object.keys(results).length;
  const activity = useActivityOnce(seriesSlug, attempt, answered, () => {
    // Tamu: titip hasil level di perangkat, disimpan ke akun setelah masuk.
    if (!signedIn && node.kind === "level" && total > 0) {
      addPendingResult(seriesSlug, { sectionId: node.topic.id, stage: node.level.stage, correct, total });
    }
  });
  const [saved, setSaved] = useState<RecordOutcome | "saving" | null>(signedIn ? "saving" : null);
  const sent = useRef(false);

  useEffect(() => {
    if (!signedIn || sent.current) return;
    sent.current = true;
    recordPathResult(map, node, correct, total)
      .then((outcome) => {
        if (!outcome.ok) console.error("[jalur] progres tidak tersimpan", outcome.code);
        setSaved(outcome);
        onSaved();
      })
      .catch((cause) => {
        console.error("[jalur] progres tidak tersimpan", cause);
        setSaved({ ok: false, code: "network" });
      });
  }, [signedIn, map, node, correct, total, onSaved]);

  const theme = node.volume.theme;
  const title = passed ? t.path.passedTitle : t.path.failedTitle;
  const improved = node.kind === "level" && node.level.bestTotal !== null && stars > node.level.stars;

  const next = passed ? nextAfterPass(map, node) : null;
  // Level berikutnya di topik ini berbayar: tawarkan saat semangatnya masih ada,
  // di atas topik gratis berikutnya.
  const lockedNext = passed && node.kind === "level"
    ? node.topic.levels.find((level) => level.stage === node.level.stage + 1 && !canAccessLevel(node.volume, level)) ?? null
    : null;
  const nextLabel = !next ? "" : next.buy ? t.path.unlockMore
    : next.node?.kind === "level" && node.kind === "level" && next.node.topic.id === node.topic.id ? t.path.nextLevel(next.node.level.stage)
    : next.node?.kind === "level" ? t.path.nextTopic(next.node.topic.name)
    : next.node?.kind === "exam" ? t.path.toExam : "";

  return (
    <div style={deckThemeVars(theme)} className={cn("flex min-h-dvh justify-center overflow-y-auto bg-gradient-to-br px-6 py-10", deckThemeStyle(theme).finish)}>
      <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="my-auto w-full max-w-md space-y-5 text-center">
        <WonFan cards={cards} results={results} seriesSlug={seriesSlug} />
        <div className="flex justify-center gap-2" aria-label={`${stars}/3`}>
          {[1, 2, 3].map((value) => (
            <m.span
              key={value}
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.15 * value, type: "spring", stiffness: 260, damping: 14 }}
            >
              <Star className={cn("size-12", value <= stars ? "fill-amber-400 text-amber-400" : "text-neutral-300")} />
            </m.span>
          ))}
        </div>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-5xl font-extrabold tabular-nums">
            {correct}<span className="text-2xl text-muted-foreground">/{total}</span>
          </p>
          <p className="leading-relaxed text-muted-foreground">
            {!passed ? t.path.failedBody(correct, total, passMark(total))
              : improved ? t.path.improved
              : stars >= 3 ? t.path.perfect
              : t.path.nextStarHint(Math.ceil(((stars === 1 ? TWO_STAR_PERCENT : 100) * total) / 100), stars + 1)}
          </p>
        </div>
        {node.kind === "exam" && passed && (
          <p className="flex items-center justify-center gap-2 font-semibold text-amber-700">
            <Medal className="size-5" />{t.path.badgeEarned(node.topic.name)}
          </p>
        )}

        {saved === "saving" && <p className="text-xs text-muted-foreground">{t.path.saving}</p>}
        {saved && saved !== "saving" && !saved.ok && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{t.path.notSaved}</p>
        )}

        {lockedNext && (
          <OfferCard
            title={t.checkout.levelTitle(lockedNext.stage)}
            body={t.checkout.levelBody(node.topic.name)}
            priceIdr={map.priceIdr}
            onBuy={onBuy}
          />
        )}

        <div className="space-y-2">
          {!passed && (
            <Button size="lg" className="w-full rounded-full" onClick={onRetry}>{t.path.retry}</Button>
          )}
          {next && !(lockedNext && next.buy) && (
            <Button
              size="lg"
              variant={lockedNext ? "outline" : "default"}
              className="h-auto min-h-11 w-full whitespace-normal rounded-full py-2 leading-snug"
              disabled={saved === "saving"}
              onClick={() => (next.node ? onStart(next.node) : onBuy())}
            >
              {nextLabel}
            </Button>
          )}
          {passed && stars < 3 && (
            <Button size="lg" variant="outline" className="w-full rounded-full" onClick={onRetry}>{t.path.retryForStars}</Button>
          )}
        </div>

        {!passed && !node.volume.owned && (
          <OfferCard
            title={t.checkout.doneTitle(map.volumes.reduce((count, volume) => count + volumeTotal(map, volume), 0))}
            body={t.checkout.doneBody}
            priceIdr={map.priceIdr}
            onBuy={onBuy}
          />
        )}

        {wrong.length > 0 && <WrongList wrong={wrong} onReview={() => onReview(wrong)} />}

        <DailyProgress outcome={activity} />

        {!signedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
          >
            {t.path.guestSaveCta}
          </button>
        )}
        <button type="button" onClick={onBack} className={buttonVariants({ variant: "ghost", className: "w-full rounded-full" })}>
          {t.path.backToMap}
        </button>
      </m.div>
    </div>
  );
}

/** Selesai mengulang soal yang salah: tidak dinilai, cukup lihat hasilnya. */
function ReviewDone({
  seriesSlug,
  map,
  node,
  cards,
  results,
  attempt,
  onBack,
  onStart,
  onBuy,
}: {
  seriesSlug: string;
  map: PathMap;
  node: PathNode;
  cards: GameCard[];
  results: Record<string, boolean>;
  attempt: number;
  onBack: () => void;
  onStart: (node: PathNode) => void;
  onBuy: () => void;
}) {
  const t = useT();
  const { correct, total } = scoreQuiz(cards, results);
  const activity = useActivityOnce(seriesSlug, attempt, Object.keys(results).length);
  const step = findNextStep(map);
  const theme = node.volume.theme;
  return (
    <div style={deckThemeVars(theme)} className={cn("flex min-h-dvh justify-center overflow-y-auto bg-gradient-to-br px-6 py-10", deckThemeStyle(theme).finish)}>
      <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="my-auto w-full max-w-md space-y-5 text-center">
        <WonFan cards={cards} results={results} seriesSlug={seriesSlug} fallback={<div className="text-6xl">📚</div>} />
        <h1 className="text-3xl font-bold">{correct === total ? t.path.reviewAllRight : t.path.reviewDone}</h1>
        <p className="text-muted-foreground">{t.path.reviewBody(correct, total)}</p>
        <DailyProgress outcome={activity} />
        <div className="space-y-2">
          {step.kind === "play" && (
            <Button size="lg" className="w-full rounded-full" onClick={() => onStart(step.node)}>{t.path.continue}</Button>
          )}
          {step.kind === "buy" && (
            <Button size="lg" className="w-full rounded-full" onClick={onBuy}>{t.path.unlockMore}</Button>
          )}
          <button type="button" onClick={onBack} className={buttonVariants({ variant: "ghost", className: "w-full rounded-full" })}>
            {t.path.backToMap}
          </button>
        </div>
      </m.div>
    </div>
  );
}

/** Akhir satu putaran "Per jenis soal" atau latihan campuran: skor, soal yang salah, lalu ulangi atau kembali. */
function PracticeDone({
  seriesSlug,
  theme,
  practice,
  results,
  onRetry,
  onReview,
  onBack,
  map,
  onBuy,
}: {
  seriesSlug: string;
  theme: PathMap["theme"];
  practice: Practice;
  results: Record<string, boolean>;
  onRetry: () => void;
  onReview: (wrong: GameCard[]) => void;
  onBack: () => void;
  map: PathMap;
  onBuy: () => void;
}) {
  const t = useT();
  const { source, cards, attempt, sample, review } = practice;
  const deck = source?.deck;
  const { correct, total } = scoreQuiz(cards, results);
  const activity = useActivityOnce(seriesSlug, attempt, Object.keys(results).length);
  const wrong = cards.filter((card) => results[card.id] !== true);
  // Latihan campuran: nilai per materi, dan untuk yang belum punya semuanya,
  // tawaran yang menyebut materi terlemahnya.
  const byVolume = !deck && !review && practice.volumeOf
    ? map.volumes.map((volume) => {
      const own = cards.filter((card) => practice.volumeOf?.[card.id] === volume.id);
      return { volume, correct: own.filter((card) => results[card.id] === true).length, total: own.length };
    }).filter((item) => item.total > 0)
    : [];
  const showOffer = !deck && map.volumes.some((volume) => !volume.owned);
  const weakest = byVolume
    .filter((item) => !item.volume.owned && item.correct < item.total)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)[0];
  const allQuestions = map.volumes.reduce((sum, volume) => sum + volumeTotal(map, volume), 0);
  return (
    <div style={deckThemeVars(theme)} className={cn("flex min-h-dvh justify-center overflow-y-auto bg-gradient-to-br px-6 py-10", deckThemeStyle(theme).finish)}>
      <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="my-auto w-full max-w-md space-y-5 text-center">
        <WonFan cards={cards} results={results} seriesSlug={map.slug} fallback={<div className="text-6xl">📚</div>} />
        <div className="space-y-1">
          <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">{deck?.name ?? t.path.mixed}</p>
          <p className="text-5xl font-extrabold tabular-nums">{correct}/{total}</p>
        </div>
        {byVolume.length > 0 ? (
          <dl className="grid auto-cols-fr grid-flow-col gap-2">
            {byVolume.map((item) => (
              <div key={item.volume.id} className="space-y-1.5 rounded-2xl bg-white/80 px-2 py-3">
                <dt className="text-xs font-semibold text-muted-foreground">{volumeTabLabel(map, item.volume)}</dt>
                <dd className="text-lg font-bold tabular-nums">{item.correct}/{item.total}</dd>
                <dd aria-hidden className="mx-2 h-1.5 overflow-hidden rounded-full bg-neutral-200">
                  <span
                    className={cn("block h-full rounded-full", item.correct / item.total >= PASS_PERCENT / 100 ? "bg-emerald-500" : "bg-amber-400")}
                    style={{ width: `${(item.correct / item.total) * 100}%` }}
                  />
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-muted-foreground">{review ? t.path.reviewBody(correct, total) : deck ? t.path.typeDoneBody(correct, total) : t.path.mixedDoneBody(correct, total)}</p>
        )}
        {showOffer && (
          <OfferCard
            title={weakest
              ? t.checkout.weakTitle(volumeTabLabel(map, weakest.volume), weakest.correct, weakest.total)
              : t.checkout.doneTitle(allQuestions)}
            body={weakest
              ? t.checkout.weakBody(volumeTabLabel(map, weakest.volume), volumeTotal(map, weakest.volume), allQuestions)
              : t.checkout.doneBody}
            priceIdr={map.priceIdr}
            onBuy={onBuy}
          />
        )}
        {sample && deck && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{t.path.typeSampleNote(cards.length, deck.total)}</p>}
        <div className="space-y-2">
          {sample && deck && (
            <Button size="lg" className="w-full rounded-full" onClick={onBuy}>{t.path.typeUnlock(deck.total)}</Button>
          )}
          {/* Putaran gratis tidak bisa diulang dari sini. */}
          {!(review && practice.trial) && (
            <Button size="lg" variant={sample || showOffer ? "outline" : "default"} className="w-full rounded-full" onClick={onRetry}>
              {deck ? <RotateCcw className="size-4" /> : <Shuffle className="size-4" />}{deck ? t.path.typeRetry : showOffer ? t.path.mixedRetryFree : t.path.mixedRetry}
            </Button>
          )}
          <button type="button" onClick={onBack} className={buttonVariants({ variant: "ghost", className: "w-full rounded-full" })}>
            {deck ? t.path.typeBack : t.path.backToMap}
          </button>
        </div>
        {!review && wrong.length > 0 && <WrongList wrong={wrong} onReview={() => onReview(wrong)} />}
        <DailyProgress outcome={activity} />
      </m.div>
    </div>
  );
}
