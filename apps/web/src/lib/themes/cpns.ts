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
    // Satu contoh untuk tiap hal yang khas: soal gambar, soal yang menjebak
    // (sengaja dijawab salah), TKP yang tiap pilihannya berpoin, dan bahasa.
    demo: [
      {
        subject: "TIU",
        topic: "Deret gambar",
        question: "Gambar berikutnya yang mana?",
        options: [],
        figure: {
          panels: [
            [{ shape: "triangle", fill: "solid" }],
            [{ shape: "triangle", rotate: 90 }],
            [{ shape: "triangle", fill: "solid", rotate: 180 }],
            [{ shape: "triangle", rotate: 270 }],
            null,
          ],
          options: [
            [{ shape: "triangle" }],
            [{ shape: "triangle", fill: "solid", rotate: 90 }],
            [{ shape: "triangle", fill: "solid" }],
            [{ shape: "triangle", fill: "solid", rotate: 270 }],
            [{ shape: "triangle", rotate: 180 }],
          ],
        },
        correctIndex: 2,
        trick: "Cek satu-satu. Arahnya berputar 90°, warnanya gantian hitam dan putih. Berikutnya hitam, menghadap atas.",
      },
      {
        subject: "TIU",
        topic: "Perbandingan",
        question: "x² = 49 dan y = 7. Hubungan x dan y adalah…",
        options: ["x > y", "x < y", "x = y", "x = 2y", "Hubungan x dan y tidak dapat ditentukan"],
        correctIndex: 4,
        pickedIndex: 2,
        trick: "Jebakan! x bisa 7, bisa juga −7. Ketemu kuadrat, cek juga akar negatifnya.",
      },
      {
        subject: "TKP",
        topic: "Sosial budaya",
        question: "Seorang rekan kerja yang berbeda suku sering dijadikan bahan candaan di tim. Sikap Anda…",
        options: [
          "Diam saja",
          "Mengingatkan tim dengan baik bahwa candaan itu menyinggung, dan lebih melibatkan rekan tersebut",
          "Melaporkannya ke atasan",
          "Ikut tertawa agar suasana tetap cair",
          "Menghibur rekan itu secara pribadi",
        ],
        scores: [2, 5, 4, 1, 3],
        correctIndex: 1,
        trick: "Semua ada poinnya. Cari yang menyelesaikan masalahnya.",
      },
      {
        subject: "TWK",
        topic: "Bahasa Indonesia",
        question: "Penulisan kata depan “di” dan “ke” yang benar terdapat pada kalimat…",
        options: [
          "Ia tinggal dirumah neneknya.",
          "Surat itu di tulis oleh kepala dinas.",
          "Kami pindah keluar kota bulan depan.",
          "Berkas dikirim kekantor pusat.",
          "Dokumen itu disimpan di lemari arsip.",
        ],
        correctIndex: 4,
        trick: "Diikuti tempat? Pisah: di lemari, ke luar kota. Kata kerja? Sambung: disimpan, ditulis.",
      },
    ],
    demoLabels: {
      right: "Benar! 🎉",
      wrong: "Belum tepat",
      trick: "Caranya",
      points: (score) => `${score} poin`,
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
    body: "Habis kamu jawab, cara mengerjakannya langsung muncul di bawah soal. Contohnya:",
    label: "Triknya",
    items: [
      { subject: "TIU", question: "8, 5, 10, 7, 12, 9, … berikutnya?", trick: "Selisihnya naik-turun? Pisahkan suku ganjil dan genap. Suku ganjilnya 8, 10, 12, jadi berikutnya 14." },
      { subject: "TWK", question: "“Kantor di mana saya bekerja”, sudah tepat?", trick: "Belum. “Di mana” bukan kata penghubung. Gantinya “tempat”: kantor tempat saya bekerja." },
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
    free: { title: "Gratis", body: "10 kartu campuran, lalu satu level penuh." },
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
