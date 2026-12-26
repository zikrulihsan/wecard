# Contoh soal format baru gaya SKD: stimulus (bacaan, tabel, pernyataan
# bernomor) lalu pertanyaan analisis. Semua soal orisinal; yang ditiru hanya
# cara penyajiannya, bukan teks soal dari penerbit mana pun.
#
# Belum masuk database. build.py menulisnya ke
# apps/web/src/content/cpns-contoh-format.json untuk halaman contoh
# (/seri/latihan-skd-cpns/contoh-soal). Setelah disetujui, soal format ini
# menggantikan sebagian soal hafalan di twk.py, tiu.py, tkp.py.
#
# Field per soal:
#   format      label format (tampil sebagai nama topik di kartu)
#   level       1 mudah, 2 sedang, 3 sulit
#   q           pertanyaan
#   options     5 pilihan
#   key         indeks benar, atau daftar poin 1–5 untuk TKP
#   explanation pembahasan
#   pattern     satu baris "pola" yang menamai jenis soal, tampil di belakang
#   passage / table / statements   stimulus, opsional
#   keep_order  True kalau urutan pilihan tidak boleh diacak, mis. (1)–(4)
#
# Rujukan pola: Claude Doc "Panduan pola soal SKD untuk FlipCard CPNS".

KD = [
    "Pernyataan (1) saja cukup, pernyataan (2) saja tidak cukup",
    "Pernyataan (2) saja cukup, pernyataan (1) saja tidak cukup",
    "Kedua pernyataan bersama-sama cukup, masing-masing saja tidak cukup",
    "Masing-masing pernyataan saja sudah cukup",
    "Kedua pernyataan bersama-sama pun tidak cukup",
]
KD1, KD2, KD_BOTH, KD_EACH, KD_NONE = range(5)

PENJUALAN = {
    "caption": "Penjualan tiga produk sebuah toko (unit)",
    "headers": ["Produk", "Jan", "Feb", "Mar", "Apr"],
    "rows": [
        ["A", "120", "150", "135", "180"],
        ["B", "200", "180", "210", "190"],
        ["C", "90", "110", "130", "150"],
    ],
}

ANGGARAN = {
    "caption": "Anggaran dinas per bidang (juta rupiah)",
    "headers": ["Bidang", "2024", "2025"],
    "rows": [
        ["Pendidikan", "450", "540"],
        ["Kesehatan", "380", "399"],
        ["Infrastruktur", "600", "570"],
        ["Sosial", "220", "275"],
    ],
}

