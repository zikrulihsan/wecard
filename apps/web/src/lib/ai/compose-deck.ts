import { hasAnswerSide, parseCardDetails } from "@/lib/cards/formats";
import { reportWarning } from "@/lib/observability";
import { isKnowledgeMix, type GeneratedDeck, type GenerateDeckInput } from "./deck-schema";
import {
  GenerationFailed,
  type DeckProvider,
  type GenerateOptions,
  type ProviderResult,
} from "./provider";

type Section = GeneratedDeck["sections"][number];
type Card = Section["cards"][number];

/**
 * Kartu kuis dan mendengar kira-kira tiga kali lebih panjang daripada kartu
 * obrolan. Di atas jumlah ini satu panggilan bisa melewati batas 60 detik
 * Netlify Functions, jadi isinya ditulis per section secara paralel.
 */
const MAX_KNOWLEDGE_CARDS_PER_CALL = 30;

/** Section dengan isi di bawah bagian ini dianggap gagal, bukan "kurang sedikit". */
const MIN_SECTION_FILL = 0.6;

/**
 * Minta deck ke provider dan pastikan isinya pas: kartu yang tidak bisa
 * dimainkan atau kembar dibuang, lalu yang kurang diminta sekali lagi.
 *
 * Deck kuis besar memakai jalur yang sama: panggilan pertama hanya menulis
 * satu kartu per section sebagai kerangka, sisanya diisi paralel.
 */
export async function composeDeck(
  provider: DeckProvider,
  input: GenerateDeckInput,
  options?: GenerateOptions
): Promise<ProviderResult> {
  const { sectionCount, cardsPerSection } = input;
  const split =
    !options?.instruction &&
    isKnowledgeMix(input.cardMix) &&
    sectionCount * cardsPerSection > MAX_KNOWLEDGE_CARDS_PER_CALL;

  const first = await provider.generate(split ? { ...input, cardsPerSection: 1 } : input, options);
  const seen = new Set<string>();
  const sections: Section[] = first.deck.sections.slice(0, sectionCount).map((section) => ({
    ...section,
    cards: usableCards(section.cards, input, seen).slice(0, cardsPerSection),
  }));

  // Ganti satu kartu punya tugas sendiri; pengisian di bawah tidak berlaku.
  if (options?.instruction) return { ...first, deck: { ...first.deck, sections } };

  while (sections.length < sectionCount) {
    sections.push({ name: "", description: "", icon: "", cards: [] });
  }

  const usage = { ...first.usage };
  const failures = [...(first.failures ?? [])];
  const gaps = sections.filter((section) => section.cards.length < cardsPerSection);
  const fills = await Promise.allSettled(
    gaps.map((section) => {
      const hasSpecial = section.cards.some((card) => card.cardType === "special");
      return provider.generate(
        {
          ...input,
          sectionCount: 1,
          cardsPerSection: cardsPerSection - section.cards.length,
          includeSpecial: input.includeSpecial && !hasSpecial,
        },
        { ...options, instruction: fillInstruction(first.deck.name, sections, section, input) }
      );
    })
  );

  let failure: unknown;
  fills.forEach((fill, index) => {
    if (fill.status === "rejected") {
      failure ??= fill.reason;
      const { message, cause } = fill.reason as Error;
      failures.push(`isi section: ${String(cause ?? message)}`);
      return;
    }
    const section = gaps[index];
    const written = fill.value.deck.sections[0];
    usage.inputTokens += fill.value.usage.inputTokens;
    usage.outputTokens += fill.value.usage.outputTokens;
    failures.push(...(fill.value.failures ?? []));
    if (!written) return;
    section.name ||= written.name;
    section.description ||= written.description;
    section.icon ||= written.icon;
    section.cards.push(
      ...usableCards(written.cards, input, seen).slice(0, cardsPerSection - section.cards.length)
    );
  });

  const short = sections.filter((section) => section.cards.length < cardsPerSection);
  if (short.length > 0) {
    reportWarning("generate.kartu-kurang", {
      cardMix: input.cardMix,
      wanted: cardsPerSection,
      got: sections.map((section) => section.cards.length),
      cause: failure instanceof Error ? failure.message : undefined,
    });
  }
  if (short.some((section) => section.cards.length < cardsPerSection * MIN_SECTION_FILL)) {
    throw (
      failure ??
      new GenerationFailed("Kartu yang dihasilkan kurang dari yang diminta. Coba lagi.", "invalid_output")
    );
  }

  return { ...first, deck: { ...first.deck, sections }, usage, failures };
}

