import type { SupabaseClient } from "@supabase/supabase-js";
import { reportError, supabaseError } from "../src/lib/observability";
import { writeOnce } from "./write-once";
import type { NormalizedCard, NormalizedDeck } from "../src/lib/ai/generate-deck";

/** Baris `cards` untuk satu kartu hasil AI. */
export function cardRow(card: NormalizedCard, sectionId: string, sortOrder: number) {
  return {
    id: crypto.randomUUID(),
    section_id: sectionId,
    card_type: card.cardType,
    difficulty: card.difficulty,
    content_text: card.content,
    special_kind: card.specialKind,
    details: card.details,
    level: card.level,
    // Deck AI milik sendiri — semua kartu terbuka untuk pembuatnya.
    is_free_preview: true,
    sort_order: sortOrder,
    is_ai_generated: true,
  };
}

/**
 * Tulis section dan kartu sebuah deck ke kategori yang sudah ada. Dipakai
 * generate (draf baru) dan generate ulang (isi lama dihapus sesudahnya).
 * Kalau gagal di tengah, section yang terlanjur masuk dihapus lagi.
 */
export async function insertDeckContent(
  supabase: SupabaseClient,
  categoryId: string,
  deck: NormalizedDeck,
  /** Pembeda slug section — wajib saat isi lama masih ada (generate ulang). */
  slugSuffix = "",
): Promise<{ step: "sections" | "cards"; error: unknown } | { step: null; cardCount: number; sectionIds: string[] }> {
  const sectionRows = deck.sections.map((section, index) => ({
    id: crypto.randomUUID(),
    category_id: categoryId,
    slug: `${slugify(section.name) || "section"}-${index + 1}${slugSuffix}`,
    name: section.name,
    description: section.description,
    icon: section.icon,
    sort_order: index + 1,
  }));
  const sectionIds = sectionRows.map((row) => row.id);
  const { error: sectionError } = await writeOnce(() => supabase.from("sections").insert(sectionRows));
  if (sectionError) {
    await deleteSections(supabase, sectionIds);
    return { step: "sections", error: sectionError };
  }

  const cardRows = deck.sections.flatMap((section, sectionIndex) =>
    section.cards.map((card, cardIndex) => cardRow(card, sectionIds[sectionIndex], cardIndex + 1))
  );
  const { error: cardError } = await writeOnce(() => supabase.from("cards").insert(cardRows));
  if (cardError) {
    await deleteSections(supabase, sectionIds);
    return { step: "cards", error: cardError };
  }
  return { step: null, cardCount: cardRows.length, sectionIds };
}

/** Hapus section beserta kartunya. Mengembalikan false (dan mencatatnya) kalau gagal. */
export async function deleteSections(supabase: SupabaseClient, ids: string[]): Promise<boolean> {
  if (ids.length === 0) return true;
  const { error } = await writeOnce(() => supabase.from("sections").delete().in("id", ids));
  if (error) reportError("deck.section-gagal-dihapus", { sectionIds: ids, ...supabaseError(error) });
  return !error;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function buildSlug(name: string) {
  const suffix = crypto.randomUUID().slice(0, 8);
  return `${slugify(name) || "deck"}-${suffix}`;
}
