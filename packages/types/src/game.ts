import type {
  CardDetails,
  CardLevel,
  CardType,
  CardDifficulty,
  DeckLanguage,
  DeckTheme,
  OpinionStance,
  SpecialCardKind,
} from "./database";

export interface GameCard {
  id: string;
  content: string;
  cardType: CardType;
  difficulty: CardDifficulty;
  specialKind: SpecialCardKind | null;
  /** Isi khas format kuis/mendengar; tidak ada di kartu obrolan. */
  details?: CardDetails | null;
  /** Bintang 1–5 untuk kartu kuis/mendengar; kartu lama memakai difficulty. */
  level?: CardLevel | null;
  /**
   * Kartu opinion: sisi yang harus dibela pembuka, diundi saat deck mulai
   * dimainkan (lihat dealCards). Kosong di jalur yang tidak mengundi —
   * tampilan kartu lalu memakai sisi turunan dari id kartu.
   */
  stance?: OpinionStance;
  sectionName: string;
  sectionSlug: string;
}

/**
 * Aturan timer per kartu, dipilih sebelum permainan dimulai. `seconds` 0
 * berarti timer mati.
 */
export interface CardTimerSettings {
  seconds: number;
  /** Langsung pindah ke kartu berikutnya begitu waktunya habis. */
  autoAdvance: boolean;
}

export interface GameSessionState {
  deckId: string;
  deckName: string;
  /** Warna deck yang sedang dimainkan, dipakai layar main & layar selesai. */
  deckTheme: DeckTheme;
  /** Bahasa isi kartu — dipakai suara "Bacakan" untuk memilih suara. */
  deckLanguage: DeckLanguage;
  /** Seri asal deck ini, kalau ada — menentukan penutup di layar hasil. */
  seriesSlug?: string;
  selectedSections: string[];
  cards: GameCard[];
  currentIndex: number;
  isCardRevealed: boolean;
  /** Sisi jawaban kartu kuis sedang terbuka. */
  isAnswerRevealed: boolean;
  /**
   * Hasil kartu kuis per id kartu: true = benar, false = belum. Dinilai
   * otomatis untuk pilihan ganda & mitos/fakta, dinilai sendiri untuk format
   * lain.
   */
  results: Record<string, boolean>;
  skippedCardIds: string[];
  completedCardIds: string[];
  startedAt: string;
  timer: CardTimerSettings;
}

export interface GameStore extends GameSessionState {
  isActive: boolean;

  // Actions
  startSession: (
    deckId: string,
    deckName: string,
    deckTheme: DeckTheme,
    deckLanguage: DeckLanguage,
    sections: string[],
    cards: GameCard[],
    timer: CardTimerSettings,
    seriesSlug?: string
  ) => void;
  revealCard: () => void;
  revealAnswer: () => void;
  recordResult: (cardId: string, correct: boolean) => void;
  nextCard: () => void;
  previousCard: () => void;
  skipCard: () => void;
  endSession: () => void;
  reset: () => void;
}