function fillInstruction(
  deckName: string,
  sections: Section[],
  target: Section,
  input: GenerateDeckInput
): string {
  const position = sections.indexOf(target) + 1;
  const others = sections.filter((section) => section !== target && section.name);
  const existing = target.cards.map(describeCard);
  const count = input.cardsPerSection - target.cards.length;

  return [
    `TUGAS KHUSUS — abaikan jumlah section dan kartu di atas:`,
    target.name
      ? `Deck "${deckName}" sudah punya kerangka. Tulis kartu untuk section "${target.name}" (${target.description}).`
      : `Deck "${deckName}" masih kurang satu section. Tulis section baru yang berbeda dari section lainnya.`,
    `- Buat TEPAT 1 section berisi TEPAT ${count} kartu.`,
    `- Ini section ke-${position} dari ${input.sectionCount}; ikuti sebaran kesulitan atau level untuk posisi itu.`,
    others.length > 0
      ? `- Section lain, jangan ambil bahasannya: ${others.map((section) => `"${section.name}"`).join(", ")}.`
      : ``,
    existing.length > 0 ? `- Kartu yang sudah ada di section ini, jangan diulang:` : ``,
    ...existing.map((content) => `  • ${content.slice(0, 160)}`),
  ]
    .filter(Boolean)
    .join("\n");
}

/** Isi kartu, plus jawabannya: semua kartu clue berbunyi "Aku ini apa?". */
function describeCard(card: Card): string {
  return card.answer ? `${card.content} (${card.answer})` : card.content;
}

function usableCards(cards: Card[], input: GenerateDeckInput, seen: Set<string>): Card[] {
  return cards.map(tidyCard).filter((card) => {
    if (!isUsable(card, input)) return false;
    const key = JSON.stringify([card.content, card.answer, card.items, card.clues]).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isUsable(card: Card, input: GenerateDeckInput): boolean {
  if (!card.content) return false;
  if (hasAnswerSide(card.cardType) !== isKnowledgeMix(input.cardMix)) return false;
  if ((card.cardType === "opinion") !== (input.cardMix === "berpendapat")) return false;
  if (card.cardType === "special") return !!card.specialKind;
  if (!hasAnswerSide(card.cardType)) return true;
  if (card.cardType === "multiple_choice" && !hasDistinctOptions(card.options)) return false;
  return parseCardDetails(card.cardType, card) !== null;
}

/** Pilihan kosong akan dibuang saat disimpan dan menggeser indeks jawabannya. */
function hasDistinctOptions(options: string[] | null): boolean {
  if (!options || options.some((option) => !option)) return false;
  return new Set(options.map((option) => option.toLowerCase())).size === options.length;
}

function tidyCard(card: Card): Card {
  const tidy: Card = {
    ...card,
    content: card.content.trim(),
    // Nomor di depan langkah membocorkan urutannya; huruf di depan pilihan
    // tampil dobel dengan huruf dari aplikasi.
    items: card.items && stripMarkers(card.items, /^\d+[.)]\s+/),
    options: card.options && stripMarkers(card.options, /^[A-Fa-f][.)]\s+/),
  };
  return tidy.cardType === "multiple_choice" ? shuffleOptions(tidy) : tidy;
}

/** Buang penanda hanya kalau semua isinya bertanda, supaya "3) ..." asli aman. */
function stripMarkers(list: string[], marker: RegExp): string[] {
  const trimmed = list.map((item) => item.trim());
  return trimmed.every((item) => marker.test(item))
    ? trimmed.map((item) => item.replace(marker, ""))
    : trimmed;
}

/** Teks yang menyebut letak pilihan ("jawaban B", "semua di atas") ikut salah kalau diacak. */
const POSITIONAL = /\b(pilihan|opsi|jawaban|option|choice|answer)\s+[A-F]\b|\bdi atas\b|\babove\b/i;

/** Model menaruh jawaban benar hampir selalu di A atau B, jadi letaknya diacak. */
function shuffleOptions(card: Card): Card {
  const { options, correctIndex } = card;
  if (!options || correctIndex === null || !options[correctIndex]) return card;
  if ([card.content, card.explanation ?? "", ...options].some((value) => POSITIONAL.test(value))) return card;

  const order = options.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    ...card,
    options: order.map((index) => options[index]),
    correctIndex: order.indexOf(correctIndex),
  };
}
