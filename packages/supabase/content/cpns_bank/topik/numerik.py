# Topik TIU "Deret & Soal Cerita" (vol 2, sec 2), format SKD baru.
# Menggantikan soal lama "numerik" di tiu.py. Semua soal orisinal.
# Format lain (kecukupan data, tabel, perkiraan terdekat) ada di topik
# "perbandingan-hitung-cepat", jadi tidak dipakai di sini.

P_ARIT = "Suku ke-n deret aritmetika: Un = a + (n − 1) × beda; hati-hati, langkahnya n − 1, bukan n."
P_SELANG = "Deret bergantian: kalau selisih naik-turun, pisahkan suku ganjil dan suku genap menjadi dua deret."
P_KALI = "Deret kali: kalau selisih membesar cepat, cek rasio antarsuku (×2, ×3) atau pola kali lalu tambah/kurang."
P_TINGKAT = "Deret bertingkat: kalau selisih pertama tidak tetap, cari selisih dari selisihnya (tingkat dua)."
P_GRID = "Pola grid angka: rumuskan aturan dari baris pertama, uji ke baris kedua, baru hitung baris yang ditanya."
P_SENILAI = "Perbandingan senilai: makin banyak waktu, makin banyak hasil; cari dulu hasil per satuan."
P_BERBALIK = "Perbandingan berbalik nilai: hasil kali dua besaran tetap (orang × hari, kecepatan × waktu)."
P_ORANG_HARI = "Soal cerita pekerjaan: ubah ke satuan orang-hari, kurangi yang sudah dikerjakan, bagi sisanya."
P_KECEPATAN = "Kecepatan: waktu = jarak ÷ kecepatan; ubah pecahan jam ke menit (0,25 jam = 15 menit)."
P_PAPASAN = "Papasan: hitung jarak yang sudah ditempuh yang berangkat duluan, lalu sisa jarak ÷ jumlah kecepatan."
P_KENDARAAN = "Kendaraan minimum: bagi jumlah orang dengan kapasitas, lalu bulatkan ke atas, bukan ke bawah."
P_RATA = "Rata-rata gabungan: kalikan rata-rata dengan banyak anggota tiap kelompok, jumlahkan, bagi total anggota."

