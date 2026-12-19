import type { DeckLanguage, DeckTheme, GameCard } from "@flipcard/types";
import { assignStances } from "@/lib/cards/stance";
import { toGameCards } from "@/lib/cards/to-game-cards";
import { resolveDeckLanguage } from "@/lib/deck-language";
import { resolveDeckTheme } from "@/lib/deck-theme";
import { createClient } from "@/lib/supabase/client";

/**
 * Jalur level seri kuis (migration 00016): materi → topik → level → ujian
 * bab → tryout akhir. Peta dan progres datang dari `path_map`; hasil main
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
  tryout: PathExam;
};

export type PathNode =
  | { kind: "level"; volume: PathVolume; topic: PathTopic; level: PathLevel }
  | { kind: "exam"; volume: PathVolume; topic: PathTopic }
  | { kind: "tryout" };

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
  tryout: RawResult & { card_total: number };
  volumes: {
    id: string; name: string; volume: number; theme: unknown; price_idr: number | null; owned: boolean;
    topics: {
      id: string; name: string; icon: string | null;
      levels: (RawResult & { stage: number; card_total: number; free: boolean })[] | null;
      exam: RawResult & { card_total: number };
    }[];
  }[];
};

export async function fetchPathMap(slug: string): Promise<PathMap | null> {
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
    tryout: { ...toResult(raw.tryout), cardTotal: raw.tryout?.card_total ?? 0 },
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

export function isTryoutUnlocked(map: PathMap) {
  return map.volumes.every((volume) => volume.topics.every((topic) => topic.exam.passed));
}

export function ownsAllVolumes(map: PathMap) {
  return map.volumes.every((volume) => volume.owned);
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

/** Kartu tryout, dikelompokkan per materi sesuai urutan volume. */
export async function fetchTryoutCards(map: PathMap): Promise<GameCard[][]> {
  const volumeIds = map.volumes.map((volume) => volume.id);
  const { data, error } = await createClient()
    .from("cards")
    .select(CARD_COLUMNS)
    .in("section.category_id", volumeIds)
    .not("path_level", "is", null);
  if (error) throw error;
  const rows = toCards((data ?? []) as CardQueryRow[]);
  return volumeIds.map((id) => assignStances(toGameCards(rows.filter((row) => row.categoryId === id))));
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
    p_section: node.kind === "tryout" ? null : node.topic.id,
    p_stage: node.kind === "level" ? node.level.stage : 0,
    p_correct: correct,
    p_total: total,
  });
  if (error) return { ok: false, code: error.message };
  const result = data as { ok: boolean; code?: string; stars?: number; passed?: boolean; first_pass?: boolean };
  if (!result?.ok) return { ok: false, code: result?.code ?? "unknown" };
  return { ok: true, stars: result.stars ?? 0, passed: result.passed ?? false, firstPass: result.first_pass ?? false };
}
