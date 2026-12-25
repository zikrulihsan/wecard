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
 * packages/supabase/seed_cpns.sql dan seed_cpns_bank_soal.sql.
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
    demo: [
      {
        subject: "TIU",
        topic: "Deret angka",
        question: "8, 5, 10, 7, 12, 9, …",
        options: ["11", "12", "13", "14", "16"],
        correctIndex: 3,
        trick: "Selisihnya naik-turun? Pisahkan suku ganjil dan genap. Suku ganjilnya 8, 10, 12, jadi berikutnya 14.",
      },
      {
        subject: "TWK",
        topic: "Pancasila",
        question: "PPKI mengesahkan Pancasila sebagai dasar negara pada tanggal…",
        options: ["1 Juni 1945", "22 Juni 1945", "17 Agustus 1945", "18 Agustus 1945", "1 Oktober 1945"],
        correctIndex: 3,
        trick: "Sehari setelah proklamasi. Kalau 1 Juni, itu pidato Soekarno di BPUPKI.",
      },
    ],
    demoCorrect: "Benar!",
    demoTrick: "Caranya",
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
      { subject: "TIU", question: "96, 48, 24, 12, … berikutnya?", trick: "Angkanya berubah cepat? Cek kali atau baginya. Di sini selalu dibagi 2, jadi 6." },
      { subject: "TWK", question: "“Duduk disamping pintu”, benar atau salah?", trick: "“di” yang diikuti tempat ditulis pisah: di samping. Kalau kata kerja, disambung: disimpan." },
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
      price: "Rp\u00a025.000",
      note: "sekali bayar, berlaku selamanya",
      points: ["Semua 621 soal TWK, TIU, dan TKP", "Pembahasan di setiap soal", "Bukan langganan"],
      single: "Cuma butuh satu materi? Rp\u00a010.000 saja.",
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