TOPIC = {
    "section": "c5000000-0000-0000-0002-000000000002", "vol": 2, "sec": 2,
    "rename": {
        "name": "Deret & Soal Cerita",
        "description": "Deret angka (suku ke-n, bergantian, bertingkat, kali), tabel angka 3 × 3, serta soal cerita perbandingan, orang-hari, kecepatan, kendaraan minimum, dan rata-rata gabungan.",
    },
    "_expect_replaces": {
        "c5000000-0002-0002-0000-000000000001": (1, 1),
        "c5000000-0002-0002-0000-000000000003": (1, 3),
        "c5000000-0002-0002-0000-000000000002": (2, 2),
        "c5000000-0002-0002-0000-000000000004": (2, 4),
        "c5000000-0002-0002-0000-000000000005": (3, 5),
        "c5000000-0002-0002-0000-000000000006": (3, 6),
    },
    "items": [
        # ---------------- Level 1 ----------------
        {"level": 1, "pattern": P_SELANG,
         "q": "8, 5, 10, 7, 12, 9, … Bilangan berikutnya adalah…",
         "options": ["11", "12", "13", "14", "16"], "key": 3,
         "explanation": "Selisihnya bergantian −3 lalu +5. Setelah 9 giliran +5, jadi 14. Cara lain: suku ganjil 8, 10, 12 naik 2, sehingga suku berikutnya 14."},
        {"level": 1, "pattern": P_KALI,
         "q": "3, 7, 15, 31, 63, … Bilangan berikutnya adalah…",
         "options": ["95", "126", "127", "129", "131"], "key": 2,
         "explanation": "Polanya ×2 lalu +1: 3 × 2 + 1 = 7, 7 × 2 + 1 = 15, dan seterusnya. Berikutnya 63 × 2 + 1 = 127. Jawaban 95 memakai selisih 32 lagi, sedangkan 126 lupa menambah 1."},
        {"level": 1, "pattern": P_GRID,
         "table": {
             "caption": "Setiap baris mengikuti aturan yang sama",
             "headers": ["Kolom 1", "Kolom 2", "Kolom 3"],
             "rows": [["2", "3", "8"], ["4", "5", "14"], ["6", "1", "?"]],
         },
         "q": "Bilangan yang tepat untuk menggantikan tanda tanya adalah…",
         "options": ["7", "8", "9", "10", "12"], "key": 1,
         "explanation": "Aturannya kolom 3 = kolom 1 + 2 × kolom 2: 2 + 6 = 8 dan 4 + 10 = 14. Baris ketiga 6 + 2 = 8. Jawaban 7 muncul kalau kolom 2 tidak dikali dua."},
        {"level": 1, "pattern": P_SELANG,
         "q": "1, 20, 3, 17, 5, 14, 7, … Dua bilangan berikutnya adalah…",
         "options": ["9 dan 11", "10 dan 9", "11 dan 8", "11 dan 9", "12 dan 9"], "key": 3,
         "explanation": "Suku ganjil 1, 3, 5, 7 naik 2, sedangkan suku genap 20, 17, 14 turun 3. Suku ke-8 adalah 14 − 3 = 11 dan suku ke-9 adalah 7 + 2 = 9."},
        {"level": 1, "pattern": P_BERBALIK,
         "passage": "Persediaan beras di sebuah posko pengungsian dihitung cukup untuk 40 orang selama 15 hari. Ternyata pengungsi yang datang ke posko itu berjumlah 50 orang.",
         "q": "Persediaan beras tersebut cukup untuk…",
         "options": ["10 hari", "12 hari", "14 hari", "18 hari", "20 hari"], "key": 1,
         "explanation": "Persediaan tetap 40 × 15 = 600 jatah orang-hari. Untuk 50 orang: 600 ÷ 50 = 12 hari. Makin banyak orang, makin sedikit hari, jadi ini berbalik nilai."},
        {"level": 1, "pattern": P_KECEPATAN,
         "q": "Pak Darto berangkat ke kantor pukul 07.10 dengan sepeda motor. Jarak rumah ke kantor 36 km dan kecepatan rata-ratanya 48 km/jam. Pak Darto tiba di kantor pukul…",
         "options": ["07.45", "07.50", "07.55", "08.00", "08.10"], "key": 2,
         "explanation": "Waktu tempuh 36 ÷ 48 = 0,75 jam = 45 menit. Pukul 07.10 + 45 menit = 07.55."},
        {"level": 1, "pattern": P_KENDARAAN,
         "q": "Sebanyak 163 peserta dan 9 pendamping akan diantar dengan minibus berkapasitas 14 orang, sudah termasuk sopir. Banyak minibus paling sedikit yang dibutuhkan adalah…",
         "options": ["12", "13", "14", "15", "16"], "key": 2,
         "explanation": "Yang diantar 163 + 9 = 172 orang, dan tiap minibus hanya menyisakan 13 kursi karena satu dipakai sopir. 172 ÷ 13 = 13,2, dibulatkan ke atas menjadi 14. Jawaban 13 muncul kalau kursi sopir ikut dihitung untuk penumpang."},
        {"level": 1, "pattern": P_RATA,
         "q": "Rata-rata usia 6 pegawai Bidang Umum 30 tahun, sedangkan rata-rata usia 4 pegawai Bidang Keuangan 35 tahun. Rata-rata usia kesepuluh pegawai itu adalah…",
         "options": ["31", "31,5", "32", "32,5", "33"], "key": 2,
         "explanation": "Jumlah usia 6 × 30 + 4 × 35 = 180 + 140 = 320. Rata-ratanya 320 ÷ 10 = 32 tahun. Jawaban 32,5 adalah jebakan karena merata-ratakan 30 dan 35 tanpa memperhatikan banyak pegawai."},

        # ---------------- Level 2 ----------------
        {"level": 2, "pattern": P_TINGKAT,
         "q": "4, 7, 12, 19, 28, … Bilangan berikutnya adalah…",
         "options": ["39", "37", "38", "41", "36"], "key": 0,
         "explanation": "Selisihnya 3, 5, 7, 9, yaitu bilangan ganjil yang naik 2. Selisih berikutnya 11, jadi 28 + 11 = 39. Jawaban 37 keliru karena memakai selisih 9 lagi."},
        {"level": 2, "pattern": P_SELANG + " Suku ke-n: tentukan dulu n masuk deret ganjil atau genap.",
         "q": "Barisan 2, 9, 4, 12, 6, 15, … Suku ke-12 barisan tersebut adalah…",
         "options": ["12", "24", "27", "30", "36"], "key": 1,
         "explanation": "Suku ke-12 berada di posisi genap. Suku genap 9, 12, 15, … adalah deret aritmetika dengan beda 3, dan suku ke-12 adalah suku genap ke-6: 9 + (6 − 1) × 3 = 24. Jawaban 12 adalah suku ganjil ke-6, bukan suku ke-12."},
        {"level": 2, "pattern": P_GRID,
         "table": {
             "caption": "Setiap baris mengikuti aturan yang sama",
             "headers": ["Kolom 1", "Kolom 2", "Kolom 3"],
             "rows": [["12", "4", "5"], ["20", "5", "6"], ["18", "3", "?"]],
         },
         "q": "Bilangan yang tepat untuk menggantikan tanda tanya adalah…",
         "options": ["6", "7", "8", "9", "15"], "key": 2,
         "explanation": "Aturannya kolom 3 = kolom 1 ÷ kolom 2 + 2: 12 ÷ 4 + 2 = 5 dan 20 ÷ 5 + 2 = 6. Baris ketiga 18 ÷ 3 + 2 = 8. Jawaban 15 keliru karena memakai 18 − 3."},
        {"level": 2, "pattern": P_GRID,
         "table": {
             "caption": "Setiap baris mengikuti aturan yang sama",
             "headers": ["Kolom 1", "Kolom 2", "Kolom 3"],
             "rows": [["3", "5", "12"], ["4", "7", "24"], ["6", "9", "?"]],
         },
         "q": "Bilangan yang tepat untuk menggantikan tanda tanya adalah…",
         "options": ["36", "42", "45", "48", "54"], "key": 3,
         "explanation": "Aturannya kolom 3 = kolom 1 × kolom 2 − kolom 1: 3 × 5 − 3 = 12 dan 4 × 7 − 4 = 24. Baris ketiga 6 × 9 − 6 = 48."},
        {"level": 2, "pattern": P_PAPASAN,
         "passage": "Kota P dan kota Q berjarak 270 km. Sebuah bus berangkat dari P menuju Q pukul 07.00 dengan kecepatan rata-rata 60 km/jam. Sebuah mobil berangkat dari Q menuju P pukul 07.30 dengan kecepatan rata-rata 90 km/jam melalui jalan yang sama.",
         "q": "Bus dan mobil itu berpapasan pukul…",
         "options": ["08.42", "08.48", "08.54", "09.00", "09.06"], "key": 4,
         "explanation": "Sampai pukul 07.30 bus sudah menempuh 30 km, sisa jarak 240 km. Keduanya saling mendekat 60 + 90 = 150 km/jam, jadi butuh 240 ÷ 150 = 1,6 jam = 1 jam 36 menit. Berpapasan pukul 07.30 + 1 jam 36 menit = 09.06; jawaban 08.48 keliru karena menganggap keduanya berangkat bersamaan."},
        {"level": 2, "pattern": P_KENDARAAN,
         "passage": "Panitia akan mengangkut 130 peserta. Bus berkapasitas 40 orang hanya tersedia 2 unit, sedangkan minibus berkapasitas 15 orang tersedia sebanyak yang dibutuhkan.",
         "q": "Jumlah kendaraan paling sedikit agar semua peserta terangkut adalah…",
         "options": ["4", "5", "6", "7", "9"], "key": 2,
         "explanation": "Pakai bus sebanyak mungkin karena kapasitasnya terbesar: 2 bus memuat 80 orang, sisa 50 orang. 50 ÷ 15 = 3,3, dibulatkan ke atas menjadi 4 minibus. Total 2 + 4 = 6 kendaraan."},
        {"level": 2, "pattern": P_BERBALIK,
         "q": "Dengan kecepatan rata-rata 60 km/jam, perjalanan dinas ke ibu kota kabupaten memakan waktu 3 jam 20 menit. Agar perjalanan itu selesai dalam 2 jam 30 menit, kecepatan rata-rata harus…",
         "options": ["80 km/jam", "84 km/jam", "88 km/jam", "90 km/jam", "96 km/jam"], "key": 0,
         "explanation": "Jaraknya 60 × 3⅓ = 200 km. Kecepatan baru 200 ÷ 2,5 = 80 km/jam. Cara cepat: kecepatan × waktu tetap, 60 × 200 menit = v × 150 menit, jadi v = 80."},
        {"level": 2, "pattern": P_RATA,
         "q": "Rata-rata nilai 30 peserta seleksi adalah 72. Rata-rata nilai peserta laki-laki 70, sedangkan rata-rata nilai peserta perempuan 75. Banyak peserta perempuan adalah…",
         "options": ["10 orang", "12 orang", "15 orang", "18 orang", "20 orang"], "key": 1,
         "explanation": "Misalkan perempuan p orang: 70(30 − p) + 75p = 30 × 72 = 2.160. Maka 2.100 + 5p = 2.160, sehingga p = 12 orang."},

        # ---------------- Level 3 ----------------
        {"level": 3, "pattern": P_GRID + " Kalau tanda tanya ada di baris tengah, uji aturannya ke baris pertama dan ketiga.",
         "table": {
             "caption": "Setiap baris mengikuti aturan yang sama",
             "headers": ["Kolom 1", "Kolom 2", "Kolom 3"],
             "rows": [["7", "2", "16"], ["9", "4", "?"], ["11", "6", "72"]],
         },
         "q": "Bilangan yang tepat untuk menggantikan tanda tanya adalah…",
         "options": ["36", "38", "40", "42", "44"], "key": 2,
         "explanation": "Aturannya kolom 3 = (kolom 1 + 1) × kolom 2: 8 × 2 = 16 dan 12 × 6 = 72. Baris tengah (9 + 1) × 4 = 40."},
        {"level": 3, "pattern": P_GRID + " Coba juga kuadrat: kalau kolom 3 jauh lebih besar, cek kolom 1².",
         "table": {
             "caption": "Setiap baris mengikuti aturan yang sama",
             "headers": ["Kolom 1", "Kolom 2", "Kolom 3"],
             "rows": [["5", "7", "18"], ["6", "10", "26"], ["8", "15", "?"]],
         },
         "q": "Bilangan yang tepat untuk menggantikan tanda tanya adalah…",
         "options": ["47", "49", "51", "53", "57"], "key": 1,
         "explanation": "Aturannya kolom 3 = kolom 1² − kolom 2: 25 − 7 = 18 dan 36 − 10 = 26. Baris ketiga 64 − 15 = 49."},
        {"level": 3, "pattern": P_ARIT,
         "q": "Barisan 7, 12, 17, 22, … Suku ke-25 barisan tersebut adalah…",
         "options": ["127", "132", "122", "125", "130"], "key": 0,
         "explanation": "Beda deretnya 5, jadi suku ke-25 = 7 + (25 − 1) × 5 = 7 + 120 = 127. Jawaban 132 keliru karena memakai 25 × 5 tanpa mengurangi satu langkah."},
        {"level": 3, "pattern": "Jumlah deret aritmetika: Sn = n/2 × (suku pertama + suku terakhir), dengan suku terakhir a + (n − 1) × beda.",
         "passage": "Sebuah aula pertemuan menata kursi dalam 20 baris. Baris paling depan berisi 15 kursi, dan setiap baris di belakangnya berisi 3 kursi lebih banyak daripada baris di depannya.",
         "q": "Banyak kursi seluruhnya di aula tersebut adalah…",
         "options": ["780", "840", "870", "900", "945"], "key": 2,
         "explanation": "Baris ke-20 berisi 15 + 19 × 3 = 72 kursi. Jumlahnya 20/2 × (15 + 72) = 10 × 87 = 870 kursi. Jawaban 900 muncul kalau baris terakhir dihitung 15 + 20 × 3 = 75."},
        {"level": 3, "pattern": "Biaya sewa minimum: bandingkan biaya per kursi, lalu coba kombinasi yang paling sedikit menyisakan kursi kosong.",
         "passage": "Sebuah dinas akan mengangkut 170 peserta kegiatan. Bus besar berkapasitas 45 orang disewa Rp2.700.000 per unit, sedangkan bus sedang berkapasitas 25 orang disewa Rp1.400.000 per unit.",
         "q": "Biaya sewa paling murah agar semua peserta terangkut adalah…",
         "options": ["Rp9.700.000", "Rp9.800.000", "Rp10.800.000", "Rp10.900.000", "Rp11.000.000"], "key": 0,
         "explanation": "Bus sedang lebih murah per kursi (Rp56.000) daripada bus besar (Rp60.000), tetapi 7 bus sedang menyisakan 5 kursi kosong dan berbiaya Rp9.800.000. Kombinasi 1 bus besar + 5 bus sedang memuat tepat 45 + 125 = 170 orang dengan biaya 2.700.000 + 7.000.000 = Rp9.700.000, paling murah. Semua bus besar (4 unit) berbiaya Rp10.800.000."},
        {"level": 3, "pattern": "Kecepatan rata-rata pulang-pergi: total jarak ÷ total waktu, bukan rata-rata dua kecepatan.",
         "q": "Seorang petugas penyuluh berangkat ke desa binaan dengan kecepatan rata-rata 60 km/jam dan pulang melalui jalan yang sama dengan kecepatan rata-rata 40 km/jam. Kecepatan rata-rata untuk seluruh perjalanan pulang-pergi adalah…",
         "options": ["48 km/jam", "50 km/jam", "52 km/jam", "54 km/jam", "55 km/jam"], "key": 0,
         "explanation": "Misalkan jarak 120 km. Waktu pergi 2 jam, waktu pulang 3 jam, jadi 240 km ditempuh dalam 5 jam: 48 km/jam. Jawaban 50 km/jam adalah jebakan, karena waktu pulang lebih lama sehingga kecepatan lambat berbobot lebih besar."},
        {"level": 3, "pattern": "Rata-rata setelah anggota dikeluarkan: jumlah total dikurangi jumlah kelompok yang keluar, lalu bagi sisa anggota.",
         "q": "Rata-rata nilai 40 peserta ujian adalah 76. Empat peserta yang rata-rata nilainya 58 didiskualifikasi sehingga nilainya tidak dihitung. Rata-rata nilai peserta yang tersisa adalah…",
         "options": ["75", "76", "77", "77,5", "78"], "key": 4,
         "explanation": "Jumlah nilai awal 40 × 76 = 3.040. Nilai yang dikeluarkan 4 × 58 = 232, sisa 2.808 untuk 36 peserta. Rata-ratanya 2.808 ÷ 36 = 78."},
        {"level": 3, "pattern": "Pekerjaan bersama: jumlahkan laju per jam (pengisi positif, pembuang negatif), lalu waktu = 1 ÷ laju gabungan.",
         "q": "Keran A dapat memenuhi bak kosong dalam 4 jam dan keran B dalam 6 jam, sedangkan saluran C dapat mengosongkan bak penuh dalam 12 jam. Jika ketiganya dibuka bersamaan saat bak kosong, bak akan penuh dalam waktu…",
         "options": ["2 jam", "2,4 jam", "2,5 jam", "3 jam", "4 jam"], "key": 3,
         "explanation": "Laju per jam: 1/4 + 1/6 − 1/12 = 3/12 + 2/12 − 1/12 = 4/12 = 1/3 bak. Jadi bak penuh dalam 3 jam. Jawaban 2,4 jam keliru karena lupa mengurangi laju saluran C."},
    ],
    "replaces": {
        "c5000000-0002-0002-0000-000000000001": {
            "level": 1, "sort": 1, "pattern": P_ARIT,
            "q": "Petugas loket memanggil nomor antrean dengan urutan 4, 11, 18, 25, … Nomor yang dipanggil pada panggilan ke-15 adalah…",
            "options": ["95", "98", "102", "105", "109"], "key": 2,
            "explanation": "Suku pertama 4 dan bedanya 7. U15 = 4 + (15 − 1) × 7 = 4 + 98 = 102. Jawaban 109 keliru karena memakai 15 × 7."},
        "c5000000-0002-0002-0000-000000000003": {"level": 1, "sort": 3, "pattern": P_SENILAI,
                                                 "q": "Tiga mesin fotokopi yang sama mencetak 540 lembar dalam 6 menit. Dengan kecepatan yang sama, lima mesin mencetak 1.200 lembar dalam waktu…",
                                                 "options": ["6 menit", "7 menit", "8 menit", "9 menit", "10 menit"], "key": 2,
                                                 "explanation": "Satu mesin mencetak 540 ÷ (3 × 6) = 30 lembar per menit. Lima mesin mencetak 150 lembar per menit, jadi 1.200 ÷ 150 = 8 menit."},
        "c5000000-0002-0002-0000-000000000002": {
            "level": 2, "sort": 2, "pattern": P_TINGKAT,
            "q": "3, 5, 10, 18, 29, … Bilangan berikutnya adalah…",
            "options": ["38", "40", "41", "43", "46"], "key": 3,
            "explanation": "Selisihnya 2, 5, 8, 11, dan selisih dari selisih itu selalu 3. Selisih berikutnya 14, jadi 29 + 14 = 43."},
        "c5000000-0002-0002-0000-000000000004": {
            "level": 2, "sort": 4, "pattern": P_ORANG_HARI,
            "q": "Pemasangan paving di halaman kantor camat direncanakan selesai dalam 18 hari oleh 12 pekerja. Agar pekerjaan selesai dalam 12 hari, banyak pekerja tambahan yang dibutuhkan adalah…",
            "options": ["4 orang", "6 orang", "8 orang", "12 orang", "18 orang"], "key": 1,
            "explanation": "Total pekerjaan 12 × 18 = 216 orang-hari. Agar selesai 12 hari dibutuhkan 216 ÷ 12 = 18 pekerja. Tambahannya 18 − 12 = 6 orang; jawaban 18 adalah jumlah pekerja seluruhnya, bukan tambahannya."},
        "c5000000-0002-0002-0000-000000000005": {
            "level": 3, "sort": 5, "pattern": P_ARIT + " Untuk deret kuadrat, cek pola n² + c.",
            "q": "Barisan 2, 5, 10, 17, 26, … Suku ke-15 barisan tersebut adalah…",
            "options": ["197", "210", "225", "226", "257"], "key": 3,
            "explanation": "Setiap suku sama dengan n² + 1: 1² + 1 = 2, 2² + 1 = 5, 3² + 1 = 10, dan seterusnya. Suku ke-15 adalah 15² + 1 = 226."},
        "c5000000-0002-0002-0000-000000000006": {
            "level": 3, "sort": 6, "pattern": P_ORANG_HARI,
            "passage": "Renovasi balai desa direncanakan selesai dalam 20 hari oleh 15 tukang. Setelah 6 hari bekerja, 5 tukang dipindahkan ke proyek lain, dan sisa pekerjaan dilanjutkan oleh tukang yang masih ada.",
            "q": "Total waktu penyelesaian renovasi balai desa tersebut adalah…",
            "options": ["21 hari", "24 hari", "26 hari", "27 hari", "30 hari"], "key": 3,
            "explanation": "Total pekerjaan 15 × 20 = 300 orang-hari. Enam hari pertama selesai 15 × 6 = 90, sisa 210 dikerjakan 10 tukang selama 21 hari. Total 6 + 21 = 27 hari; jawaban 21 hari hanya sisa waktunya."},
    },
}
