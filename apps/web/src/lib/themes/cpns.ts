import type { ThemeLanding } from "./types";

/**
 * Landing page tema CPNS (`/cpns`). Isinya mengarah ke seri premium
 * "Latihan SKD CPNS" (packages/supabase/seed_cpns.sql), yang halaman serinya
 * sudah punya preview gratis dan tombol beli.
 *
 * Halamannya hanya punya satu ajakan: main 10 kartu soal gratis di aplikasinya.
 * Ceritanya mengisi waktu luang dengan belajar sambil main; FlipCard bukan lembaga yang menilai siap atau tidaknya orang.
 * Teksnya hanya bahasa Indonesia: tema ini untuk calon ASN di Indonesia.
 *
 * Jumlah soal per materi dan harga di FAQ ditulis tetap karena halaman ini tidak
 * memuat katalog. Sumbernya `premium_catalog()` (kolom `card_total` dan
 * `price_idr`); ubah juga di sini kalau datanya berubah.
 */

export const CPNS_LANDING: ThemeLanding = {
  slug: "cpns",
  seriesSlug: "latihan-skd-cpns",
  documentTitle: "Latihan Soal SKD CPNS: TWK, TIU, TKP | FlipCard",
  theme: "pink",
  hero: {
    eyebrow: "Latihan soal SKD CPNS",
    examEyebrow: (days) => `SKD CPNS mulai 2 Februari 2027, ${days} hari lagi`,
    titleLead: "Belajar SKD CPNS",
    titleAccent: "di\u00a0waktu\u00a0luang",
    body: "Lagi antre, nunggu jemputan, atau rebahan? Buka beberapa kartu, tebak jawabannya, lalu balik untuk lihat pembahasannya.",
    primaryCta: "Main 10 kartu gratis",
    doneCta: "Lanjut main",
    footnote: "Gratis, tanpa daftar, langsung di browser.",
    cards: [
      { kind: "TWK", deck: "Pancasila", theme: "sky", content: "Kapan PPKI mengesahkan Pancasila sebagai dasar negara?" },
      { kind: "TIU", deck: "Deret angka", theme: "pink", content: "2, 5, 11, 23, 47, … angka berikutnya?" },
      { kind: "TKP", deck: "Pelayanan publik", theme: "indigo", content: "Kerabat minta didahulukan dari antrean. Sikap Anda?" },
    ],
  },
  result: {
    eyebrow: "Cara mainnya",
    title: "Punya 5 menit? Sudah cukup",
    steps: [
      { title: "Main 10 kartu campuran", body: "Ketuk jawabanmu, kartu berbalik, dan pembahasannya langsung tampil. Salah pun jadi tahu hal baru." },
      { title: "Lihat skor mainmu", body: "Per materi: TWK, TIU, dan TKP, plus berapa soal sehari yang bisa kamu cicil di sela kegiatan." },
      { title: "Lanjut kapan pun luang", body: "Satu level berikutnya juga gratis. Kalau seru, buka semua soalnya." },
    ],
    sampleLabel: "Contoh skor",
    sampleScore: "6 dari 10 benar",
    sampleTitle: "Lanjut main TIU, yuk",
    sample: [
      { id: "twk", label: "TWK", correct: 3, total: 3 },
      { id: "tiu", label: "TIU", correct: 1, total: 3 },
      { id: "tkp", label: "TKP", correct: 2, total: 4 },
    ],
  },
  topics: {
    eyebrow: "Isi paket",
    title: "621 soal untuk tiga materi SKD",
    body: "Dibagi per topik dan level. Setiap soal ada pembahasannya.",
    items: [
      {
        code: "TWK",
        questions: "200 soal",
        name: "Tes Wawasan Kebangsaan",
        emoji: "🇮🇩",
        body: "Pancasila, UUD 1945, NKRI, integritas, nasionalisme, bela negara, dan bahasa Indonesia.",
      },
      {
        code: "TIU",
        questions: "290 soal",
        name: "Tes Intelegensia Umum",
        emoji: "🧩",
        body: "Deret angka, silogisme, analitis, perbandingan kuantitatif, dan pola gambar.",
      },
      {
        code: "TKP",
        questions: "131 soal",
        name: "Tes Karakteristik Pribadi",
        emoji: "🤝",
        body: "Studi kasus pelayanan publik, jejaring kerja, sosial budaya, TIK, profesionalisme, dan anti-radikalisme.",
      },
    ],
  },
  perks: {
    eyebrow: "Kenapa FlipCard",
    title: "Paham alasannya, bukan hafal kuncinya",
    items: [
      {
        title: "Pembahasan langsung setelah menjawab",
        body: "TWK menyebut pasal dan tanggal yang perlu diingat. TIU menunjukkan cara cepat mengerjakannya.",
      },
      {
        title: "TKP dengan poin 1 sampai 5",
        body: "Kamu melihat poin setiap pilihan dan alasan pilihan terbaiknya, seperti cara penilaian tes aslinya.",
      },
      {
        title: "Mengikuti kisi-kisi terbaru",
        body: "Soal ditulis khusus untuk FlipCard menurut KepmenPANRB Nomor 674 Tahun 2026, bukan salinan soal resmi.",
      },
    ],
  },
  faq: {
    eyebrow: "Tanya jawab",
    title: "Sebelum mulai",
    items: [
      {
        question: "Apakah harus daftar dulu?",
        answer: "Untuk mencoba, tidak. Main 10 kartu, lalu lanjut satu level gratis. Akun dibutuhkan setelah kamu membeli, supaya paketmu bisa dibuka lagi kapan saja.",
      },
      {
        question: "Berapa harganya?",
        answer: "Rp\u00a010.000 per materi (TWK, TIU, atau TKP), atau Rp\u00a025.000 untuk paket lengkap ketiganya. Sekali bayar, berlaku selamanya. Kalau membeli paket lengkap, materi yang terbit belakangan ikut terbuka tanpa bayar lagi.",
      },
      {
        question: "Apakah soalnya sama dengan soal SKD asli?",
        answer: "Tidak. Semua soal ditulis khusus untuk FlipCard mengikuti kisi-kisi SKD terbaru dalam KepmenPANRB Nomor 674 Tahun 2026. Tujuannya melatih pemahaman dan kecepatan, bukan menghafal soal.",
      },
      {
        question: "Perlu memasang aplikasi?",
        answer: "Tidak. FlipCard berjalan di browser HP maupun laptop.",
      },
    ],
  },
  finalCta: {
    title: "Lagi luang sekarang?",
    body: "Main 10 kartu dulu. Sekitar 5 menit, gratis, tanpa daftar.",
  },
  disclaimer: "FlipCard tidak berafiliasi dengan BKN maupun Kementerian PANRB. Soal di sini adalah soal latihan, bukan soal resmi.",
};
