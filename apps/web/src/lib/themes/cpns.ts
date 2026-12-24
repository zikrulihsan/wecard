import type { GameCard } from "@flipcard/types";
import type { ThemeLanding } from "./types";

/**
 * Landing page tema CPNS (`/cpns`). Isinya mengarah ke seri premium
 * "Latihan SKD CPNS" (packages/supabase/seed_cpns.sql), yang halaman serinya
 * sudah punya preview gratis dan tombol beli.
 *
 * Kartu demo dikutip dari seed itu, satu per materi, supaya pengunjung bisa
 * mencoba sebelum diminta apa pun. Teksnya hanya bahasa Indonesia: tema ini
 * untuk calon ASN di Indonesia.
 *
 * Jumlah soal gratis dan harga di FAQ ditulis tetap karena halaman ini tidak
 * memuat katalog. Sumbernya `premium_catalog()` (kolom `is_free_preview` dan
 * `price_idr`); ubah juga di sini kalau datanya berubah.
 */

function demoCard(id: string, sectionName: string, card: Omit<GameCard, "id" | "specialKind" | "sectionName" | "sectionSlug">): GameCard {
  return { id: `cpns-demo-${id}`, specialKind: null, sectionName, sectionSlug: id, ...card };
}

export const CPNS_LANDING: ThemeLanding = {
  slug: "cpns",
  seriesSlug: "latihan-skd-cpns",
  documentTitle: "Latihan Soal SKD CPNS: TWK, TIU, TKP | FlipCard",
  theme: "pink",
  hero: {
    eyebrow: "Latihan SKD CPNS",
    titleLead: "Latihan soal SKD",
    titleAccent: "di sela kesibukanmu",
    body: "TWK, TIU, dan TKP dalam bentuk kartu. Pilih jawabanmu, kartu langsung berbalik menunjukkan kunci dan pembahasannya. Cukup lima menit sambil antre, istirahat kerja, atau sebelum tidur.",
    primaryCta: "Coba soal gratis",
    secondaryCta: "Coba satu soal di sini",
    footnote: "Tes 10 soal gratis, tanpa daftar. Hasilnya menunjukkan materi terlemahmu.",
    cards: [
      { kind: "TWK", deck: "Pancasila", theme: "sky", content: "Kapan PPKI mengesahkan Pancasila sebagai dasar negara?" },
      { kind: "TIU", deck: "Deret angka", theme: "pink", content: "2, 5, 11, 23, 47, … angka berikutnya?" },
      { kind: "TKP", deck: "Pelayanan publik", theme: "indigo", content: "Kerabat minta didahulukan dari antrean. Sikap Anda?" },
    ],
  },
  demo: {
    eyebrow: "Coba sekarang",
    title: "Rasakan dulu satu kartunya",
    body: "Ketuk jawabanmu dan lihat pembahasannya. Di soal TKP, kamu juga melihat poin setiap pilihan.",
    retry: "Ulangi soal ini",
    cards: [
      {
        tab: "TWK",
        card: demoCard("twk", "TWK · Pancasila", {
          content: "PPKI mengesahkan Pancasila sebagai dasar negara (dalam Pembukaan UUD 1945) pada tanggal…",
          cardType: "multiple_choice",
          difficulty: "easy",
          level: 2,
          details: {
            options: ["1 Juni 1945", "22 Juni 1945", "17 Agustus 1945", "18 Agustus 1945", "1 Oktober 1945"],
            correctIndex: 3,
            explanation: "18 Agustus 1945 PPKI mengesahkan UUD 1945; Pancasila tercantum di alinea keempat Pembukaannya. 1 Juni adalah pidato Soekarno di BPUPKI (Hari Lahir Pancasila), 22 Juni adalah Piagam Jakarta, dan 1 Oktober Hari Kesaktian Pancasila.",
          },
        }),
      },
      {
        tab: "TIU",
        card: demoCard("tiu", "TIU · Numerik", {
          content: "2, 5, 11, 23, 47, …",
          cardType: "multiple_choice",
          difficulty: "easy",
          level: 2,
          details: {
            options: ["93", "94", "95", "96", "97"],
            correctIndex: 2,
            explanation: "Polanya ×2 lalu +1: 47 × 2 + 1 = 95.",
          },
        }),
      },
      {
        tab: "TKP",
        card: demoCard("tkp", "TKP · Pelayanan Publik", {
          content: "Kerabat Anda datang ke kantor dan meminta didahulukan dari antrean. Sikap Anda…",
          cardType: "multiple_choice",
          difficulty: "easy",
          level: 2,
          details: {
            options: [
              "Langsung melayaninya karena urusannya hanya sebentar",
              "Menolak dengan sopan dan memintanya mengambil nomor antrean seperti warga lain",
              "Melayaninya di sela-sela antrean tanpa diketahui warga lain",
              "Menyarankannya datang lagi saat antrean sedang sepi",
              "Meminta rekan di loket lain yang melayaninya",
            ],
            correctIndex: 1,
            scores: [1, 5, 2, 4, 3],
            explanation: "Pelayanan publik harus adil untuk semua warga, termasuk keluarga sendiri.",
          },
        }),
      },
    ],
  },
  topics: {
    eyebrow: "Materi",
    title: "Tiga materi SKD, satu tempat",
    items: [
      {
        code: "TWK",
        name: "Tes Wawasan Kebangsaan",
        emoji: "🇮🇩",
        body: "Empat konsensus kebangsaan, integritas, nasionalisme, bela negara, dan bahasa Indonesia. Pembahasannya menyebut pasal dan tanggal yang perlu kamu ingat.",
      },
      {
        code: "TIU",
        name: "Tes Intelegensia Umum",
        emoji: "🧩",
        body: "Penalaran induktif, silogisme, analitis, deret, perbandingan kuantitatif dua dan tiga nilai, serta pola gambar. Pembahasannya menunjukkan cara cepat mengerjakannya.",
      },
      {
        code: "TKP",
        name: "Tes Karakteristik Pribadi",
        emoji: "🤝",
        body: "Studi kasus pelayanan publik, jejaring kerja, sosial budaya, TIK, profesionalisme, dan anti-radikalisme. Setiap pilihan berpoin 1–5, jadi kamu belajar memilih yang paling tepat, bukan sekadar benar atau salah.",
      },
    ],
  },
  steps: {
    eyebrow: "Cara latihan",
    title: "Empat langkah, berulang sampai lancar",
    items: [
      "Pilih materi: TWK, TIU, atau TKP",
      "Baca soalnya, lalu ketuk jawabanmu",
      "Kartu berbalik: kunci, poin, dan pembahasan langsung tampil",
      "Di akhir, lihat skormu lalu ulangi sampai lancar",
    ],
  },
  perks: [
    {
      title: "Sekali ketuk, langsung paham",
      body: "Tidak perlu membuka halaman kunci jawaban di belakang buku. Pembahasan ada di balik setiap kartu.",
    },
    {
      title: "Bisa latihan bareng",
      body: "Satu HP untuk berdua atau bertiga, gantian menjawab. Latihan jadi lebih seru dan tidak cepat bosan.",
    },
    {
      title: "Soal orisinal",
      body: "Ditulis khusus untuk FlipCard mengikuti materi dan gaya soal SKD, bukan salinan soal resmi.",
    },
  ],
  faq: {
    eyebrow: "Tanya jawab",
    title: "Sebelum mulai",
    items: [
      {
        question: "Apakah soalnya sama dengan soal SKD asli?",
        answer: "Tidak. Semua soal ditulis khusus untuk FlipCard mengikuti kisi-kisi SKD terbaru dalam KepmenPANRB Nomor 674 Tahun 2026. Tujuannya melatih pemahaman dan kecepatan, bukan menghafal soal.",
      },
      {
        question: "Bagaimana penilaian soal TKP di sini?",
        answer: "Seperti tes aslinya, setiap pilihan TKP punya poin 1 sampai 5 dan tidak ada yang salah mutlak. Setelah memilih, kamu melihat poin pilihanmu, poin semua pilihan, dan alasan pilihan terbaiknya.",
      },
      {
        question: "Apakah harus daftar dulu?",
        answer: "Untuk mencoba, tidak. Kerjakan tes 10 soal, lalu main satu level gratis dari materi terlemahmu. Akun dibutuhkan setelah kamu membeli, supaya paketmu bisa dibuka lagi kapan saja.",
      },
      {
        question: "Berapa harganya?",
        answer: "Rp\u00a010.000 per materi (TWK, TIU, atau TKP), atau Rp\u00a025.000 untuk paket lengkap ketiganya. Sekali bayar, berlaku selamanya. Kalau membeli paket lengkap, materi yang terbit belakangan ikut terbuka tanpa bayar lagi.",
      },
      {
        question: "Perlu memasang aplikasi?",
        answer: "Tidak. FlipCard berjalan di browser HP maupun laptop.",
      },
    ],
  },
  finalCta: {
    title: "Mulai latihan hari ini",
    body: "Coba soal gratisnya dulu. Kalau cocok, buka semua soal TWK, TIU, dan TKP.",
    button: "Coba soal gratis",
  },
  disclaimer: "FlipCard tidak berafiliasi dengan BKN maupun Kementerian PANRB. Soal di sini adalah soal latihan, bukan soal resmi.",
};
