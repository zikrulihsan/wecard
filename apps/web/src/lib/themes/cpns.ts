import type { ThemeLanding } from "./types";

/**
 * Landing page tema CPNS (`/cpns`) untuk pengunjung dari iklan. Ceritanya:
 * waktu yang biasanya habis untuk scroll bisa dipakai main kartu soal. Nadanya
 * santai, dan FlipCard bukan lembaga yang menilai siap atau tidaknya orang.
 * Satu ajakan saja: main 10 kartu gratis di aplikasinya.
 *
 * Teksnya hanya bahasa Indonesia: tema ini untuk calon ASN di Indonesia.
 *
 * Jumlah soal dan harga ditulis tetap karena halaman ini tidak memuat katalog.
 * Sumbernya `premium_catalog()` (kolom `card_total` dan `price_idr`); ubah juga
 * di sini kalau datanya berubah. Contoh soal dan polanya diambil dari
 * packages/supabase/seed_cpns*.sql.
 */
export const CPNS_LANDING: ThemeLanding = {
  slug: "cpns",
  seriesSlug: "latihan-skd-cpns",
  documentTitle: "Latihan Soal SKD CPNS: TWK, TIU, TKP | FlipCard",
  theme: "pink",
  cta: {
    label: "Main 10 kartu gratis",
    doneLabel: "Lanjut main",
    note: "Tanpa daftar, tanpa install",
  },
  hero: {
    eyebrow: "Latihan soal SKD CPNS",
    examEyebrow: (days) => `SKD CPNS mulai 2 Februari 2027, ${days} hari lagi`,
    titleLead: "Daripada scroll,",
    titleAccent: "mending main soal CPNS",
    body: "Satu kartu, satu soal, langsung tahu caranya. 10 kartu cuma sekitar 5 menit.",
    // Soalnya diringkas supaya terbaca sekilas. Satu contoh untuk tiap hal yang khas: soal yang menjebak, Pancasila,
    // TKP yang tiap pilihannya berpoin, dan UUD (sengaja dijawab salah).
    demo: [
      {
        subject: "TIU",
        topic: "Perbandingan",
        question: "x² = 49 dan y = 7. Hubungan x dan y adalah…",
        options: ["x > y", "x < y", "x = y", "x = 2y", "Hubungan x dan y tidak dapat ditentukan"],
        correctIndex: 4,
        trick: "Jebakannya x = y. Padahal x bisa juga −7.",
      },
      {
        subject: "TWK",
        topic: "Pancasila",
        question: "Usulan Anda kalah tipis dalam pemungutan suara. Sikap yang paling sesuai sila keempat…",
        options: [
          "Mencatat kelemahan hasilnya",
          "Tidak berkomentar apa pun lagi",
          "Meminta waktu menjelaskan ulang",
          "Menyerahkan tugasnya ke pengusul",
          "Ikut melaksanakan keputusan itu",
        ],
        correctIndex: 4,
        trick: "Menerima saja belum cukup. Cari yang ikut melaksanakan.",
      },
      {
        subject: "TKP",
        topic: "Sosial budaya",
        question: "Rekan yang berbeda suku sering dijadikan bahan candaan di tim. Sikap Anda…",
        options: [
          "Diam saja",
          "Mengingatkan tim baik-baik bahwa candaan itu menyinggung",
          "Melaporkannya ke atasan",
          "Ikut tertawa supaya cair",
          "Menghibur rekan itu secara pribadi",
        ],
        scores: [2, 5, 4, 1, 3],
        correctIndex: 1,
        trick: "Cari yang menyelesaikan masalahnya.",
      },
      {
        subject: "TWK",
        topic: "UUD 1945",
        question: "Sebuah perda dinilai bertentangan dengan undang-undang. Uji materi yang tepat adalah…",
        options: [
          "MA menguji perda terhadap UU",
          "MK menguji perda terhadap UU",
          "MK menguji perda terhadap UUD 1945",
          "MA menguji perda terhadap UUD 1945",
          "MA menguji UU terhadap UUD 1945",
        ],
        correctIndex: 0,
        pickedIndex: 1,
        trick: "Perda diuji ke MA. Undang-undang diuji ke MK.",
      },
    ],
    demoLabels: {
      right: "Benar! 🎉",
      wrong: "Belum tepat",
      trick: "Caranya",
      answer: "Jawabannya",
      points: (score) => `${score} poin`,
      streak: (count) => `${count} beruntun`,
    },
  },
  moments: {
    title: "Nggak perlu nunggu ada waktu belajar",
    body: "Buka HP, main beberapa kartu, tutup lagi. Lanjut kapan pun kamu luang.",
    items: [
      { scene: "ojol", label: "Nunggu ojol", detail: "3 menit, sekitar 6 kartu" },
      { scene: "antre", label: "Lagi antre", detail: "5 menit, sekitar 10 kartu" },
      { scene: "istirahat", label: "Jam istirahat", detail: "10 menit, sekitar 20 kartu" },
      { scene: "rebahan", label: "Rebahan malam", detail: "Satu level, lalu tidur" },
    ],
  },
  tricks: {
    title: "Salah pun dapat triknya",
    body: "Habis kamu jawab, kartunya berbalik dan menunjukkan cara mengerjakannya. Contohnya:",
    label: "Triknya",
    items: [
      { subject: "TIU", question: "8, 5, 10, 7, 12, 9, … berikutnya?", trick: "Selisihnya naik-turun? Pisahkan suku ganjil dan genap. Suku ganjilnya 8, 10, 12, jadi berikutnya 14." },
      { subject: "TWK", question: "Wakil Presiden mengundurkan diri. Siapa yang memilih penggantinya?", trick: "MPR, dari dua calon yang diusulkan Presiden. Nggak ada pemilu ulang di tengah masa jabatan." },
      { subject: "TKP", question: "Ada yang minta kode OTP lewat chat. Sikapmu?", trick: "Jangan beri kodenya, cek ke kanal resmi, lalu laporkan. Menuruti permintaannya cuma dapat poin 1." },
    ],
  },
  path: {
    title: "621 soal, dicicil per level",
    body: "Selesai satu level, lanjut ke level berikutnya. Kamu selalu tahu habis ini main apa.",
    items: [
      { code: "TWK", questions: "200 soal", name: "Wawasan kebangsaan" },
      { code: "TIU", questions: "290 soal", name: "Angka, logika, gambar" },
      { code: "TKP", questions: "131 soal", name: "Sikap dan studi kasus" },
    ],
  },
  offer: {
    title: "Coba dulu. Suka? Sekali bayar.",
    free: { title: "Gratis", body: "10 kartu campuran, lalu 15 soal lagi dari materi yang kamu pilih." },
    full: {
      title: "Paket lengkap",
      price: "Rp\u00a049.000",
      note: "sekali bayar, berlaku selamanya",
      points: ["Semua 621 soal TWK, TIU, dan TKP", "Pembahasan di setiap soal", "Bukan langganan"],
      single: "Cuma butuh satu materi? Rp\u00a025.000 saja.",
    },
  },
  faq: {
    title: "Yang sering ditanya",
    items: [
      {
        question: "Harus daftar atau install dulu?",
        answer: "Tidak. Tekan tombolnya, kartu pertama langsung terbuka di browser HP atau laptop. Akun baru dibutuhkan setelah kamu membeli.",
      },
      {
        question: "Soalnya sesuai SKD terbaru?",
        answer: "Soalnya ditulis khusus untuk FlipCard mengikuti kisi-kisi dalam KepmenPANRB Nomor 674 Tahun 2026. Ini soal latihan, bukan salinan soal resmi.",
      },
      {
        question: "Kalau nanti ada soal baru?",
        answer: "Pemilik paket lengkap otomatis mendapatkannya tanpa bayar lagi.",
      },
    ],
  },
  finalCta: {
    title: "Mumpung lagi pegang HP",
    body: "Coba satu kartu dulu. Kalau seru, sembilan lagi menunggu.",
  },
  disclaimer: "FlipCard tidak berafiliasi dengan BKN maupun Kementerian PANRB. Soal di sini adalah soal latihan, bukan soal resmi.",
};
