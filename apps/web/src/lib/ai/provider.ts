import type { GeneratedDeck, GenerateDeckInput } from "./deck-schema";

export type ProviderName = "gemini" | "anthropic";

export type ProviderResult = {
  deck: GeneratedDeck;
  /** Model yang benar-benar menjawab, kalau berbeda dari model utama (fallback). */
  model?: string;
  usage: { inputTokens: number; outputTokens: number };
  /** Percobaan yang gagal sebelum yang ini berhasil. */
  failures?: string[];
};

export type GenerateOptions = {
  /**
   * Tugas tambahan di akhir prompt user — dipakai untuk ganti kartu satuan
   * ("buat satu kartu pengganti, jangan mirip kartu-kartu ini").
   */
  instruction?: string;
  /** Waktu (epoch ms) paling lambat model harus sudah menjawab. */
  deadline?: number;
  /**
   * Lempar GenerationFailed kalau deck-nya tidak bisa dipakai, supaya dicoba ulang.
   * `input` adalah permintaan panggilan itu, bisa hanya sebagian dari deck-nya.
   */
  check?: (deck: GeneratedDeck, input: GenerateDeckInput) => void;
};

export interface DeckProvider {
  name: ProviderName;
  model: string;
  generate(input: GenerateDeckInput, options?: GenerateOptions): Promise<ProviderResult>;
}

/** Model menolak permintaan karena filter keamanan — input user perlu diubah. */
export class GenerationRefused extends Error {
  readonly code = "safety_blocked";
}

/** Model dipanggil tapi hasilnya tidak bisa dipakai. */
export class GenerationFailed extends Error {
  /**
   * Kode stabil yang dikirim ke klien bersama pesannya, supaya klien bisa
   * menampilkan pesan dalam bahasa aplikasinya sendiri.
   */
  constructor(
    message: string,
    readonly code: "truncated" | "invalid_output" | "empty_deck" | "busy" | "timeout" | "unreachable" = "invalid_output",
    options?: { cause?: unknown }
  ) {
    super(message, options);
  }
}
