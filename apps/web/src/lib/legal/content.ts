import { AI_INPUT_RETENTION_DAYS, BUSINESS } from "@/lib/business";

/**
 * Isi halaman Syarat & Ketentuan, Kebijakan Privasi, dan Kebijakan Refund.
 *
 * Ditulis dalam bahasa Indonesia saja: ini dokumen yang mengikat, dan satu
 * versi lebih aman daripada dua terjemahan yang bisa berbeda maksud.
 *
 * Ini draf dari pemilik produk, bukan nasihat hukum. Tinjau ulang (idealnya
 * dengan orang yang paham hukum) sebelum dipakai, dan ubah bersama kode kalau
 * aturannya berubah — terutama angka kredit, revisi, dan retensi data.
 */

export type LegalDoc = "syarat" | "privasi" | "refund";

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  items?: string[];
};

export type LegalPage = {
  title: string;
  intro: string;
  sections: LegalSection[];
};

const b = BUSINESS;
const contact = `email ${b.supportEmail}${b.supportWhatsapp ? ` atau WhatsApp ${b.supportWhatsapp}` : ""}`;

export const LEGAL_PAGES: Record<LegalDoc, LegalPage> = {
  syarat: {
    title: "Syarat & Ketentuan",
    intro: `Syarat ini berlaku untuk semua orang yang memakai ${b.productName} di situs ini. ${b.productName} dikelola oleh ${b.legalName}. Dengan membuat akun, membeli, atau memainkan deck, kamu menyetujui syarat di bawah.`,
    sections: [
      {
        heading: "1. Layanan",
        paragraphs: [
          `${b.productName} adalah aplikasi web berisi kartu obrolan, tantangan, kuis, dan latihan, yang dimainkan bersama di satu perangkat atau lewat link main. Kamu juga bisa membuat deck sendiri dengan bantuan AI.`,
        ],
      },
      {
        heading: "2. Akun",
        items: [
          "Akun dibuat oleh orang dewasa (18 tahun ke atas). Anak boleh ikut bermain dengan didampingi orang tua atau pendamping.",
          "Kamu bertanggung jawab menjaga keamanan akun FlipCard, akun Google, dan email yang kamu pakai untuk masuk.",
          "Satu akun untuk satu orang. Kami boleh menangguhkan akun yang menyalahgunakan layanan.",
        ],
      },
      {
        heading: "3. Kredit",
        items: [
          "1 kredit dipakai untuk menyimpan 1 deck buatan AI. Generate yang gagal tidak memotong kredit.",
          "Setiap deck mendapat jatah revisi gratis. Revisi di luar jatah memakai 1 kredit.",
          "Kredit tidak bisa diuangkan dan tidak bisa dipindahkan ke akun lain.",
          "Kredit tidak punya masa berlaku selama layanan masih beroperasi.",
        ],
      },
      {
        heading: "4. Deck premium",
        items: [
          "Pembelian volume atau seri memberi akses ke akun pembeli, bukan hak untuk menyebarkan isinya.",
          "Membeli satu seri membuka semua volumenya, termasuk volume yang terbit belakangan.",
          "Deck premium tidak boleh disalin, dijual ulang, atau dibagikan di luar fitur yang tersedia di aplikasi.",
          "Kode hadiah berlaku untuk satu kali penukaran.",
        ],
      },
      {
        heading: "5. Konten buatan AI dan isian pengguna",
        items: [
          "Kartu buatan AI bisa saja keliru atau kurang pas. Periksa dulu sebelum dimainkan, terutama deck kuis.",
          "Kamu bertanggung jawab atas isian yang kamu masukkan. Jangan menulis data sensitif orang lain, seperti nomor identitas, data kesehatan, atau alamat.",
          "Deck yang kamu buat adalah milikmu dan hanya terlihat olehmu, kecuali kamu membagikan link mainnya.",
        ],
      },
      {
        heading: "6. Penggunaan yang dilarang",
        items: [
          "Membuat atau membagikan konten yang melanggar hukum, mengandung kekerasan, pelecehan, pornografi, atau ujaran kebencian.",
          "Mencoba menembus sistem pembayaran, kredit, atau keamanan aplikasi.",
          "Memakai bot atau cara otomatis untuk membuat deck dalam jumlah besar.",
        ],
      },
      {
        heading: "7. Pembayaran",
        paragraphs: [
          "Pembayaran diproses oleh Midtrans atau DOKU, sesuai halaman bayar yang terbuka. Harga tercantum dalam Rupiah dan sudah final saat kamu membayar. Kredit atau akses masuk setelah pembayaran dikonfirmasi. Pengembalian dana diatur di Kebijakan Refund.",
        ],
      },
      {
        heading: "8. Batas tanggung jawab",
        paragraphs: [
          `Kami berusaha menjaga ${b.productName} tetap berjalan, tapi layanan disediakan apa adanya. Kami tidak bertanggung jawab atas kerugian tidak langsung akibat gangguan layanan. Kalau layanan berhenti beroperasi, kami akan memberi tahu lewat email dan mengembalikan nilai kredit yang belum terpakai sesuai Kebijakan Refund.`,
        ],
      },
      {
        heading: "9. Perubahan dan hukum yang berlaku",
        paragraphs: [
          "Syarat ini bisa kami perbarui. Perubahan penting akan kami umumkan di aplikasi atau lewat email. Syarat ini tunduk pada hukum Republik Indonesia.",
        ],
      },
      {
        heading: "10. Kontak",
        paragraphs: [`Pertanyaan soal syarat ini bisa dikirim ke ${contact}. Alamat: ${b.address}.`],
      },
    ],
  },

  privasi: {
    title: "Kebijakan Privasi",
    intro: `Kebijakan ini menjelaskan data apa yang dikumpulkan ${b.productName}, untuk apa, berapa lama disimpan, dan apa hakmu, sesuai Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi. Pengendali datanya adalah ${b.legalName}.`,
    sections: [
      {
        heading: "1. Data yang kami kumpulkan",
        items: [
          "Akun: email, nama dan foto profil (kalau masuk dengan Google). FlipCard tidak lagi memakai kata sandi. Kata sandi dari akun lama tersimpan terenkripsi di penyedia autentikasi, dan kami tidak bisa melihatnya.",
          "Deck dan permainan: deck yang kamu buat, kartu, pengaturan, dan riwayat main.",
          "Isian formulir AI: pilihan pemain, nuansa, kedalaman, topik, nama deck, konteks tambahan, dan topik yang dihindari.",
          "Link main: nama yang diisi pemain tamu dan skornya, supaya papan skor grup bisa tampil.",
          "Pembelian: nomor pesanan, produk, nominal, metode dan status pembayaran. Nomor kartu atau rekening tidak pernah sampai ke kami, karena diproses langsung oleh Midtrans atau DOKU.",
          "Catatan teknis: log kesalahan yang memuat ID akun, untuk memperbaiki masalah.",
          "Statistik pemakaian lewat Google Analytics: halaman yang dibuka, tindakan utama (misalnya mulai main, membuat deck, atau membeli), jenis perangkat dan browser, asal kunjungan, dan perkiraan lokasi (kota). Google Analytics memasang cookie dengan ID acak. Kami tidak mengirim email, nama, isian formulir, atau isi deck buatanmu ke sana.",
        ],
      },
      {
        heading: "2. Untuk apa data dipakai",
        items: [
          "Menjalankan akun, menyimpan deck, dan menampilkan permainan.",
          "Membuat dan merevisi deck dengan AI berdasarkan isianmu.",
          "Memproses pembayaran, menambah kredit, dan memberi akses deck premium.",
          "Menghitung biaya dan statistik produk dalam bentuk ringkasan yang tidak menunjuk orang tertentu.",
          "Menjaga keamanan dan mencegah penyalahgunaan.",
        ],
        paragraphs: ["Kami tidak menjual data pribadimu dan tidak memakainya untuk iklan."],
      },
      {
        heading: "3. Pihak yang ikut memproses data",
        items: [
          "Supabase: database dan autentikasi.",
          "Netlify: hosting aplikasi dan server.",
          "Google Gemini dan/atau Anthropic Claude: isian formulir AI dikirim ke penyedia ini untuk membuat kartu.",
          "Midtrans dan DOKU: pemrosesan pembayaran.",
          "Google: masuk dengan akun Google (kalau kamu memilihnya).",
          "Google Analytics: statistik pemakaian situs, dengan fitur iklan dimatikan. Cara Google memakai data ini dijelaskan di policies.google.com/technologies/partner-sites. Kamu bisa menolaknya dengan memblokir cookie atau memasang add-on dari tools.google.com/dlpage/gaoptout.",
        ],
        paragraphs: ["Sebagian penyedia ini menyimpan data di luar Indonesia. Kami hanya memakai penyedia yang punya standar pelindungan data yang memadai."],
      },
      {
        heading: "4. Berapa lama data disimpan",
        items: [
          `Isian bebas formulir AI (konteks tambahan, topik yang dihindari, dan nama deck) disimpan ${AI_INPUT_RETENTION_DAYS} hari sejak deck dibuat, karena dibutuhkan untuk revisi. Setelah itu dikosongkan otomatis. Yang tetap disimpan hanya pilihan umum (jenis pemain, nuansa, jumlah kartu), model AI, dan jumlah token, untuk menghitung biaya. Revisi setelah ${AI_INPUT_RETENTION_DAYS} hari tetap bisa, tapi tanpa konteks tambahanmu.`,
          "Isian formulir untuk deck yang sudah kamu hapus ikut dikosongkan pada pembersihan berikutnya.",
          "Data akun dan deck disimpan selama akunmu aktif, dan dihapus saat akun dihapus.",
          "Catatan pembelian disimpan selama diwajibkan aturan pajak dan akuntansi.",
        ],
      },
      {
        heading: "5. Hakmu",
        items: [
          "Meminta salinan data pribadimu.",
          "Memperbaiki data yang salah.",
          "Meminta data atau akunmu dihapus.",
          "Menarik persetujuan pemrosesan data, dengan konsekuensi sebagian fitur tidak bisa dipakai.",
        ],
        paragraphs: [`Kirim permintaan ke ${contact} dari email yang terdaftar. Kami menanggapinya paling lambat 3 x 24 jam.`],
      },
      {
        heading: "6. Keamanan",
        paragraphs: [
          "Data dikirim lewat koneksi terenkripsi, dan akses ke data dibatasi per akun di level database. Kalau terjadi kebocoran data yang menyangkut data pribadimu, kami akan memberi tahu kamu paling lambat 3 x 24 jam setelah mengetahuinya.",
        ],
      },
      {
        heading: "7. Anak",
        paragraphs: [
          "Akun dibuat oleh orang dewasa. Saat anak ikut bermain, mohon jangan memasukkan data pribadi anak (nama lengkap, sekolah, alamat) ke isian formulir AI.",
        ],
      },
      {
        heading: "8. Perubahan kebijakan",
        paragraphs: ["Kebijakan ini bisa kami perbarui. Perubahan penting akan kami umumkan di aplikasi atau lewat email."],
      },
    ],
  },

  refund: {
    title: "Kebijakan Refund",
    intro: `Semua produk ${b.productName} adalah produk digital yang langsung bisa dipakai setelah dibayar. Karena itu refund berlaku untuk kondisi di bawah ini.`,
    sections: [
      {
        heading: "1. Kapan refund bisa diajukan",
        items: [
          `Paket kredit yang belum dipakai sama sekali, diajukan paling lambat ${b.refundWindowDays} hari setelah pembayaran.`,
          "Pembayaran terpotong dua kali untuk pesanan yang sama.",
          "Pembayaran berhasil, tapi kredit atau akses tidak masuk dan tidak bisa kami perbaiki.",
          "Deck premium yang tidak bisa dibuka karena masalah teknis dari sisi kami.",
        ],
      },
      {
        heading: "2. Yang tidak bisa direfund",
        items: [
          "Kredit yang sudah dipakai untuk menyimpan deck atau revisi.",
          "Deck premium yang sudah bisa dibuka dan dimainkan.",
          "Kode hadiah yang sudah ditukar.",
        ],
        paragraphs: ["Generate atau revisi yang gagal tidak pernah memotong kredit, jadi tidak perlu diajukan refund."],
      },
      {
        heading: "3. Cara mengajukan",
        paragraphs: [
          `Kirim ke ${contact}: email akunmu, nomor pesanan (tampil di halaman Toko dan di email bukti pembayaran, kalau ada), dan alasannya.`,
          "Kami menanggapi paling lambat 2 hari kerja. Kalau disetujui, dana dikembalikan ke metode pembayaran asal atau ke rekening yang kamu berikan, paling lambat 7 hari kerja. Kredit atau akses dari pesanan itu akan dicabut.",
        ],
      },
      {
        heading: "4. Kontak",
        paragraphs: [`${contact}, ${b.supportHours}.`],
      },
    ],
  },
};
