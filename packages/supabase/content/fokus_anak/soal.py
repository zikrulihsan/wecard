"""Isi seri "Jago Fokus": latihan mendengar dan logika untuk anak.

Tiap kartu dibuat lewat satu fungsi per format:

    dengar(level, teks, [(tanya, jawab), ...], catatan)
    lakukan(level, perintah)          perintah dibacakan sekali, anak menjalankan
    pilih(level, soal, benar, [salah x3], alasan)
    benar_salah(level, pernyataan, benar?, alasan)
    urut(level, soal, [langkah dalam urutan benar], alasan)
    tebak(level, soal, [petunjuk], jawaban, alasan)

`level` = bintang 1-5 yang tampil di kartu.
"""


def dengar(level, text, questions, note=""):
    details = {"questions": [{"question": q, "answer": a} for q, a in questions]}
    return ("listening", level, text, details | ({"explanation": note} if note else {}))


def lakukan(level, text):
    return ("action", level, text, None)


def pilih(level, text, right, wrong, why):
    return ("multiple_choice", level, text, {"right": right, "wrong": wrong, "explanation": why})


def benar_salah(level, text, is_true, why):
    return ("true_false", level, text, {"isTrue": is_true, "explanation": why})


def urut(level, text, items, why=""):
    return ("ordering", level, text, {"items": items} | ({"explanation": why} if why else {}))


def tebak(level, text, clues, answer, why=""):
    return ("clue", level, text, {"clues": clues, "answer": answer} | ({"explanation": why} if why else {}))


