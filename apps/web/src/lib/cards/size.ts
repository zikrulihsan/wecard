/**
 * Ukuran kartu di layar main. Dipakai CardDisplay dan animasi kocok
 * (DeckShuffle), supaya kartu yang dibagikan mendarat persis di ukuran kartu
 * soalnya.
 *
 * Mode latihan (seri): kartu memakai seluruh tinggi area supaya soal panjang,
 * tabel, dan lima pilihan muat tanpa banyak menggulir. Mode lain: kartu 3:4,
 * dengan max-h-full supaya tetap muat di layar pendek (HP kecil / lanskap).
 */
export function cardSizeClass(quizMode: boolean) {
  return quizMode ? "h-full w-full max-w-md" : "aspect-[3/4] max-h-full w-full max-w-sm";
}

/**
 * Bingkai tempat kartu di layar main. Sisa ruang di bawah untuk ujung kartu
 * berikutnya yang mengintip dari tumpukan.
 */
export const CARD_AREA_CLASS = "absolute inset-0 flex items-center justify-center px-6 pt-1 pb-6";
