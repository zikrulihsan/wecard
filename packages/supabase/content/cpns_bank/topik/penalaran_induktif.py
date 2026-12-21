# TIU · Analogi & Penalaran (vol 2, sec 1), format SKD.
# Menggantikan soal hafalan lama topik "penalaran-induktif" di tiu.py.
# Porsi: analogi verbal (18 soal) + penalaran induktif dari bacaan pendek
# (12 soal: generalisasi, sebab-akibat, analogi induktif, memperkuat/memperlemah,
# kesimpulan paling hati-hati). Semua soal orisinal.

P_AN = "Analogi: rumuskan hubungan A dan B dalam satu kalimat (urutannya ikut dihitung), lalu uji kalimat itu ke tiap opsi."
P_AN_C = "Analogi A : B = C : …: buat kalimat hubungan dari A dan B, lalu cari kata yang membuat C memenuhi kalimat yang sama."
P_AN_K = "Analogi kalimat: ganti kata dalam kalimat soal dengan perannya (pelaku, objek, alat, tempat), lalu cari opsi dengan susunan peran yang sama."
P_AN_X = "Analogi kecuali: rumuskan hubungan yang dimiliki sebagian besar pasangan, lalu cari satu pasangan yang menyimpang, termasuk yang urutannya terbalik."
P_AN_3 = "Analogi tiga kata: cek hubungan A→B dan B→C sekaligus, termasuk arah urutannya."
P_GEN = "Generalisasi: simpulan hanya seluas yang diamati; pilih opsi dengan 'cenderung/kemungkinan', buang yang 'semua/pasti/satu-satunya'."
P_SA = "Sebab-akibat: urutan waktu baru dugaan sebab; cek faktor ketiga dan buang opsi yang menambah informasi di luar bacaan."
P_ANL = "Analogi induktif: dua hal yang mirip pada faktor penentu kemungkinan memberi hasil serupa; kalau faktor penentunya berbeda, analoginya lemah."
P_HATI = "Kesimpulan paling hati-hati: batasi pada kelompok yang benar-benar diamati, jangan menambah perbandingan atau angka yang tidak ada."
P_KUAT = "Memperkuat: pilih informasi yang menyingkirkan penjelasan lain, misalnya kelompok pembanding yang setara."
P_LEMAH = "Memperlemah: pilih informasi yang memberi penjelasan lain atas hasil yang sama."
P_MILL = "Cari faktor penyebab: faktor yang selalu ada saat hasil muncul dan selalu tidak ada saat hasil tidak muncul."
P_SESAT = "Generalisasi tergesa-gesa: simpulan tentang seluruh kelompok dari satu-dua kejadian; sampel acak yang besar atau pola bertahun-tahun bukan termasuk."

PETAK_CABAI = {
    "caption": "Uji empat petak kebun cabai selama satu musim",
    "headers": ["Petak", "Pupuk kandang", "Mulsa plastik", "Irigasi tetes", "Serangan jamur"],
    "rows": [
        ["I", "Ya", "Ya", "Tidak", "Rendah"],
        ["II", "Ya", "Tidak", "Tidak", "Tinggi"],
        ["III", "Tidak", "Ya", "Ya", "Rendah"],
        ["IV", "Tidak", "Tidak", "Ya", "Tinggi"],
    ],
}