EDITIONS = [
    {
        "slug": "dengar-dan-jawab",
        "name": "Dengar & Jawab",
        "theme": "teal",
        "mode": "mendengar",
        "description": "Mulai umur 5 tahun. Bacakan satu kalimat sekali saja, lalu anak menjawab tanpa mengintip.",
        "sections": [
            {
                "slug": "satu-kalimat",
                "name": "Satu Kalimat",
                "description": "Siapa, melakukan apa.",
                "icon": "👂",
                "cards": [
                    dengar(1, "Kelinci putih makan wortel.", [("Hewan apa yang makan?", "Kelinci"), ("Apa warna kelincinya?", "Putih"), ("Apa yang dimakan?", "Wortel")]),
                    dengar(1, "Dina meniup balon kuning.", [("Siapa yang meniup balon?", "Dina"), ("Apa warna balonnya?", "Kuning")]),
                    dengar(1, "Ayah mencuci mobil.", [("Siapa yang mencuci?", "Ayah"), ("Apa yang dicuci?", "Mobil")]),
                    dengar(1, "Bebek berenang di kolam.", [("Hewan apa yang berenang?", "Bebek"), ("Berenang di mana?", "Di kolam")]),
                    dengar(1, "Kakak memakai topi merah.", [("Siapa yang memakai topi?", "Kakak"), ("Apa warna topinya?", "Merah")]),
                    dengar(2, "Dua burung kecil bertengger di pagar.", [("Berapa burungnya?", "Dua"), ("Burungnya besar atau kecil?", "Kecil"), ("Bertengger di mana?", "Di pagar")]),
                    dengar(2, "Nenek menyimpan kue di dalam kotak biru.", [("Apa yang disimpan Nenek?", "Kue"), ("Disimpan di mana?", "Di dalam kotak biru")]),
                    dengar(2, "Tika menggambar ikan, bukan kapal.", [("Apa yang digambar Tika?", "Ikan"), ("Apakah Tika menggambar kapal?", "Tidak")], "Kata \"bukan\" gampang terlewat kalau tidak fokus."),
                    dengar(2, "Adik minum susu, Kakak minum teh.", [("Siapa yang minum teh?", "Kakak"), ("Adik minum apa?", "Susu")]),
                    dengar(2, "Kucing hitam mengejar kupu-kupu di taman.", [("Apa warna kucingnya?", "Hitam"), ("Apa yang dikejar?", "Kupu-kupu"), ("Di mana kejadiannya?", "Di taman")]),
                ],
            },
            {
                "slug": "kapan-dan-di-mana",
                "name": "Kapan & Di Mana",
                "description": "Kalimatnya mulai panjang, detailnya bertambah.",
                "icon": "🗺️",
                "cards": [
                    dengar(2, "Tadi malam Reno membaca buku dinosaurus di kamarnya.", [("Kapan Reno membaca?", "Tadi malam"), ("Buku tentang apa?", "Dinosaurus"), ("Di mana ia membaca?", "Di kamarnya")]),
                    dengar(2, "Hari Minggu, Paman mengajak kami memancing di danau.", [("Hari apa mereka memancing?", "Hari Minggu"), ("Siapa yang mengajak?", "Paman"), ("Memancing di mana?", "Di danau")]),
                    dengar(2, "Setelah makan siang, Salsa tidur sebentar di sofa.", [("Kapan Salsa tidur?", "Setelah makan siang"), ("Tidur di mana?", "Di sofa")]),
                    dengar(3, "Sebelum berangkat sekolah, Galih memberi makan tiga ekor ayam di belakang rumah.", [("Kapan Galih memberi makan ayam?", "Sebelum berangkat sekolah"), ("Ada berapa ayam?", "Tiga ekor"), ("Di mana ayamnya?", "Di belakang rumah")]),
                    dengar(3, "Setiap hari Rabu, Wulan berlatih menari di sanggar dekat pasar.", [("Hari apa Wulan berlatih?", "Setiap hari Rabu"), ("Wulan berlatih apa?", "Menari"), ("Sanggarnya dekat apa?", "Dekat pasar")]),
                    dengar(3, "Besok pagi Ibu akan pergi ke pasar, bukan ke kantor.", [("Kapan Ibu pergi?", "Besok pagi"), ("Ibu akan pergi ke mana?", "Ke pasar"), ("Apakah Ibu ke kantor besok pagi?", "Tidak")]),
                    dengar(3, "Kereta berangkat pukul tujuh, tetapi Om Dedi baru tiba pukul delapan.", [("Pukul berapa kereta berangkat?", "Pukul tujuh"), ("Pukul berapa Om Dedi tiba?", "Pukul delapan"), ("Apakah Om Dedi sempat naik kereta itu?", "Tidak, ia terlambat")]),
                    dengar(3, "Payung hijau ada di balik pintu, payung merah ada di dalam mobil.", [("Payung mana yang ada di mobil?", "Payung merah"), ("Di mana payung hijau?", "Di balik pintu")]),
                    dengar(3, "Waktu liburan, Naufal naik kapal ke pulau kecil bersama kakek dan sepupunya.", [("Naufal naik apa?", "Kapal"), ("Pergi ke mana?", "Ke pulau kecil"), ("Bersama siapa saja?", "Kakek dan sepupunya")]),
                    dengar(3, "Di rak atas ada lima buku, di rak bawah ada dua boneka.", [("Apa yang ada di rak bawah?", "Dua boneka"), ("Ada berapa buku?", "Lima"), ("Bukunya di rak mana?", "Rak atas")]),
                ],
            },
            {
                "slug": "dengar-lalu-lakukan",
                "name": "Dengar, Lalu Lakukan",
                "description": "Bacakan perintahnya sekali. Anak mulai bergerak setelah kalimatnya selesai.",
                "icon": "🤸",
                "cards": [
                    lakukan(1, "Dengar dulu sampai selesai: tepuk tangan dua kali, lalu sentuh hidungmu."),
                    lakukan(1, "Dengar dulu sampai selesai: lompat satu kali, lalu duduk."),
                    lakukan(2, "Dengar dulu sampai selesai: pegang telinga, pegang lutut, lalu angkat kedua tangan."),
                    lakukan(2, "Aku sebut beberapa benda. Tepuk tangan hanya kalau kamu mendengar nama hewan: meja, kucing, sepatu, ikan, awan, gajah."),
                    lakukan(2, "Dengar dulu sampai selesai: ambil satu benda berwarna putih, lalu taruh di sebelah kananku."),
                    lakukan(3, "Ulangi angka ini dengan urutan yang sama: 4, 9, 2. Kalau berhasil, coba: 7, 1, 5, 3."),
                    lakukan(3, "Kalau aku bilang \"siang\", kamu berdiri. Kalau aku bilang \"malam\", kamu jongkok. Siap? Siang, malam, malam, siang, malam."),
                    lakukan(3, "Aku sebut empat kata, kamu ulangi semuanya: payung, jeruk, kereta, bulan."),
                    lakukan(4, "Lakukan kebalikannya: kalau aku bilang \"atas\", tunjuk bawah. Kalau aku bilang \"bawah\", tunjuk atas. Atas, atas, bawah, atas, bawah."),
                    lakukan(4, "Ulangi angka ini dari belakang: 3, 8. Kalau berhasil, coba: 6, 1, 4."),
                ],
            },
        ],
    },
    {
        "slug": "dengar-cerita",
        "name": "Dengar Cerita",
        "theme": "violet",
        "mode": "mendengar",
        "description": "Mulai umur 7 tahun. Cerita pendek dengan urutan, sebab-akibat, dan jawaban yang harus disimpulkan sendiri.",
        "sections": [
            {
                "slug": "apa-dulu-apa-kemudian",
                "name": "Apa Dulu, Apa Kemudian",
                "description": "Mengingat urutan kejadian.",
                "icon": "🔢",
                "cards": [
                    dengar(3, "Lala membuka jendela, menyiram pot, lalu memberi makan ikan.", [("Apa yang dilakukan Lala pertama kali?", "Membuka jendela"), ("Apa yang dilakukan setelah menyiram pot?", "Memberi makan ikan")]),
                    dengar(3, "Bus berhenti di sekolah, kemudian di pasar, dan terakhir di stasiun.", [("Di mana bus berhenti kedua?", "Di pasar"), ("Di mana pemberhentian terakhir?", "Di stasiun")]),
                    dengar(3, "Ibu mencampur tepung dan telur, menuang adonan ke loyang, lalu memanggangnya. Setelah dingin, kuenya dihias.", [("Apa yang dicampur Ibu?", "Tepung dan telur"), ("Kapan kuenya dihias?", "Setelah dingin"), ("Mana yang lebih dulu: memanggang atau menghias?", "Memanggang")]),
                    dengar(3, "Dalam lomba lari, Seno tiba pertama, Mira kedua, dan Yoga ketiga.", [("Siapa juara dua?", "Mira"), ("Siapa yang tiba setelah Mira?", "Yoga")]),
                    dengar(4, "Sebelum menonton film, Arif mengerjakan PR. Sesudah menonton, ia menyikat gigi.", [("Apa yang Arif lakukan paling dulu?", "Mengerjakan PR"), ("Apa yang Arif lakukan paling akhir?", "Menyikat gigi")], "Kalimatnya dimulai dari film, padahal PR lebih dulu."),
                    dengar(4, "Rumah Ani di sebelah kiri masjid. Di sebelah kanan masjid ada toko buah, dan di depan toko buah ada pohon mangga.", [("Apa yang ada di sebelah kiri masjid?", "Rumah Ani"), ("Pohon mangga ada di depan apa?", "Toko buah")]),
                    dengar(4, "Hari Senin Beni meminjam dua buku. Hari Kamis ia mengembalikan satu buku dan meminjam satu buku baru.", [("Hari apa Beni mengembalikan buku?", "Hari Kamis"), ("Setelah hari Kamis, berapa buku yang ada pada Beni?", "Dua buku")], "Dua dikurangi satu, lalu ditambah satu, hasilnya tetap dua."),
                    dengar(4, "Kakek bangun pukul lima. Satu jam kemudian ia berjalan pagi, lalu pulang pukul tujuh untuk sarapan.", [("Pukul berapa Kakek mulai berjalan pagi?", "Pukul enam"), ("Untuk apa Kakek pulang?", "Sarapan")]),
                    dengar(4, "Untuk membuat layang-layang, Tio menyiapkan bambu, merakit rangkanya, menempel kertas, dan terakhir memasang benang.", [("Apa yang disiapkan Tio lebih dulu?", "Bambu"), ("Apa langkah sebelum memasang benang?", "Menempel kertas")]),
                    dengar(4, "Fia memasukkan bola merah ke kotak, lalu bola biru, lalu bola hijau. Setelah itu ia mengeluarkan bola biru.", [("Bola apa yang masuk pertama?", "Bola merah"), ("Bola apa saja yang masih di dalam kotak?", "Bola merah dan bola hijau")]),
                ],
            },
            {
                "slug": "kenapa-begitu",
                "name": "Kenapa Begitu?",
                "description": "Mencari sebab dan akibat dari cerita.",
                "icon": "❓",
                "cards": [
                    dengar(3, "Es krim Ditto meleleh karena ia terlalu lama mengobrol.", [("Apa yang terjadi pada es krim Ditto?", "Meleleh"), ("Kenapa bisa begitu?", "Ditto terlalu lama mengobrol")]),
                    dengar(3, "Lampu rumah padam, jadi Ayah menyalakan senter.", [("Kenapa Ayah menyalakan senter?", "Lampu rumah padam"), ("Apa yang dinyalakan Ayah?", "Senter")]),
                    dengar(3, "Karena lantai baru dipel, Ibu meminta Raya memakai jalan samping.", [("Lewat mana Raya harus berjalan?", "Jalan samping"), ("Kenapa?", "Lantai baru dipel, masih basah")]),
                    dengar(4, "Hana tidur terlalu larut, sehingga ia terlambat bangun dan ketinggalan mobil jemputan.", [("Kenapa Hana terlambat bangun?", "Ia tidur terlalu larut"), ("Apa akibat terlambat bangun?", "Ketinggalan mobil jemputan")]),
                    dengar(4, "Anak ayam itu mencicit terus. Ternyata ia terpisah dari induknya di balik pagar. Setelah pagar dibuka, ia berlari dan berhenti mencicit.", [("Kenapa anak ayam mencicit?", "Ia terpisah dari induknya"), ("Apa yang membuatnya berhenti mencicit?", "Pagar dibuka dan ia bertemu induknya")]),
                    dengar(4, "Bola Vino masuk ke halaman tetangga. Pagarnya terkunci, jadi Vino mengetuk pintu dan minta izin.", [("Kenapa Vino tidak langsung mengambil bolanya?", "Pagarnya terkunci"), ("Apa yang Vino lakukan?", "Mengetuk pintu dan minta izin")]),
                    dengar(4, "Tanaman tomat Bu Rini layu karena tiga hari tidak disiram. Setelah disiram pagi dan sore, daunnya tegak lagi.", [("Kenapa tanamannya layu?", "Tiga hari tidak disiram"), ("Apa yang membuatnya segar lagi?", "Disiram pagi dan sore")]),
                    dengar(4, "Zaki membawa payung walaupun pagi itu cerah. Siangnya hujan turun, dan hanya Zaki yang pulang tanpa basah.", [("Bagaimana cuaca pagi itu?", "Cerah"), ("Kenapa Zaki tidak basah?", "Ia membawa payung")]),
                    dengar(5, "Tas Putri terasa sangat berat. Waktu dibuka, ada batu-batu kecil yang ia kumpulkan kemarin di pantai. Putri menaruhnya di pot, dan tasnya ringan lagi.", [("Kenapa tas Putri berat?", "Ada batu-batu dari pantai di dalamnya"), ("Ke mana batunya dipindahkan?", "Ke pot"), ("Kapan Putri mengumpulkan batu itu?", "Kemarin")]),
                    dengar(5, "Kelas Bagas berisik, jadi Bu Guru tidak berteriak. Ia malah berbicara sangat pelan. Satu per satu murid diam supaya bisa mendengar.", [("Apa yang dilakukan Bu Guru?", "Berbicara sangat pelan"), ("Kenapa murid-murid menjadi diam?", "Supaya bisa mendengar Bu Guru")]),
                ],
            },
            {
                "slug": "simpulkan-sendiri",
                "name": "Simpulkan Sendiri",
                "description": "Jawabannya tidak disebut langsung. Cari petunjuknya di cerita.",
                "icon": "💡",
                "cards": [
                    dengar(4, "Rambut Doni basah, handuknya di bahu, dan matanya sedikit merah. Ia memegang kacamata renang.", [("Doni baru saja melakukan apa?", "Berenang"), ("Apa petunjuknya?", "Rambut basah, handuk, dan kacamata renang")]),
                    dengar(4, "Ibu mematikan lampu, menarik selimut, dan berbisik, \"Sampai besok.\"", [("Waktu itu pagi atau malam?", "Malam"), ("Apa petunjuknya?", "Lampu dimatikan, selimut ditarik, dan Ibu bilang sampai besok")]),
                    dengar(4, "Semua orang memakai jaket tebal. Napas mereka terlihat seperti asap, dan teh panas cepat sekali dingin.", [("Bagaimana udara di sana?", "Sangat dingin"), ("Sebutkan satu petunjuknya.", "Jaket tebal, napas seperti asap, atau teh cepat dingin")]),
                    dengar(4, "Lilin ditiup, semua bertepuk tangan, lalu Sasa membuka bungkusan berpita.", [("Acara apa yang sedang berlangsung?", "Ulang tahun"), ("Siapa yang kemungkinan berulang tahun?", "Sasa")]),
                    dengar(5, "Riko menemukan dompet di jalan. Di dalamnya ada kartu nama. Ia pulang, meminta Ayah menelepon nomor di kartu itu, dan sorenya seorang bapak datang sambil tersenyum lega.", [("Siapa bapak yang datang itu?", "Pemilik dompet"), ("Sifat apa yang ditunjukkan Riko?", "Jujur")], "Pemilik dompet tidak disebut langsung, tetapi petunjuknya telepon dan senyum lega."),
                    dengar(5, "Mia menyembunyikan gambarnya waktu Kakak masuk. Besoknya, di meja Kakak ada gambar itu dengan tulisan \"Selamat ya, Kak!\"", [("Kenapa kemarin Mia menyembunyikan gambarnya?", "Karena itu kejutan untuk Kakak"), ("Bagaimana kira-kira perasaan Kakak?", "Senang atau terharu")]),
                    dengar(5, "Toni bilang ia tidak makan kue di dapur. Tapi ada remah cokelat di pipinya, dan ia tidak mau menatap Ibu.", [("Menurutmu siapa yang makan kue?", "Toni"), ("Apa saja petunjuknya?", "Remah cokelat di pipi dan ia tidak mau menatap Ibu"), ("Apa yang sebaiknya Toni lakukan?", "Mengaku dan minta maaf")]),
                    dengar(5, "Kapal bergoyang makin kencang. Pak Nelayan melihat awan hitam, lalu memutar kapalnya kembali ke darat walaupun jaringnya masih kosong.", [("Kenapa Pak Nelayan pulang?", "Badai akan datang"), ("Apakah ia sudah mendapat ikan?", "Belum, jaringnya masih kosong"), ("Apa yang lebih penting baginya?", "Keselamatan")]),
                    dengar(5, "Di kelas baru, Ayu duduk sendirian dan menunduk. Lalu Nisa memindahkan kursinya ke samping Ayu dan menawarkan pensil warna. Ayu mengangkat wajahnya.", [("Bagaimana perasaan Ayu di awal cerita?", "Malu, sedih, atau kesepian"), ("Apa yang dilakukan Nisa?", "Duduk di samping Ayu dan menawarkan pensil warna"), ("Apa yang berubah setelah itu?", "Ayu mulai merasa ditemani")]),
                    dengar(5, "Kura-kura dan kelinci sepakat bertemu di pohon besar pukul empat. Kura-kura berangkat pukul dua, kelinci berangkat pukul empat kurang lima. Keduanya tiba tepat waktu.", [("Siapa yang berangkat lebih dulu?", "Kura-kura"), ("Kenapa kura-kura berangkat jauh lebih awal?", "Ia tahu jalannya lambat")]),
                ],
            },
        ],
    },
    {
        "slug": "logika-pertama",
        "name": "Logika Pertama",
        "theme": "amber",
        "mode": "kuis",
        "description": "Mulai umur 6 tahun. Mengenali pola, mencari yang berbeda, dan menyusun urutan. Minta anak menjelaskan alasannya.",
        "sections": [
            {
                "slug": "lanjutkan-polanya",
                "name": "Lanjutkan Polanya",
                "description": "Cari aturannya, lalu tebak yang berikutnya.",
                "icon": "🔁",
                "cards": [
                    pilih(1, "🔴 🔵 🔴 🔵 🔴 … Apa berikutnya?", "🔵", ["🔴", "🟢", "🟡"], "Merah dan biru bergantian. Setelah merah selalu biru."),
                    pilih(1, "🐱 🐶 🐶 🐱 🐶 🐶 … Apa berikutnya?", "🐱", ["🐶", "🐰", "🐟"], "Polanya satu kucing, dua anjing, lalu berulang lagi dari kucing."),
                    pilih(1, "1, 2, 3, 4, … Angka berapa berikutnya?", "5", ["3", "6", "8"], "Tiap angka bertambah satu."),
                    pilih(2, "2, 4, 6, 8, … Angka berapa berikutnya?", "10", ["9", "11", "12"], "Tiap angka bertambah dua."),
                    pilih(2, "⭐ ⭐⭐ ⭐⭐⭐ … Berapa bintang berikutnya?", "4 bintang", ["2 bintang", "3 bintang", "6 bintang"], "Bintangnya bertambah satu setiap kali."),
                    pilih(2, "10, 9, 8, 7, … Angka berapa berikutnya?", "6", ["5", "8", "11"], "Tiap angka berkurang satu, seperti hitung mundur."),
                    pilih(2, "🍎 🍌 🍇 🍎 🍌 … Apa berikutnya?", "🍇", ["🍎", "🍌", "🍊"], "Polanya apel, pisang, anggur, lalu berulang."),
                    pilih(3, "5, 10, 15, 20, … Angka berapa berikutnya?", "25", ["21", "30", "24"], "Tiap angka bertambah lima."),
                    pilih(3, "Senin, Rabu, Jumat, … Hari apa berikutnya?", "Minggu", ["Sabtu", "Selasa", "Kamis"], "Setiap kali melompati satu hari: setelah Jumat, lompati Sabtu, jadi Minggu."),
                    pilih(3, "1, 2, 4, 8, … Angka berapa berikutnya?", "16", ["10", "12", "9"], "Tiap angka dua kali lipat dari angka sebelumnya."),
                ],
            },
            {
                "slug": "mana-yang-beda",
                "name": "Mana yang Beda?",
                "description": "Tiga berteman, satu tidak. Cari alasannya.",
                "icon": "🔍",
                "cards": [
                    pilih(1, "Mana yang tidak sekelompok?", "Sepatu", ["Apel", "Pisang", "Jeruk"], "Yang lain buah. Sepatu dipakai di kaki."),
                    pilih(1, "Mana yang tidak sekelompok?", "Meja", ["Kucing", "Sapi", "Kambing"], "Yang lain hewan. Meja adalah benda."),
                    pilih(1, "Mana yang tidak bisa terbang?", "Kelinci", ["Merpati", "Kupu-kupu", "Lebah"], "Kelinci tidak punya sayap."),
                    pilih(2, "Mana yang tidak sekelompok?", "Sendok", ["Mobil", "Kereta", "Sepeda"], "Yang lain kendaraan. Sendok adalah alat makan."),
                    pilih(2, "Mana yang tidak sekelompok?", "Hiu", ["Ayam", "Bebek", "Elang"], "Yang lain burung, atau unggas. Hiu adalah ikan."),
                    pilih(2, "Mana yang tidak dipakai saat hujan?", "Kipas tangan", ["Payung", "Jas hujan", "Sepatu bot"], "Kipas dipakai waktu gerah, bukan supaya tidak basah."),
                    pilih(3, "Mana yang tidak sekelompok?", "9", ["2", "4", "8"], "2, 4, dan 8 bilangan genap. 9 bilangan ganjil."),
                    pilih(3, "Mana yang tidak sekelompok?", "Kubus", ["Lingkaran", "Segitiga", "Persegi"], "Yang lain bangun datar. Kubus punya isi, jadi bangun ruang."),
                    pilih(3, "Mana yang tidak sekelompok?", "Mendengar", ["Mata", "Hidung", "Lidah"], "Yang lain bagian tubuh. Mendengar adalah kegiatan."),
                    pilih(3, "Mana yang tidak sekelompok?", "Bulan Januari", ["Hari Senin", "Hari Kamis", "Hari Minggu"], "Yang lain nama hari. Januari adalah nama bulan."),
                ],
            },
            {
                "slug": "susun-urutannya",
                "name": "Susun Urutannya",
                "description": "Mana yang harus terjadi lebih dulu?",
                "icon": "🧱",
                "cards": [
                    urut(1, "Urutkan pertumbuhan kupu-kupu.", ["Telur", "Ulat", "Kepompong", "Kupu-kupu"]),
                    urut(1, "Urutkan cara mencuci tangan.", ["Basahi tangan", "Pakai sabun", "Gosok-gosok", "Bilas", "Keringkan"]),
                    urut(1, "Urutkan dari yang paling kecil.", ["Semut", "Tikus", "Kambing", "Gajah"]),
                    urut(2, "Urutkan cara menanam biji.", ["Buat lubang di tanah", "Masukkan biji", "Tutup dengan tanah", "Siram air", "Tunas muncul"]),
                    urut(2, "Urutkan dari yang paling lambat.", ["Siput", "Orang berjalan kaki", "Mobil", "Pesawat terbang"]),
                    urut(2, "Urutkan waktu dalam sehari, mulai dari bangun tidur.", ["Pagi", "Siang", "Sore", "Malam"]),
                    urut(2, "Urutkan dari yang paling muda.", ["Bayi", "Anak SD", "Remaja", "Kakek"]),
                    urut(3, "Urutkan dari waktu yang paling singkat.", ["Satu detik", "Satu menit", "Satu jam", "Satu hari", "Satu minggu"]),
                    urut(3, "Urutkan cara mengirim surat.", ["Tulis surat", "Masukkan ke amplop", "Tulis alamat dan tempel prangko", "Serahkan ke kantor pos", "Surat diterima"]),
                    urut(3, "Dari cerita ini, urutkan siapa yang paling tinggi: Rafi lebih tinggi dari Bima. Bima lebih tinggi dari Caca.", ["Rafi", "Bima", "Caca"], "Rafi di atas Bima, dan Bima di atas Caca, jadi Rafi pasti paling tinggi."),
                ],
            },
        ],
    },
    {
        "slug": "detektif-cilik",
        "name": "Detektif Cilik",
        "theme": "emerald",
        "mode": "kuis",
        "description": "Mulai umur 8 tahun. Kumpulkan petunjuk, coret yang tidak mungkin, dan jangan tertipu soal yang kelihatannya gampang.",
        "sections": [
            {
                "slug": "tebak-dari-petunjuk",
                "name": "Tebak dari Petunjuk",
                "description": "Buka petunjuk satu per satu. Makin cepat menebak, makin hebat.",
                "icon": "🕵️",
                "cards": [
                    tebak(2, "Benda apa aku?", ["Aku punya jarum, tetapi tidak menjahit.", "Aku punya angka, tetapi tidak berhitung.", "Kamu melihatku untuk tahu waktu."], "Jam dinding"),
                    tebak(2, "Hewan apa aku?", ["Aku membawa rumahku ke mana-mana.", "Jalanku lambat.", "Kaki dan kepalaku bisa masuk ke dalam cangkang."], "Kura-kura"),
                    tebak(2, "Benda apa aku?", ["Aku punya gigi, tetapi tidak menggigit.", "Aku dipegang waktu bersiap-siap pergi.", "Aku merapikan rambutmu."], "Sisir"),
                    tebak(3, "Benda apa aku?", ["Makin dipakai, aku makin pendek.", "Aku bisa menulis dan menggambar.", "Kesalahanku bisa dihapus."], "Pensil"),
                    tebak(3, "Apa aku?", ["Aku selalu mengikutimu saat ada cahaya.", "Aku tidak punya warna-warni.", "Aku bisa lebih panjang darimu di sore hari."], "Bayangan"),
                    tebak(3, "Benda apa aku?", ["Aku punya banyak lembar, tetapi bukan pohon.", "Aku bercerita tanpa bersuara.", "Kamu bisa meminjamku di perpustakaan."], "Buku"),
                    tebak(3, "Apa aku?", ["Aku bisa mengisi satu ruangan, tetapi tidak makan tempat.", "Aku datang waktu lampu dinyalakan.", "Lawanku adalah gelap."], "Cahaya"),
                    tebak(4, "Apa aku?", ["Aku punya kota, tetapi tidak ada rumahnya.", "Aku punya laut, tetapi tidak ada airnya.", "Aku menolongmu supaya tidak tersesat."], "Peta"),
                    tebak(4, "Apa aku?", ["Kamu bisa mendengarku, tetapi tidak bisa melihatku.", "Aku menirukan ucapanmu.", "Aku sering ada di gua dan lembah."], "Gema"),
                    tebak(4, "Benda apa aku?", ["Makin banyak yang kukeringkan, aku makin basah.", "Aku biasanya digantung.", "Kamu mencariku setelah mandi."], "Handuk"),
                ],
            },
            {
                "slug": "kalau-maka",
                "name": "Kalau Begini, Berarti…",
                "description": "Menarik kesimpulan yang pasti benar, bukan yang kira-kira.",
                "icon": "🧠",
                "cards": [
                    pilih(3, "Semua ikan di akuarium itu berwarna oranye. Momo adalah ikan di akuarium itu. Apa warna Momo?", "Oranye", ["Biru", "Hitam", "Tidak bisa diketahui"], "Kalau semua ikannya oranye, Momo pasti ikut oranye."),
                    pilih(3, "Permen disimpan di salah satu dari tiga kotak: merah, biru, atau hijau. Permennya tidak ada di kotak merah dan tidak ada di kotak hijau. Di mana permennya?", "Kotak biru", ["Kotak merah", "Kotak hijau", "Tidak ada di mana-mana"], "Coret merah dan hijau. Yang tersisa hanya biru."),
                    pilih(3, "Dewi lebih tua dari Eko. Eko lebih tua dari Fani. Siapa yang paling muda?", "Fani", ["Dewi", "Eko", "Semuanya seumur"], "Urutannya dari yang tertua: Dewi, Eko, Fani."),
                    pilih(4, "Kalau hujan, lapangan basah. Sekarang lapangan basah. Apakah pasti baru saja hujan?", "Belum tentu", ["Pasti hujan", "Pasti tidak hujan", "Lapangan tidak bisa basah"], "Bisa saja lapangannya baru disiram. Basah punya lebih dari satu sebab."),
                    pilih(4, "Ada kucing, ikan, dan burung milik Ina, Joko, dan Kiki, masing-masing satu. Ina punya kucing. Peliharaan Joko tidak bisa terbang. Apa peliharaan Kiki?", "Burung", ["Ikan", "Kucing", "Tidak bisa diketahui"], "Kucing milik Ina. Joko bukan burung, jadi Joko punya ikan. Sisanya burung, milik Kiki."),
                    pilih(4, "Hari ini Selasa. Dua hari lagi ada lomba. Hari apa lombanya?", "Kamis", ["Rabu", "Jumat", "Senin"], "Satu hari setelah Selasa adalah Rabu, dua hari setelahnya Kamis."),
                    benar_salah(3, "Semua kucing adalah hewan, jadi semua hewan adalah kucing.", False, "Kucing memang hewan, tetapi ada banyak hewan lain, seperti sapi dan ikan."),
                    benar_salah(3, "Kalau Lia lebih tinggi dari Oki, berarti Oki lebih pendek dari Lia.", True, "Kedua kalimat itu mengatakan hal yang sama dari arah yang berbeda."),
                    benar_salah(4, "Beberapa anak di kelas memakai kacamata. Berarti semua anak di kelas memakai kacamata.", False, "\"Beberapa\" artinya sebagian, belum tentu semuanya."),
                    pilih(4, "Lima anak berbaris ke belakang. Ada 2 anak di depan Rani. Berapa anak di belakang Rani?", "2", ["1", "3", "4"], "2 anak di depan ditambah Rani sendiri jadi 3. Dari 5 anak, sisanya 2 di belakang."),
                ],
            },
            {
                "slug": "awas-terkecoh",
                "name": "Awas Terkecoh",
                "description": "Baca atau dengar sampai habis sebelum menjawab.",
                "icon": "🪤",
                "cards": [
                    pilih(3, "Ada 5 burung di pohon. 2 terbang pergi, lalu 1 datang lagi. Berapa burung di pohon sekarang?", "4", ["3", "2", "8"], "5 dikurangi 2 jadi 3, lalu ditambah 1 jadi 4."),
                    pilih(3, "Mana yang lebih berat: 1 kilogram kapas atau 1 kilogram batu?", "Sama berat", ["Kapas", "Batu", "Tergantung warnanya"], "Keduanya sama-sama 1 kilogram. Yang berbeda hanya besarnya tumpukan."),
                    pilih(4, "Ibunya Sari punya tiga anak. Dua di antaranya bernama Januari dan Februari. Siapa nama anak yang satu lagi?", "Sari", ["Maret", "April", "Desember"], "Pertanyaannya menyebut ibunya Sari, jadi anak yang satu lagi pasti Sari. Jawabannya ada di awal kalimat."),
                    pilih(4, "Kamu ikut lomba lari dan menyalip orang di urutan kedua. Sekarang kamu di urutan berapa?", "2", ["1", "3", "4"], "Kamu mengambil tempatnya, yaitu urutan kedua. Yang pertama masih di depanmu."),
                    pilih(4, "Ada 3 apel di meja. Kamu mengambil 2. Berapa apel yang kamu punya?", "2", ["1", "3", "5"], "Yang ditanya apel yang kamu punya, bukan yang tersisa di meja."),
                    pilih(4, "Satu bebek punya 2 kaki. Ada 3 bebek dan 1 kucing. Berapa jumlah semua kakinya?", "10", ["8", "6", "12"], "3 bebek punya 6 kaki, 1 kucing punya 4 kaki. Jumlahnya 10."),
                    pilih(4, "Bulan apa yang punya 28 hari?", "Semua bulan", ["Hanya Februari", "Hanya Januari", "Tidak ada"], "Semua bulan punya paling sedikit 28 hari. Februari yang kadang berhenti di situ."),
                    benar_salah(3, "Ada 5 lilin menyala, lalu 2 ditiup sampai padam. Lilin yang masih menyala tinggal 3.", True, "5 dikurangi 2 yang padam, sisanya 3 yang masih menyala."),
                    benar_salah(4, "Setengah dari 8 lebih besar daripada 5.", False, "Setengah dari 8 adalah 4, dan 4 lebih kecil dari 5."),
                    pilih(5, "Seekor siput memanjat tiang 5 meter. Siang naik 2 meter, malam turun 1 meter. Hari keberapa siput sampai di puncak?", "Hari ke-4", ["Hari ke-3", "Hari ke-5", "Hari ke-6"], "Setelah 3 hari 3 malam siput ada di 3 meter. Siang hari ke-4 ia naik 2 meter dan sampai di 5 meter, sebelum sempat turun."),
                ],
            },
        ],
    },
]