SAMPLES = [
    # ---------------- TIU · Kecukupan data ----------------
    {"format": "TIU · Kecukupan data", "pattern": "Kecukupan data: uji (1) sendiri, (2) sendiri, baru gabungkan. Jangan hitung sampai tuntas kalau sudah jelas cukup.", "level": 1,
     "q": "Berapakah nilai x?",
     "statements": ["3x + 2 = 17", "x² = 25"],
     "options": KD, "key": KD1,
     "explanation": "(1) memberi x = 5, satu nilai pasti. (2) memberi x = 5 atau x = −5, jadi belum pasti. Hanya (1) yang cukup."},
    {"format": "TIU · Kecukupan data", "pattern": "Kecukupan data: uji (1) sendiri, (2) sendiri, baru gabungkan. Jangan hitung sampai tuntas kalau sudah jelas cukup.", "level": 2,
     "q": "p adalah bilangan bulat. Apakah p bilangan genap?",
     "statements": ["p² adalah bilangan genap", "3p adalah bilangan genap"],
     "options": KD, "key": KD_EACH,
     "explanation": "Kuadrat bilangan ganjil selalu ganjil, jadi p² genap berarti p genap. 3 ganjil, jadi 3p genap hanya kalau p genap. Masing-masing sudah cukup."},
    {"format": "TIU · Kecukupan data", "pattern": "Kecukupan data: uji (1) sendiri, (2) sendiri, baru gabungkan. Jangan hitung sampai tuntas kalau sudah jelas cukup.", "level": 2,
     "q": "Berapakah umur Rina sekarang?",
     "statements": ["Lima tahun lalu, umur Rina dua kali umur Doni saat itu", "Umur Doni sekarang 15 tahun"],
     "options": KD, "key": KD_BOTH,
     "explanation": "Sendiri-sendiri tidak cukup. Bersama: lima tahun lalu Doni 10 tahun, Rina 20 tahun, jadi Rina sekarang 25 tahun."},
    {"format": "TIU · Kecukupan data", "pattern": "Kecukupan data: uji (1) sendiri, (2) sendiri, baru gabungkan. Jangan hitung sampai tuntas kalau sudah jelas cukup.", "level": 2,
     "q": "Sebuah toko menjual pena dan buku tulis. Berapakah harga satu pena?",
     "statements": ["Harga 2 pena dan 1 buku Rp13.000", "Harga 4 pena dan 2 buku Rp26.000"],
     "options": KD, "key": KD_NONE,
     "explanation": "Pernyataan (2) hanya dua kali pernyataan (1), jadi tidak ada informasi baru. Dua besaran dengan satu persamaan tidak bisa diselesaikan."},
    {"format": "TIU · Kecukupan data", "pattern": "Kecukupan data: uji (1) sendiri, (2) sendiri, baru gabungkan. Jangan hitung sampai tuntas kalau sudah jelas cukup.", "level": 3,
     "q": "Berapakah luas persegi panjang ABCD?",
     "statements": ["Keliling ABCD 28 cm", "Panjang diagonal ABCD 10 cm"],
     "options": KD, "key": KD_BOTH,
     "explanation": "Dari (1): p + l = 14. Dari (2): p² + l² = 100. (p + l)² = p² + l² + 2pl, jadi 196 = 100 + 2pl dan luas pl = 48 cm². Butuh keduanya."},

    # ---------------- TIU · Tabel ----------------
    {"format": "TIU · Membaca tabel", "pattern": "Tabel: tandai baris dan kolom yang ditanya dulu. Kenaikan persen selalu dibagi nilai awal.", "level": 1, "table": PENJUALAN,
     "q": "Produk yang penjualannya naik paling banyak dari Maret ke April adalah…",
     "options": ["Produk A", "Produk B", "Produk C", "Produk A dan C naik sama banyak", "Tidak ada produk yang naik"], "key": 0,
     "explanation": "A naik 180 − 135 = 45, B turun 20, C naik 20. Kenaikan terbesar produk A."},
    {"format": "TIU · Membaca tabel", "pattern": "Tabel: tandai baris dan kolom yang ditanya dulu. Kenaikan persen selalu dibagi nilai awal.", "level": 1, "table": PENJUALAN,
     "q": "Rata-rata penjualan produk C per bulan dari Januari sampai April adalah…",
     "options": ["110 unit", "115 unit", "120 unit", "125 unit", "130 unit"], "key": 2,
     "explanation": "(90 + 110 + 130 + 150) ÷ 4 = 480 ÷ 4 = 120 unit."},
    {"format": "TIU · Membaca tabel", "pattern": "Tabel: tandai baris dan kolom yang ditanya dulu. Kenaikan persen selalu dibagi nilai awal.", "level": 2, "table": PENJUALAN,
     "q": "Persentase kenaikan penjualan produk A dari Januari ke April adalah…",
     "options": ["25%", "40%", "45%", "50%", "60%"], "key": 3,
     "explanation": "Kenaikan 180 − 120 = 60. 60 ÷ 120 × 100% = 50%."},
    {"format": "TIU · Membaca tabel", "pattern": "Tabel: tandai baris dan kolom yang ditanya dulu. Kenaikan persen selalu dibagi nilai awal.", "level": 2, "table": ANGGARAN,
     "q": "Bidang yang anggarannya naik dengan persentase terbesar dari 2024 ke 2025 adalah…",
     "options": ["Pendidikan", "Kesehatan", "Infrastruktur", "Sosial", "Pendidikan dan Sosial sama besar"], "key": 3,
     "explanation": "Pendidikan +90/450 = 20%, Kesehatan +19/380 = 5%, Infrastruktur turun 5%, Sosial +55/220 = 25%. Terbesar Sosial."},
    {"format": "TIU · Membaca tabel", "pattern": "Tabel: tandai baris dan kolom yang ditanya dulu. Kenaikan persen selalu dibagi nilai awal.", "level": 3, "table": ANGGARAN,
     "q": "Selisih total anggaran 2025 dibanding 2024 adalah…",
     "options": ["124 juta", "130 juta", "134 juta", "140 juta", "150 juta"], "key": 2,
     "explanation": "Total 2024 = 1.650 juta, total 2025 = 1.784 juta. Selisihnya 134 juta. Cara cepat: jumlahkan perubahannya, +90 + 19 − 30 + 55 = 134."},

    # ---------------- TIU · Perkiraan terdekat ----------------
    {"format": "TIU · Perkiraan terdekat", "pattern": "Perkiraan terdekat: bulatkan hanya angka yang selisihnya kecil dibanding nilainya. Kalau semua dibulatkan searah, hasilnya meleset ke opsi jebakan.", "level": 1,
     "q": "Nilai yang paling mendekati (603 × 58) ÷ 31 adalah…",
     "options": ["1.060", "1.130", "1.200", "1.270", "1.340"], "key": 1, "jebakan": "600 × 60 ÷ 30",
     "explanation": "603 ≈ 600 aman dibulatkan, tetapi 58 dan 31 biarkan dulu: 600 ÷ 31 ≈ 19,4, lalu 19,4 × 58 ≈ 1.125. Paling dekat 1.130 (tepatnya sekitar 1.128). Jawaban 1.200 muncul kalau semua dibulatkan: 58 naik ke 60 dan 31 turun ke 30 sama-sama membesarkan hasil."},
    {"format": "TIU · Perkiraan terdekat", "pattern": "Perkiraan terdekat: bulatkan hanya angka yang selisihnya kecil dibanding nilainya. Kalau semua dibulatkan searah, hasilnya meleset ke opsi jebakan.", "level": 1,
     "q": "Nilai yang paling mendekati 24% dari 3.180 adalah…",
     "options": ["680", "720", "760", "800", "840"], "key": 2, "jebakan": "25% × 3.200",
     "explanation": "25% dari 3.180 = 795, lalu kurangi 1%-nya, sekitar 32: 795 − 32 = 763. Paling dekat 760. Jawaban 800 muncul kalau 24% dibulatkan ke 25% dan 3.180 ke 3.200, dua-duanya ke atas."},
    {"format": "TIU · Perkiraan terdekat", "pattern": "Perkiraan terdekat: bulatkan hanya angka yang selisihnya kecil dibanding nilainya. Kalau semua dibulatkan searah, hasilnya meleset ke opsi jebakan.", "level": 2,
     "q": "Nilai yang paling mendekati √110 + √42 adalah…",
     "options": ["14", "15", "16", "17", "18"], "key": 3, "jebakan": "10 + 6",
     "explanation": "√110 berada di antara 10 dan 11, sekitar 10,5. √42 berada di antara 6 dan 7, sekitar 6,5. Jumlahnya sekitar 17. Jawaban 16 muncul kalau kedua akar dibulatkan ke bawah menjadi 10 + 6; dua sisa setengah itu berjumlah 1."},
    {"format": "TIU · Perkiraan terdekat", "pattern": "Perkiraan terdekat: bulatkan hanya angka yang selisihnya kecil dibanding nilainya. Kalau semua dibulatkan searah, hasilnya meleset ke opsi jebakan.", "level": 2,
     "q": "Nilai yang paling mendekati 5,9 ÷ 0,13 adalah…",
     "options": ["40", "45", "50", "55", "60"], "key": 1, "jebakan": "6 ÷ 0,1",
     "explanation": "Geser koma dua angka: 590 ÷ 13. Karena 13 × 45 = 585, hasilnya sekitar 45. Jawaban 60 muncul kalau 0,13 dibulatkan ke 0,1. Selisihnya tampak kecil, tetapi pembaginya jadi berkurang hampir seperempat."},
    {"format": "TIU · Perkiraan terdekat", "pattern": "Perkiraan terdekat: bulatkan hanya angka yang selisihnya kecil dibanding nilainya. Kalau semua dibulatkan searah, hasilnya meleset ke opsi jebakan.", "level": 3,
     "q": "Nilai yang paling mendekati (103 × 57) ÷ 9,2 adalah…",
     "options": ["600", "620", "640", "660", "680"], "key": 2, "jebakan": "100 × 60 ÷ 10",
     "explanation": "57 ÷ 9,2 ≈ 6,2, lalu 6,2 × 103 ≈ 639. Paling dekat 640 (tepatnya sekitar 638). Jawaban 600 muncul kalau semua dibulatkan: 9,2 naik ke 10 mengecilkan hasil sekitar 8%, lebih besar daripada tambahan dari 57 ke 60."},

    # ---------------- TWK · Analisis kasus ----------------
    {"format": "TWK · Analisis kasus", "pattern": "Kasus TWK: cari nilai yang paling langsung disentuh kasus, lalu opsi yang paling konkret dan proporsional.", "level": 2,
     "passage": "Pemerintah desa membagikan pupuk bersubsidi. Kepala desa mendahulukan petani dengan lahan di bawah setengah hektare dan buruh tani, sedangkan petani berlahan luas diminta membeli dengan harga biasa.",
     "q": "Kebijakan kepala desa tersebut paling mencerminkan pengamalan Pancasila sila…",
     "options": ["Kesatu", "Kedua", "Ketiga", "Keempat", "Kelima"], "key": 4,
     "explanation": "Mendahulukan warga yang lebih lemah agar beban dan manfaat terbagi adil adalah inti sila kelima, keadilan sosial bagi seluruh rakyat Indonesia. Adil di sini tidak berarti sama rata."},
    {"format": "TWK · Analisis kasus", "pattern": "Kasus TWK: cari nilai yang paling langsung disentuh kasus, lalu opsi yang paling konkret dan proporsional.", "level": 2,
     "passage": "Panitia peringatan hari besar sebuah agama meminjam lapangan perumahan yang biasa dipakai warga untuk senam pagi pada hari Minggu. Sebagian warga keberatan karena jadwal senam terganggu selama dua pekan.",
     "q": "Sikap warga yang paling sesuai dengan nilai toleransi dan persatuan adalah…",
     "options": [
         "Bermusyawarah dengan panitia untuk mengatur jadwal pemakaian lapangan bersama",
         "Melaporkan panitia ke polisi karena memakai fasilitas umum",
         "Melarang kegiatan keagamaan di lapangan perumahan",
         "Membuat petisi agar panitia mencari tempat lain",
         "Berhenti senam dan tidak lagi peduli urusan perumahan",
     ], "key": 0,
     "explanation": "Fasilitas bersama boleh dipakai bergantian. Musyawarah menjaga hak kedua pihak dan persatuan warga, sejalan dengan sila ketiga dan keempat."},
    {"format": "TWK · Analisis kasus", "pattern": "Kasus TWK: cari nilai yang paling langsung disentuh kasus, lalu opsi yang paling konkret dan proporsional.", "level": 3,
     "passage": "Sekelompok warga menilai sebuah undang-undang yang baru disahkan membatasi kebebasan berserikat dan karena itu bertentangan dengan UUD 1945. Mereka ingin undang-undang itu diuji secara hukum.",
     "q": "Lembaga yang berwenang menguji undang-undang tersebut terhadap UUD 1945 adalah…",
     "options": ["Mahkamah Agung", "Mahkamah Konstitusi", "Dewan Perwakilan Rakyat", "Komisi Yudisial", "Badan Pemeriksa Keuangan"], "key": 1,
     "explanation": "Pasal 24C ayat (1) UUD 1945: Mahkamah Konstitusi menguji undang-undang terhadap UUD. Mahkamah Agung menguji peraturan di bawah undang-undang terhadap undang-undang."},
    {"format": "TWK · Bahasa Indonesia", "pattern": "Bahasa: cari gagasan yang dibahas sebagian besar kalimat; kalimat yang dibuka dengan meski begitu biasanya hanya catatan.", "level": 1,
     "passage": "Layanan administrasi kependudukan kini dapat diajukan secara daring di banyak daerah. Warga tidak perlu lagi antre sejak pagi hanya untuk mengurus akta kelahiran atau pindah domisili. Petugas pun memproses berkas lebih cepat karena data sudah diisi dari rumah. Meski begitu, warga di daerah dengan sinyal lemah masih membutuhkan layanan tatap muka.",
     "q": "Ide pokok paragraf tersebut adalah…",
     "options": [
         "Layanan administrasi kependudukan daring memudahkan warga dan petugas",
         "Warga di daerah bersinyal lemah tidak bisa mengurus akta",
         "Antrean di kantor kependudukan selalu panjang",
         "Petugas kependudukan bekerja lebih lambat dari dulu",
         "Akta kelahiran wajib diurus secara daring",
     ], "key": 0,
     "explanation": "Kalimat pertama sampai ketiga membahas kemudahan layanan daring. Kalimat terakhir hanya catatan, bukan gagasan utama."},
    {"format": "TWK · Bahasa Indonesia", "level": 2,
     "pattern": "Kata baku: ingat pasangan yang sering keliru (analisis, apotek, mengubah, legalisasi, atlet).",
     "q": "Kalimat yang semua katanya baku adalah…",
     "options": [
         "Dia sedang menganalisis data di apotek.",
         "Dia sedang menganalisa data di apotik.",
         "Kami merubah jadwal rapat besok.",
         "Ijazah itu sudah dilegalisir notaris.",
         "Atlit itu berlatih setiap hari.",
     ], "key": 0,
     "explanation": "Bentuk baku: menganalisis, apotek, mengubah, dilegalisasi, atlet. Hanya kalimat pertama yang semuanya baku."},

    # ---------------- TKP · Anti-radikalisme ----------------
    {"format": "TKP · Anti-radikalisme", "pattern": "TKP: 5 = bertindak aktif dan tuntas, 4 = aktif sebagian, 3 = serahkan ke pihak lain, 2 = pasif, 1 = menghindar atau memperburuk.", "level": 2,
     "passage": "Di grup percakapan alumni, seorang anggota membagikan ajakan untuk \"memberi pelajaran\" dengan kekerasan kepada kelompok warga yang berbeda keyakinan di kota kalian.",
     "q": "Yang Anda lakukan adalah…",
     "options": [
         "Mengingatkan di grup bahwa ajakan kekerasan melanggar hukum, tidak ikut menyebarkan, lalu melapor ke admin grup dan kanal aduan resmi",
         "Menegur pengirimnya lewat pesan pribadi agar menghapus ajakan itu",
         "Meminta admin grup menegur anggota tersebut",
         "Diam dan tidak ikut menanggapi",
         "Meneruskan pesan itu ke grup lain untuk menanyakan pendapat",
     ], "key": [5, 4, 3, 2, 1],
     "explanation": "Respons terbaik menghentikan penyebaran, mengingatkan dengan tenang, dan memakai jalur resmi. Meneruskan pesan justru ikut menyebarkan ajakan kekerasan."},
    {"format": "TKP · Anti-radikalisme", "pattern": "TKP: 5 = bertindak aktif dan tuntas, 4 = aktif sebagian, 3 = serahkan ke pihak lain, 2 = pasif, 1 = menghindar atau memperburuk.", "level": 2,
     "passage": "Anda menerima video yang menyebut pemeluk agama tertentu sedang merencanakan kerusuhan. Sumber video tidak jelas dan belum ada berita resmi tentang hal itu.",
     "q": "Yang Anda lakukan adalah…",
     "options": [
         "Mengecek ke sumber resmi atau situs cek fakta, tidak menyebarkan, dan memberi tahu pengirim bahwa video belum terverifikasi",
         "Tidak menyebarkan dan mengingatkan pengirim agar tidak meneruskannya",
         "Menanyakan kebenarannya kepada pihak berwenang",
         "Menyimpan video itu sambil menunggu kabar resmi",
         "Meneruskan ke keluarga agar mereka waspada",
     ], "key": [5, 4, 3, 2, 1],
     "explanation": "Informasi yang belum jelas dan bisa memicu kebencian harus dihentikan dan diluruskan. Meneruskan, walau niatnya baik, ikut menyebarkan hoaks."},
    {"format": "TKP · Anti-radikalisme", "pattern": "TKP: 5 = bertindak aktif dan tuntas, 4 = aktif sebagian, 3 = serahkan ke pihak lain, 2 = pasif, 1 = menghindar atau memperburuk.", "level": 3,
     "passage": "Seorang rekan kerja belakangan sering berkata Pancasila bertentangan dengan agama dan mengajak Anda ikut kajian tertutup yang menolak hormat kepada bendera.",
     "q": "Yang Anda lakukan adalah…",
     "options": [
         "Mengajaknya berdialog dengan baik, menawarkan kajian yang terbuka dan resmi, dan melapor ke atasan jika ajakannya mengarah ke penolakan NKRI",
         "Mengajaknya berdialog dan menjelaskan bahwa Pancasila tidak bertentangan dengan agama",
         "Melaporkannya ke atasan agar ditangani",
         "Menjaga jarak dan menolak ajakannya secara halus",
         "Ikut kajian itu karena penasaran tanpa memberi tahu siapa pun",
     ], "key": [5, 4, 3, 2, 1],
     "explanation": "Pilihan terbaik merangkul lewat dialog sekaligus menyiapkan pelaporan bila ajakan mengarah ke penolakan dasar negara. Hanya berdialog tanpa langkah lanjut belum tuntas, dan ikut kajian diam-diam berisiko terpapar."},
    # ---------------- Tambahan sesuai panduan pola ----------------
    {"format": "TIU · Kecukupan data", "level": 3,
     "pattern": "Kecukupan data kasus kerja: ubah ke laju per jam, lalu cek apakah tiap laju diketahui.",
     "q": "Sebuah kolam diisi oleh pompa P dan pompa Q yang menyala bersamaan. Berapa jam sampai kolam penuh?",
     "statements": ["Pompa P sendiri dapat mengisi penuh kolam dalam 6 jam", "Pompa Q sendiri dapat mengisi penuh kolam dalam 3 jam"],
     "options": KD, "key": KD_BOTH,
     "explanation": "Butuh laju kedua pompa. Bersama: 1/6 + 1/3 = 1/2 kolam per jam, jadi penuh dalam 2 jam. Masing-masing saja tidak cukup."},
    {"format": "TIU · Deret", "level": 1,
     "pattern": "Deret: kalau selisih tidak tetap, cek selisih yang bergantian atau suku loncat.",
     "q": "3, 7, 6, 10, 9, 13, … Bilangan berikutnya adalah…",
     "options": ["11", "12", "14", "16", "17"], "key": 1,
     "explanation": "Polanya bergantian +4 lalu −1. Setelah 13 giliran −1, jadi 12."},
    {"format": "TIU · Deret", "level": 2,
     "pattern": "Suku ke-n deret aritmetika: Un = a + (n − 1) × beda.",
     "q": "Barisan 5, 8, 11, 14, … Suku ke-20 barisan tersebut adalah…",
     "options": ["59", "62", "64", "65", "68"], "key": 1,
     "explanation": "a = 5, beda 3. U20 = 5 + 19 × 3 = 62."},
    {"format": "TIU · Silogisme", "level": 2,
     "pattern": "Silogisme: pakai hanya premis yang relevan; kalimat yang tidak menyambung adalah pengecoh.",
     "passage": "Semua peserta pelatihan menerima sertifikat. Sebagian pegawai dinas mengikuti pelatihan. Gedung pelatihan berada di lantai dua.",
     "q": "Kesimpulan yang paling tepat adalah…",
     "options": [
         "Semua pegawai dinas menerima sertifikat",
         "Sebagian pegawai dinas menerima sertifikat",
         "Semua penerima sertifikat adalah pegawai dinas",
         "Sebagian pegawai dinas bekerja di lantai dua",
         "Tidak ada kesimpulan yang dapat ditarik",
     ], "key": 1,
     "explanation": "Semua peserta → sertifikat, dan sebagian pegawai adalah peserta, jadi sebagian pegawai menerima sertifikat. Kalimat tentang lantai dua tidak terkait."},
    {"format": "TIU · Analitis", "level": 2,
     "pattern": "Analitis: isi dulu syarat yang pasti, baru syarat pengecualian.",
     "passage": "Empat pegawai, K, L, M, dan N, mendapat giliran piket Senin sampai Kamis, satu orang per hari. M piket hari Kamis. N tidak piket hari Senin. L piket tepat sehari setelah K.",
     "q": "Siapa yang piket hari Senin?",
     "options": ["K", "L", "M", "N", "Tidak dapat ditentukan"], "key": 0,
     "explanation": "M di Kamis. Sisa Senin, Selasa, Rabu untuk K, L, N, dengan L tepat sehari setelah K. Kalau N di Selasa, K dan L tidak bisa berurutan; jadi N di Rabu, K Senin, L Selasa."},
    {"format": "TIU · Soal cerita", "level": 3,
     "pattern": "Soal cerita pekerjaan: ubah ke satuan orang-hari.",
     "q": "Pembangunan pos ronda dapat diselesaikan 8 orang dalam 12 hari. Setelah 3 hari bekerja, datang 4 orang tambahan. Total waktu penyelesaian pembangunan adalah…",
     "options": ["8 hari", "9 hari", "10 hari", "11 hari", "12 hari"], "key": 1,
     "explanation": "Total 8 × 12 = 96 orang-hari. Tiga hari pertama selesai 24, sisa 72 dikerjakan 12 orang = 6 hari. Total 3 + 6 = 9 hari."},
    {"format": "TIU · Penalaran induktif", "level": 1,
     "pattern": "Generalisasi: simpulan hanya seluas yang diamati; pilih opsi dengan 'cenderung/kemungkinan', buang yang 'semua/pasti'.",
     "passage": "Enam puskesmas di sebuah kabupaten mulai mengirim pengingat jadwal imunisasi lewat pesan singkat. Dalam setahun, jumlah balita yang datang tepat waktu di keenam puskesmas itu naik dari sekitar 60% menjadi 80%.",
     "q": "Simpulan yang paling sesuai dengan data tersebut adalah…",
     "options": ["Pengingat lewat pesan singkat cenderung membuat lebih banyak balita datang tepat waktu", "Semua orang tua pasti datang tepat waktu jika diberi pengingat", "Puskesmas lain di kabupaten itu tidak melayani imunisasi", "Jumlah balita di kabupaten itu bertambah", "Imunisasi tidak penting bagi balita yang datang terlambat"], "key": 0,
     "explanation": "Data dari enam puskesmas mendukung simpulan bahwa pengingat cenderung menaikkan kedatangan tepat waktu. 'Semua' dan 'pasti' terlalu luas, dan opsi lain membahas hal yang tidak ada dalam data."},
    {"format": "TWK · Analisis kasus", "level": 2,
     "pattern": "Bela negara non-militer: cari tindakan yang melindungi atau membangun negara sesuai profesi; menyebar informasi tanpa cek bukan bela negara.",
     "statements": [
         "Seorang programmer melaporkan celah keamanan situs pemerintah kepada pengelolanya alih-alih menyebarkannya",
         "Dokter muda memilih bertugas di puskesmas daerah terpencil",
         "Warga ikut ronda malam di lingkungannya",
         "Pemuda mengunggah ulang berita yang belum jelas sumbernya agar cepat viral",
     ],
     "q": "Tindakan yang termasuk bela negara non-militer adalah nomor…",
     "options": ["(1), (2), dan (3)", "(1) dan (4)", "(2) dan (4)", "(3) dan (4)", "Semua tindakan"], "key": 0, "keep_order": True,
     "explanation": "(1) menjaga keamanan siber, (2) mengabdi lewat profesi di daerah yang membutuhkan, (3) menjaga keamanan lingkungan. (4) justru berisiko menyebar hoaks."},
    {"format": "TWK · Analisis kasus", "level": 2,
     "pattern": "Integritas: opsi terbaik mencegah konflik kepentingan sejak awal dan terbuka kepada atasan.",
     "passage": "Anda menjadi panitia pengadaan barang di kantor. Saat membuka berkas, Anda mendapati salah satu peserta lelang adalah perusahaan milik saudara kandung Anda.",
     "q": "Tindakan yang paling mencerminkan integritas adalah…",
     "options": [
         "Melaporkan hubungan keluarga itu kepada atasan dan mundur dari penilaian lelang tersebut",
         "Tetap menilai karena yakin bisa bersikap objektif",
         "Meminta saudara Anda menarik diri dari lelang",
         "Merahasiakan hubungan itu agar tidak menimbulkan gosip",
         "Memberi nilai lebih rendah kepada perusahaan saudara agar terlihat netral",
     ], "key": 0,
     "explanation": "Konflik kepentingan harus diungkap dan dihindari. Mundur dari penilaian dan melapor menjaga proses tetap bersih. Menilai lebih rendah juga tidak adil."},
    {"format": "TWK · Bahasa Indonesia", "level": 1,
     "pattern": "Huruf kapital: nama jabatan ditulis kapital kalau diikuti nama orang, instansi, atau tempat.",
     "statements": [
         "Rapat itu dipimpin oleh Wakil Bupati Sumbawa.",
         "Kami berkunjung ke kantor gubernur Nusa Tenggara Barat.",
         "Laporan itu dikirim pada hari Jumat.",
         "Pak Ahmad menjabat sebagai camat sejak 2020.",
     ],
     "q": "Kalimat yang penulisan huruf kapitalnya salah adalah nomor…",
     "options": ["(1)", "(2)", "(3)", "(4)", "Semua benar"], "key": 1, "keep_order": True,
     "explanation": "\"Gubernur\" diikuti nama tempat, jadi ditulis Gubernur Nusa Tenggara Barat. \"Camat\" di kalimat (4) tidak diikuti nama, jadi huruf kecil sudah benar."},
]