TOPIC = {
    "section": "c5000000-0000-0000-0002-000000000001", "vol": 2, "sec": 1,
    "rename": {
        "name": "Analogi & Penalaran",
        "description": "Analogi verbal dan penalaran induktif dari bacaan pendek: menemukan hubungan kata, menarik generalisasi, menilai sebab-akibat, dan memilih kesimpulan yang paling hati-hati.",
    },
    "_expect_replaces": {
        "c5000000-0002-0001-0000-000000000001": (1, 1), "c5000000-0002-0001-0000-000000000002": (1, 2),
        "c5000000-0002-0001-0000-000000000005": (2, 5), "c5000000-0002-0001-0000-000000000006": (2, 6),
        "c5000000-0002-0001-0000-000000000003": (3, 3), "c5000000-0002-0001-0000-000000000004": (3, 4),
    },
    "items": [
        # ---------------- Level 1 ----------------
        {"level": 1, "pattern": P_AN, "q": "NELAYAN : LAUT = …",
         "options": ["Penjahit : Jarum", "Koki : Masakan", "Pedagang : Pembeli", "Petani : Sawah", "Hakim : Keadilan"], "key": 3,
         "explanation": "Hubungannya: laut adalah tempat nelayan bekerja. Sawah adalah tempat petani bekerja. Penjahit : jarum memang sama-sama profesi, tetapi hubungannya pelaku dan alat, bukan tempat kerja."},
        {"level": 1, "pattern": P_AN_C, "q": "PILOT : PESAWAT = MASINIS : …",
         "options": ["Kereta api", "Stasiun", "Rel", "Penumpang", "Kondektur"], "key": 0,
         "explanation": "Pilot mengemudikan pesawat, jadi masinis mengemudikan kereta api. Stasiun adalah tempat naik-turun (setara bandara) dan rel adalah jalurnya, keduanya bukan kendaraan yang dikemudikan."},
        {"level": 1, "pattern": P_AN, "q": "GELAP : TERANG = …",
         "options": ["Pagi : Siang", "Panas : Terik", "Sempit : Luas", "Basah : Air", "Tinggi : Menjulang"], "key": 2,
         "explanation": "Gelap dan terang berlawanan makna. Sempit dan luas juga berlawanan. Pagi : siang hanya urutan waktu, sedangkan panas : terik dan tinggi : menjulang justru searah maknanya."},
        {"level": 1, "pattern": P_AN, "q": "RODA : SEPEDA = …",
         "options": ["Bensin : Motor", "Sopir : Bus", "Kunci : Gembok", "Garasi : Mobil", "Daun : Pohon"], "key": 4,
         "explanation": "Roda adalah bagian dari sepeda, seperti daun adalah bagian dari pohon. Bensin : motor tampak dekat, tetapi bensin hanya bahan bakar yang dipakai motor, bukan bagian tubuh motor."},
        {"level": 1, "pattern": P_AN_K,
         "q": "Nakhoda memimpin pelayaran sebuah kapal, sebagaimana … memimpin jalannya persidangan di pengadilan.",
         "options": ["Panitera", "Jaksa penuntut umum", "Pengacara", "Saksi ahli", "Hakim ketua"], "key": 4,
         "explanation": "Hubungannya: orang yang memimpin suatu kegiatan. Sidang dipimpin hakim ketua. Panitera, jaksa, dan pengacara ikut dalam sidang, tetapi tugasnya mencatat, menuntut, dan membela, bukan memimpin."},
        {"level": 1, "pattern": P_AN_C, "q": "BENIH : POHON = TELUR : …",
         "options": ["Cangkang", "Sarang", "Ayam", "Kuning telur", "Martabak"], "key": 2,
         "explanation": "Benih adalah tahap awal yang tumbuh menjadi pohon. Telur adalah tahap awal yang menetas dan tumbuh menjadi ayam. Cangkang dan kuning telur hanya bagian telur, sedangkan martabak adalah olahan, bukan hasil pertumbuhan."},
        {"level": 1, "pattern": P_SA,
         "passage": "Selama bertahun-tahun, Jalan Kenanga selalu tergenang setiap kali hujan deras. Bulan lalu saluran air di sepanjang jalan itu dibersihkan dan diperlebar. Sejak itu, tiga kali hujan deras turun tanpa meninggalkan genangan.",
         "q": "Pernyataan yang paling tepat tentang peristiwa tersebut adalah…",
         "options": [
             "Hujan deras tidak lagi turun di Jalan Kenanga",
             "Perbaikan saluran air kemungkinan besar menjadi sebab hilangnya genangan",
             "Genangan hilang karena Jalan Kenanga diaspal ulang",
             "Saluran air tidak berhubungan dengan genangan",
             "Semua jalan di kota itu kini bebas genangan",
         ], "key": 1,
         "explanation": "Satu-satunya perubahan yang disebut adalah perbaikan saluran, dan setelahnya genangan tidak muncul meski hujan deras tetap turun. Pengaspalan ulang tidak disebut dalam bacaan, dan bacaan hanya membahas Jalan Kenanga, bukan semua jalan."},
        {"level": 1, "pattern": P_ANL,
         "passage": "Desa P dan Desa Q sama-sama terletak di lereng gunung pada ketinggian sekitar 1.200 meter, dengan curah hujan dan jenis tanah yang mirip. Sejak lima tahun lalu, petani Desa P berhasil membudidayakan kopi arabika.",
         "q": "Simpulan yang paling masuk akal adalah…",
         "options": [
             "Petani Desa Q pasti memanen kopi lebih banyak daripada Desa P",
             "Desa Q hanya cocok ditanami kopi",
             "Kopi arabika hanya dapat tumbuh di lereng gunung",
             "Desa P akan segera berhenti menanam kopi",
             "Kopi arabika kemungkinan juga cocok dibudidayakan di Desa Q",
         ], "key": 4,
         "explanation": "Kedua desa mirip pada hal yang menentukan pertumbuhan kopi (ketinggian, hujan, tanah), jadi hasil di Desa P bisa menjadi dasar dugaan untuk Desa Q. Opsi 'pasti lebih banyak' terlalu jauh, karena analogi hanya mendukung kemungkinan, bukan kepastian atau besarnya hasil."},

        # ---------------- Level 2 ----------------
        {"level": 2, "pattern": P_AN, "q": "PADI : LUMBUNG = …",
         "options": ["Beras : Nasi", "Petani : Sawah", "Uang : Brankas", "Benang : Kain", "Ikan : Jala"], "key": 2,
         "explanation": "Lumbung adalah tempat menyimpan padi. Brankas adalah tempat menyimpan uang. Ikan : jala adalah pengecoh: jala dipakai untuk menangkap ikan, bukan untuk menyimpannya."},
        {"level": 2, "pattern": P_AN_C, "q": "VIRUS : PENYAKIT = API : …",
         "options": ["Kebakaran", "Pemadam", "Kayu", "Korek", "Oksigen"], "key": 0,
         "explanation": "Virus dapat menimbulkan penyakit, dan api dapat menimbulkan kebakaran. Pemadam adalah penangkal (setara obat), sedangkan kayu, korek, dan oksigen adalah hal yang menyebabkan api menyala, bukan akibat dari api."},
        {"level": 2, "pattern": P_AN_K, "q": "Petani memanen padi dengan sabit. Kalimat yang hubungannya sama adalah…",
         "options": [
             "Penjahit menjahit baju di kios",
             "Sabit diasah oleh petani di rumah",
             "Nelayan menangkap ikan dengan jala",
             "Guru mengajar murid dengan sabar",
             "Nelayan menjual ikan di pelelangan",
         ], "key": 2,
         "explanation": "Susunan perannya: pelaku, kegiatan memperoleh hasil, hasil, lalu alat. Nelayan menangkap ikan dengan jala punya susunan yang sama. Guru mengajar dengan sabar memakai kata 'dengan', tetapi yang mengikutinya cara, bukan alat."},
        {"level": 2, "pattern": P_AN_C, "q": "PENULIS : NASKAH = KOMPONIS : …",
         "options": ["Penyanyi", "Piano", "Konser", "Nada", "Lagu"], "key": 4,
         "explanation": "Penulis menciptakan naskah sebagai karyanya, dan komponis menciptakan lagu. Penyanyi hanya membawakan lagu, piano adalah alat, dan nada adalah unsur penyusun lagu, bukan karya utuhnya."},
        {"level": 2, "pattern": P_AN, "q": "UNGGAS : BEBEK = …",
         "options": ["Kucing : Hewan", "Reptil : Buaya", "Ikan : Insang", "Mamalia : Menyusui", "Ayam : Bebek"], "key": 1,
         "explanation": "Unggas adalah golongan, bebek salah satu anggotanya (umum : khusus). Reptil : buaya punya urutan yang sama. Kucing : hewan juga golongan dan anggota, tetapi urutannya terbalik (khusus : umum)."},
        {"level": 2, "pattern": P_AN_C, "q": "… : AIR = LAPAR : …",
         "options": ["Minum : Makan", "Basah : Kenyang", "Haus : Kenyang", "Dahaga : Lapar", "Haus : Makanan"], "key": 4,
         "explanation": "Isian yang tepat membentuk HAUS : AIR = LAPAR : MAKANAN, yaitu keadaan kekurangan dan hal yang dibutuhkan untuk mengatasinya. Haus : kenyang menggoda, tetapi lapar : kenyang adalah lawan kata, bukan keadaan dan kebutuhannya."},
        {"level": 2, "pattern": P_SA,
         "passage": "Data kepolisian sebuah kota menunjukkan bahwa kelurahan yang memiliki lebih banyak kedai kopi juga mencatat lebih banyak pencurian sepeda motor. Kelurahan-kelurahan itu umumnya berada di pusat kota yang padat dan ramai hingga malam.",
         "q": "Penjelasan yang paling masuk akal atas data tersebut adalah…",
         "options": [
             "Kedai kopi menyebabkan pencurian sepeda motor",
             "Para pencuri sepeda motor membuka kedai kopi",
             "Jumlah kedai kopi harus dibatasi agar pencurian turun",
             "Kepadatan dan keramaian kawasan kemungkinan memengaruhi keduanya",
             "Tidak mungkin ada hubungan apa pun antara kedua data itu",
         ], "key": 3,
         "explanation": "Dua hal yang naik bersama belum tentu sebab-akibat. Kawasan padat dan ramai menarik banyak kedai kopi sekaligus menyediakan banyak motor terparkir, jadi keramaian adalah faktor ketiga. Opsi 'tidak mungkin ada hubungan' juga keliru karena terlalu mutlak."},
        {"level": 2, "pattern": P_ANL,
         "passage": "Aplikasi antrean berhasil memangkas waktu tunggu di kantor imigrasi sebuah kota besar, tempat hampir semua pemohon terbiasa memakai ponsel pintar. Pemerintah berencana menerapkan aplikasi yang sama di kantor kecamatan terpencil yang sebagian besar warganya lansia dan sinyal internetnya lemah.",
         "q": "Penilaian yang paling tepat terhadap rencana tersebut adalah…",
         "options": [
             "Keberhasilan di kota besar belum tentu terulang karena kedua tempat berbeda pada hal yang menentukan",
             "Aplikasi pasti berhasil karena sudah terbukti di kantor imigrasi",
             "Aplikasi pasti gagal total di kantor kecamatan",
             "Warga lansia sebaiknya dilarang datang ke kantor kecamatan",
             "Kantor imigrasi lebih penting daripada kantor kecamatan",
         ], "key": 0,
         "explanation": "Aplikasi berhasil karena penggunanya terbiasa dengan ponsel dan sinyalnya baik, padahal justru dua hal itu yang berbeda di kecamatan. Analoginya lemah, sehingga hasilnya belum bisa dipastikan. Opsi 'pasti gagal total' juga terlalu pasti, karena bacaan tidak cukup untuk memastikan kegagalan."},

        # ---------------- Level 3 ----------------
        {"level": 3, "pattern": P_AN_3, "q": "BENANG : KAIN : BAJU = …",
         "options": ["Roti : Tepung : Gandum", "Kayu : Meja : Kursi", "Susu : Sapi : Keju", "Gandum : Tepung : Roti", "Air : Es : Uap"], "key": 3,
         "explanation": "Benang diolah menjadi kain, lalu kain diolah menjadi baju: bahan mentah, bahan setengah jadi, produk jadi. Gandum, tepung, roti mengikuti urutan yang sama. Roti : tepung : gandum memakai kata yang sama, tetapi urutannya terbalik."},
        {"level": 3, "pattern": P_AN, "q": "VAKSIN : INFEKSI = …",
         "options": ["Obat : Sembuh", "Tanggul : Banjir", "Pupuk : Panen", "Api : Asap", "Dokter : Pasien"], "key": 1,
         "explanation": "Vaksin diberikan sebelum terjadi infeksi untuk mencegahnya. Tanggul dibangun sebelum banjir untuk mencegahnya. Obat : sembuh menggoda karena sama-sama soal kesehatan, tetapi obat dipakai setelah sakit dan sembuh adalah hasilnya, bukan hal yang dicegah."},
        {"level": 3, "pattern": P_AN_C, "q": "KEMARAU PANJANG : GAGAL PANEN = INFLASI TINGGI : …",
         "options": ["Harga naik terus-menerus", "Uang beredar berlebihan", "Daya beli melemah", "Deflasi", "Bank sentral"], "key": 2,
         "explanation": "Kemarau panjang menimbulkan gagal panen sebagai akibatnya. Inflasi tinggi menimbulkan melemahnya daya beli. Harga naik terus-menerus adalah pengertian inflasi itu sendiri, bukan akibatnya, sedangkan uang beredar berlebihan justru salah satu penyebabnya."},
        {"level": 3, "pattern": P_AN_X, "q": "Pasangan kata berikut memiliki hubungan yang sama, KECUALI…",
         "options": ["Kuas : Pelukis", "Stetoskop : Dokter", "Palu : Hakim", "Cangkul : Petani", "Penjahit : Jarum"], "key": 4,
         "explanation": "Empat pasangan berpola alat : orang yang memakainya. Penjahit : jarum memakai hubungan yang sama tetapi urutannya terbalik (pemakai : alat), jadi itulah yang menyimpang. Dalam analogi, urutan kata ikut menentukan hubungan."},
        {"level": 3, "pattern": P_MILL, "table": PETAK_CABAI,
         "q": "Berdasarkan tabel, faktor yang paling mungkin menekan serangan jamur adalah…",
         "options": ["Pupuk kandang", "Mulsa plastik", "Irigasi tetes", "Pupuk kandang dan irigasi tetes bersama-sama", "Tidak ada faktor yang dapat diduga"], "key": 1,
         "explanation": "Mulsa plastik selalu ada pada petak dengan serangan rendah (I dan III) dan selalu tidak ada pada petak dengan serangan tinggi (II dan IV). Pupuk kandang ada di petak I (rendah) dan II (tinggi), jadi tidak menentukan. Gabungan pupuk kandang dan irigasi tetes tidak pernah dicoba di petak mana pun."},
        {"level": 3, "pattern": P_SA,
         "passage": "Survei terhadap 500 rumah tangga yang dipilih secara acak di sebuah kabupaten menunjukkan 64% memasak dengan elpiji dan sisanya dengan kayu bakar. Hampir semua rumah tangga pengguna kayu bakar tinggal di desa yang berjarak lebih dari 15 km dari agen elpiji terdekat.",
         "q": "Simpulan yang paling dapat dipertanggungjawabkan adalah…",
         "options": [
             "Jarak ke agen elpiji kemungkinan menjadi salah satu faktor rumah tangga masih memakai kayu bakar",
             "Tepat 64% rumah tangga di Indonesia memasak dengan elpiji",
             "Rumah tangga pengguna kayu bakar menolak memakai elpiji",
             "Jika agen elpiji dibangun di setiap desa, semua rumah tangga pasti beralih ke elpiji",
             "Kayu bakar lebih murah daripada elpiji",
         ], "key": 0,
         "explanation": "Data mengaitkan pemakaian kayu bakar dengan jarak ke agen, jadi jarak layak diduga sebagai salah satu faktor. Opsi 'semua pasti beralih' melompat terlalu jauh karena mungkin ada faktor lain, dan sampel hanya mewakili kabupaten itu, bukan Indonesia. Soal harga tidak ada datanya."},
        {"level": 3, "pattern": P_GEN,
         "passage": "Program bank sampah dijalankan di 12 RW. Di 9 RW yang pengurusnya rutin mengumumkan jumlah tabungan sampah warga setiap bulan, volume sampah terpilah naik selama setahun. Di 3 RW yang pengurusnya jarang mengumumkan hal itu, volume sampah terpilah tidak berubah.",
         "q": "Simpulan yang paling sesuai dengan data tersebut adalah…",
         "options": [
             "Bank sampah tidak bermanfaat bagi tiga RW tersebut",
             "Warga di tiga RW itu tidak peduli terhadap lingkungan",
             "Pengumuman tabungan secara rutin tampaknya mendukung keberhasilan bank sampah",
             "Pengumuman rutin pasti menaikkan volume sampah terpilah di RW mana pun",
             "Program bank sampah sebaiknya dihentikan",
         ], "key": 2,
         "explanation": "Pembeda antara RW yang berhasil dan yang tidak adalah rutin atau tidaknya pengumuman, jadi simpulan yang wajar menyebut pengumuman rutin sebagai faktor pendukung. Kata 'pasti' dan 'di RW mana pun' terlalu luas untuk data 12 RW, dan tuduhan warga tidak peduli tidak didukung bacaan."},
        {"level": 3, "pattern": P_SESAT,
         "statements": [
             "Dua kali membeli sayur di pasar itu saya mendapat timbangan kurang, jadi semua pedagang di pasar itu curang.",
             "Dari 1.200 pemilih yang dipilih acak di seluruh provinsi, 58% puas dengan layanan KTP elektronik, jadi diperkirakan lebih dari separuh pemilih di provinsi itu puas.",
             "Seorang pegawai baru terlambat sekali pada minggu pertamanya, jadi pegawai angkatan baru tidak disiplin.",
             "Lima tahun terakhir harga bawang merah selalu naik menjelang hari raya, jadi tahun ini harganya kemungkinan naik juga.",
         ],
         "q": "Penalaran yang termasuk generalisasi tergesa-gesa adalah nomor…",
         "options": ["(1) dan (2)", "(1) dan (3)", "(2) dan (4)", "(3) dan (4)", "(1), (3), dan (4)"], "key": 1, "keep_order": True,
         "explanation": "(1) dan (3) menyimpulkan seluruh kelompok dari satu-dua kejadian. (2) memakai sampel acak yang besar, dan (4) memprediksi dengan hati-hati dari pola lima tahun, jadi keduanya penalaran induktif yang wajar. Opsi yang memasukkan (4) keliru karena prediksinya memakai kata 'kemungkinan', bukan klaim mutlak."},
    ],
    # Slot kartu kisi 2026 di topik ini ditulis ulang; id tetap.
    "replaces": {
        "c5000000-0002-0001-0000-000000000001": {"level": 1, "sort": 1, "pattern": P_AN, "q": "PENA : MENULIS = …",
         "options": ["Kertas : Mencetak", "Gunting : Memotong", "Dokter : Mengobati", "Lapar : Makan", "Jalan : Berlari"], "key": 1,
         "explanation": "Pena adalah alat untuk menulis, dan gunting adalah alat untuk memotong. Dokter : mengobati menggoda, tetapi dokter adalah pelaku pekerjaan, bukan alat. Kertas hanya bahan yang dicetaki."},
        "c5000000-0002-0001-0000-000000000002": {"level": 1, "sort": 2, "pattern": P_GEN,
         "passage": "Empat perpustakaan desa di sebuah kecamatan menambah koleksi buku cerita bergambar pada awal tahun. Dalam enam bulan berikutnya, kunjungan anak usia SD di keempat perpustakaan itu meningkat.",
         "q": "Simpulan yang paling sesuai dengan data tersebut adalah…",
         "options": [
             "Semua perpustakaan di Indonesia akan ramai jika menambah buku bergambar",
             "Anak SD tidak suka membaca buku tanpa gambar",
             "Kunjungan orang dewasa ke perpustakaan desa menurun",
             "Penambahan buku cerita bergambar cenderung menarik lebih banyak anak SD berkunjung",
             "Buku cerita bergambar adalah satu-satunya alasan anak datang ke perpustakaan",
         ], "key": 3,
         "explanation": "Pola yang sama muncul di keempat perpustakaan, sehingga wajar disimpulkan buku bergambar cenderung menarik anak SD. Opsi 'semua perpustakaan di Indonesia' terlalu luas untuk data empat desa, dan 'satu-satunya alasan' tidak didukung bacaan."},
        "c5000000-0002-0001-0000-000000000005": {"level": 2, "sort": 5, "pattern": P_AN, "q": "HANGAT : PANAS = …",
         "options": ["Panas : Dingin", "Dingin : Sejuk", "Api : Panas", "Sejuk : Dingin", "Musim : Kemarau"], "key": 3,
         "explanation": "Hangat adalah tingkat yang lebih ringan dari panas pada sifat yang sama. Sejuk adalah tingkat yang lebih ringan dari dingin. Dingin : sejuk memakai kata yang sama tetapi urutannya terbalik (lebih kuat ke lebih ringan)."},
        "c5000000-0002-0001-0000-000000000006": {"level": 2, "sort": 6, "pattern": P_HATI,
         "passage": "Dinas pariwisata menyebarkan survei daring lewat akun media sosialnya. Sebanyak 600 orang mengisi survei, dan 85% di antaranya menilai festival budaya tahun ini sukses.",
         "q": "Simpulan yang paling hati-hati dari data tersebut adalah…",
         "options": [
             "85% warga kabupaten menilai festival budaya tahun ini sukses",
             "Sebagian besar responden survei di akun dinas menilai festival tahun ini sukses",
             "Festival tahun ini lebih sukses daripada festival tahun lalu",
             "15% responden menilai festival tahun ini gagal",
             "Dinas pariwisata tidak perlu lagi mengevaluasi festival",
         ], "key": 1,
         "explanation": "Responden adalah orang yang mengikuti akun dinas dan mau mengisi, bukan sampel acak warga, jadi simpulan harus dibatasi pada responden. Opsi 15% gagal menjebak: sisa 15% bisa saja menjawab biasa saja, tidak harus gagal. Perbandingan dengan tahun lalu tidak ada datanya."},
        "c5000000-0002-0001-0000-000000000003": {"level": 3, "sort": 3, "pattern": P_KUAT,
         "passage": "Puskesmas sebuah kecamatan mengadakan kelas memasak menu bergizi untuk ibu hamil. Dalam enam bulan, angka anemia di antara peserta kelas turun. Kepala puskesmas menyimpulkan kelas memasak itu menurunkan anemia ibu hamil.",
         "q": "Informasi yang paling MEMPERKUAT simpulan kepala puskesmas adalah…",
         "options": [
             "Kelas memasak diikuti lebih dari 100 ibu hamil",
             "Peserta kelas juga mulai menerima tablet tambah darah gratis pada bulan yang sama",
             "Instruktur kelas adalah ahli gizi berpengalaman",
             "Ibu hamil di kecamatan itu yang kondisinya setara tetapi tidak ikut kelas tidak mengalami penurunan anemia pada periode yang sama",
             "Para peserta menyukai resep yang diajarkan",
         ], "key": 3,
         "explanation": "Kelompok pembanding yang setara tetapi tidak ikut kelas dan tidak membaik menyingkirkan penjelasan lain, sehingga kelas makin layak dianggap penyebabnya. Tablet tambah darah justru memperlemah karena memberi penyebab lain. Jumlah peserta dan keahlian instruktur tidak menunjukkan hubungan sebab-akibat."},
        "c5000000-0002-0001-0000-000000000004": {"level": 3, "sort": 4, "pattern": P_LEMAH,
         "passage": "Setelah kamera tilang elektronik dipasang di sepuluh persimpangan, jumlah kecelakaan di persimpangan itu turun 30% dibanding tahun sebelumnya. Wali kota menyimpulkan bahwa kamera tilang menurunkan kecelakaan.",
         "q": "Pernyataan yang paling MEMPERLEMAH simpulan wali kota adalah…",
         "options": [
             "Pada tahun yang sama, kecelakaan di persimpangan lain yang tanpa kamera juga turun sekitar 30% setelah perbaikan jalan di seluruh kota",
             "Pemasangan kamera tilang menelan biaya besar",
             "Sebagian pengendara mengeluhkan besarnya denda tilang",
             "Jumlah pelanggaran yang terekam kamera menurun setiap bulan",
             "Kota tetangga juga berencana memasang kamera tilang",
         ], "key": 0,
         "explanation": "Jika persimpangan tanpa kamera mengalami penurunan yang sama, penurunan itu lebih mungkin disebabkan perbaikan jalan, bukan kamera. Turunnya pelanggaran yang terekam justru mendukung peran kamera. Biaya dan keluhan denda tidak menyentuh hubungan sebab-akibatnya."},
    },
}
