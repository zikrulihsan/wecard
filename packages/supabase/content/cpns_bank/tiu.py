# TIU — Tes Intelegensia Umum. Lihat build.py untuk format.
# Soal tiap topik ada di topik/<slug>.py, kecuali perbandingan di bawah.
import topik.penalaran_induktif, topik.numerik, topik.logika, topik.figural_simbol  # noqa: E401,E402
PK = ["x > y", "x < y", "x = y", "x = 2y", "Hubungan x dan y tidak dapat ditentukan"]
GT, LT, EQ, X2Y, ND = range(5)

# Format SKD: pilihan baku kecukupan data, tabel bersama, dan baris pola.
from format_baru import KD, KD1, KD2, KD_BOTH, KD_EACH, KD_NONE, PENJUALAN, ANGGARAN  # noqa: E402

KEHADIRAN = {
    "caption": "Kehadiran pelatihan pegawai (orang)",
    "headers": ["Bidang", "Diundang", "Hadir"],
    "rows": [
        ["Umum", "40", "36"],
        ["Keuangan", "25", "20"],
        ["Perencanaan", "30", "27"],
        ["Pelayanan", "50", "40"],
    ],
}
P_KD = "Kecukupan data: uji (1) sendiri, (2) sendiri, baru gabungkan. Jangan hitung sampai tuntas kalau sudah jelas cukup."
P_KD_KERJA = "Kecukupan data kasus kerja: ubah ke laju per jam, lalu cek apakah tiap laju atau hasil bersama diketahui."
P_TB = "Tabel: tandai baris dan kolom yang ditanya dulu. Kenaikan persen selalu dibagi nilai awal."
P_PT = "Perkiraan terdekat: bulatkan hanya angka yang selisihnya kecil dibanding nilainya. Kalau semua dibulatkan searah, hasilnya meleset ke opsi jebakan."
P_PK = "Perbandingan: hitung tiap nilai dengan trik pecahan (25% = 1/4, 0,125 = 1/8), baru bandingkan."
P_SAMA = "Kombinasi hitung yang hasilnya sama: hitung nilai soal dulu, lalu hitung tiap pilihan sampai ketemu yang persis sama."
P_SC = "Soal cerita pekerjaan: ubah ke satuan orang-hari, dan bulatkan jumlah orang ke atas."

TOPICS = {
    "penalaran-induktif": topik.penalaran_induktif.TOPIC,
    "numerik": topik.numerik.TOPIC,
    "logika": topik.logika.TOPIC,
    "perbandingan-hitung-cepat": {
        "section": "c5000000-0000-0000-0002-000000000004", "vol": 2, "sec": 4,
        # Format SKD (lihat format_baru.py): kecukupan data, tabel, perkiraan
        # terdekat, dan perbandingan dengan konteks. Menggantikan soal hafalan
        # lama; jumlah dan slot level tetap 10 per level.
        "rename": {
            "name": "Perbandingan, Kecukupan Data & Hitung Cepat",
            "description": "Kecukupan data, membaca tabel, perkiraan terdekat, perbandingan kuantitatif x dan y, dan kombinasi hitung yang hasilnya sama, lengkap dengan cara cepatnya.",
        },
        "items": [
            # Level 1
            {"level": 1, "pattern": P_KD, "q": "Berapakah nilai x?",
             "statements": ["3x + 2 = 17", "x² = 25"], "options": KD, "key": KD1,
             "explanation": "(1) memberi x = 5, satu nilai pasti. (2) memberi x = 5 atau x = −5, jadi belum pasti. Hanya (1) yang cukup."},
            {"level": 1, "pattern": P_KD, "q": "Berapa jumlah pegawai Bidang Umum?",
             "statements": ["Bidang Umum memiliki 12 pegawai laki-laki", "Jumlah pegawai perempuan Bidang Umum 3 orang lebih sedikit daripada pegawai laki-laki"],
             "options": KD, "key": KD_BOTH,
             "explanation": "(1) hanya memberi jumlah laki-laki, (2) hanya selisihnya. Bersama: perempuan 12 − 3 = 9, jadi total 21 pegawai."},
            {"level": 1, "pattern": P_PK,
             "q": "x = 37,5% dari 168, y = 4/9 dari 144. Hubungan x dan y adalah…",
             "options": PK, "key": LT,
             "explanation": "37,5% = 3/8, jadi x = 168 ÷ 8 × 3 = 63. y = 144 ÷ 9 × 4 = 64. Jadi x < y. Selisihnya tipis, jadi perkiraan kasar tidak cukup."},
            {"level": 1, "pattern": P_KD, "q": "Apakah a lebih besar daripada b?",
             "statements": ["a + b = 10", "a − b = 4"], "options": KD, "key": KD2,
             "explanation": "(1) tidak menentukan mana yang lebih besar, misalnya 6 dan 4 atau 4 dan 6. (2) a − b = 4 positif, jadi a > b. Hanya (2) yang cukup, tanpa perlu menghitung nilainya."},
            {"level": 1, "pattern": P_PT, "q": "Nilai yang paling mendekati (603 × 58) ÷ 31 adalah…",
             "options": ["1.060", "1.130", "1.200", "1.270", "1.340"], "key": 1, "jebakan": "600 × 60 ÷ 30",
             "explanation": "603 ≈ 600 aman dibulatkan, tetapi 58 dan 31 biarkan dulu: 600 ÷ 31 ≈ 19,4, lalu 19,4 × 58 ≈ 1.125. Paling dekat 1.130 (tepatnya sekitar 1.128). Jawaban 1.200 muncul kalau semua dibulatkan: 58 naik ke 60 dan 31 turun ke 30 sama-sama membesarkan hasil."},
            {"level": 1, "pattern": P_PT, "q": "Nilai yang paling mendekati 24% dari 3.180 adalah…",
             "options": ["680", "720", "760", "800", "840"], "key": 2, "jebakan": "25% × 3.200",
             "explanation": "25% dari 3.180 = 795, lalu kurangi 1%-nya, sekitar 32: 795 − 32 = 763. Paling dekat 760. Jawaban 800 muncul kalau 24% dibulatkan ke 25% dan 3.180 ke 3.200, dua-duanya ke atas."},
            {"level": 1, "pattern": P_SAMA,
             "q": "Beras 360 kg dibagi rata ke 12 koperasi. Pembagian berikut yang menghasilkan bagian per koperasi sama besar adalah…",
             "options": ["250 kg untuk 8 koperasi", "320 kg untuk 10 koperasi", "210 kg untuk 6 koperasi", "270 kg untuk 9 koperasi", "300 kg untuk 12 koperasi"], "key": 3, "keep_order": True,
             "explanation": "360 ÷ 12 = 30 kg per koperasi. Cek pilihan: 270 ÷ 9 = 30, 250 ÷ 8 = 31,25, 320 ÷ 10 = 32, 210 ÷ 6 = 35, 300 ÷ 12 = 25. Hanya 270 kg untuk 9 koperasi yang sama."},
            {"level": 1, "pattern": P_PK,
             "q": "x = banyak detik dalam 0,7 jam, y = banyak menit dalam 1,75 hari. Hubungan x dan y adalah…",
             "options": PK, "key": EQ,
             "explanation": "x = 0,7 × 3.600 = 2.520. y = 1,75 × 24 × 60 = 42 × 60 = 2.520. Yang dibandingkan angkanya, jadi x = y walau satuannya berbeda."},
            # Level 2
            {"level": 2, "pattern": P_KD, "q": "p adalah bilangan bulat. Apakah p bilangan genap?",
             "statements": ["p² adalah bilangan genap", "3p adalah bilangan genap"], "options": KD, "key": KD_EACH,
             "explanation": "Kuadrat bilangan ganjil selalu ganjil, jadi p² genap berarti p genap. 3 ganjil, jadi 3p genap hanya kalau p genap. Masing-masing sudah cukup."},
            {"level": 2, "pattern": P_PK + " Kalau x berasal dari persamaan kuadrat, cek semua akarnya, termasuk yang negatif.",
             "q": "x² = 49 dan y = 7. Hubungan x dan y adalah…",
             "options": PK, "key": ND,
             "explanation": "x² = 49 memberi x = 7 atau x = −7. Kalau x = 7 maka x = y, kalau x = −7 maka x < y. Karena ada dua kemungkinan, hubungannya tidak dapat ditentukan."},
            {"level": 2, "pattern": P_KD, "q": "Sebuah koperasi menjual pena dan buku tulis. Berapakah harga satu pena?",
             "statements": ["Harga 2 pena dan 1 buku Rp13.000", "Harga 4 pena dan 2 buku Rp26.000"], "options": KD, "key": KD_NONE,
             "explanation": "Pernyataan (2) hanya dua kali pernyataan (1), jadi tidak ada informasi baru. Dua besaran dengan satu persamaan tidak bisa diselesaikan."},
            {"level": 2, "pattern": P_PK,
             "q": "x = 0,6 × 0,5, y = 0,15 × 4. Hubungan x dan y adalah…",
             "options": PK, "key": LT,
             "explanation": "x = 0,30 dan y = 0,60, jadi x < y. Pilihan x = 2y adalah jebakan karena yang benar justru y = 2x."},
            {"level": 2, "pattern": P_PT, "q": "Nilai yang paling mendekati √110 + √42 adalah…",
             "options": ["14", "15", "16", "17", "18"], "key": 3, "jebakan": "10 + 6",
             "explanation": "√110 berada di antara 10 dan 11, sekitar 10,5. √42 berada di antara 6 dan 7, sekitar 6,5. Jumlahnya sekitar 17. Jawaban 16 muncul kalau kedua akar dibulatkan ke bawah menjadi 10 + 6; dua sisa setengah itu berjumlah 1."},
            {"level": 2, "pattern": P_SAMA,
             "q": "Nilai 0,25 × 168 sama dengan nilai…",
             "options": ["0,4 × 110", "1/6 × 240", "3/8 × 112", "0,75 × 54", "2/7 × 140"], "key": 2, "keep_order": True,
             "explanation": "0,25 × 168 = 168 ÷ 4 = 42. Cek pilihan: 3/8 × 112 = 14 × 3 = 42, 0,4 × 110 = 44, 1/6 × 240 = 40, 0,75 × 54 = 40,5, 2/7 × 140 = 40. Jawabannya 3/8 × 112."},
            {"level": 2, "pattern": P_TB, "table": PENJUALAN, "q": "Persentase kenaikan penjualan produk A dari Januari ke April adalah…",
             "options": ["25%", "40%", "45%", "50%", "60%"], "key": 3,
             "explanation": "Kenaikan 180 − 120 = 60. 60 ÷ 120 × 100% = 50%."},
            {"level": 2, "pattern": P_TB, "table": ANGGARAN, "q": "Bidang yang anggarannya naik dengan persentase terbesar dari 2024 ke 2025 adalah…",
             "options": ["Pendidikan", "Kesehatan", "Infrastruktur", "Sosial", "Pendidikan dan Sosial sama besar"], "key": 3,
             "explanation": "Pendidikan +90/450 = 20%, Kesehatan +19/380 = 5%, Infrastruktur turun 5%, Sosial +55/220 = 25%. Terbesar Sosial."},
            # Level 3
            {"level": 3, "pattern": P_KD, "q": "Berapakah luas persegi panjang ABCD?",
             "statements": ["Keliling ABCD 28 cm", "Panjang diagonal ABCD 10 cm"], "options": KD, "key": KD_BOTH,
             "explanation": "Dari (1): p + l = 14. Dari (2): p² + l² = 100. (p + l)² = p² + l² + 2pl, jadi 196 = 100 + 2pl dan luas pl = 48 cm². Butuh keduanya."},
            {"level": 3, "pattern": P_KD_KERJA, "q": "Pompa P dan pompa Q menyala bersamaan untuk mengisi kolam kosong. Berapa jam sampai kolam penuh?",
             "statements": ["Bersama-sama, P dan Q mengisi setengah kolam dalam 1 jam", "P sendiri dapat mengisi penuh kolam dalam 6 jam, Q sendiri dalam 3 jam"],
             "options": KD, "key": KD_EACH,
             "explanation": "(1) langsung memberi 2 jam. (2) memberi laju 1/6 + 1/3 = 1/2 kolam per jam, juga 2 jam. Masing-masing sudah cukup."},
            {"level": 3, "pattern": P_PK + " Kalau nilai bergantung pada pilihan bilangan, uji kasus ekstrem dan kasus sama besar.",
             "q": "a dan b bilangan bulat positif dengan a + b = 10. x = a × b, y = 25. Hubungan x dan y adalah…",
             "options": PK, "key": ND,
             "explanation": "Hasil kali terbesar terjadi saat a = b = 5, yaitu 25, sehingga x = y. Pasangan lain, misalnya 4 dan 6, memberi 24, sehingga x < y. Karena bisa sama atau lebih kecil, hubungannya tidak dapat ditentukan."},
            {"level": 3, "pattern": P_SAMA + " Kalau pilihannya pasangan, hitung semua pembagian dulu, baru cocokkan.",
             "q": "Pasangan pembagian yang menghasilkan bagian per koperasi sama besar adalah…",
             "statements": ["Gula 420 kg dibagi rata ke 12 koperasi", "Gula 525 kg dibagi rata ke 15 koperasi", "Gula 480 kg dibagi rata ke 16 koperasi", "Gula 640 kg dibagi rata ke 16 koperasi"],
             "options": ["(1) dan (3)", "(2) dan (4)", "(1) dan (2)", "(3) dan (4)", "(1) dan (4)"], "key": 2, "keep_order": True,
             "explanation": "(1) 420 ÷ 12 = 35, (2) 525 ÷ 15 = 35, (3) 480 ÷ 16 = 30, (4) 640 ÷ 16 = 40. Yang sama hanya (1) dan (2). Trik: sederhanakan dulu, 420 : 12 = 35 : 1 dan 525 : 15 = 35 : 1."},
            {"level": 3, "pattern": P_PK + " Rata-rata dan median: rata-rata = jumlah ÷ banyak data, median = data tengah setelah diurutkan.",
             "q": "x = rata-rata dari 11, 13, 15, 17, 19. y = rata-rata dari 12, 14, 16, 18, 21. Hubungan x dan y adalah…",
             "options": PK, "key": LT,
             "explanation": "x = 75 ÷ 5 = 15. y = 81 ÷ 5 = 16,2. Jadi x < y. Cara cepat: tiap data y lebih besar daripada data x yang sepadan, jadi rata-rata y pasti lebih besar."},
            {"level": 3, "pattern": P_TB, "table": KEHADIRAN, "q": "Persentase kehadiran seluruh pegawai yang diundang adalah sekitar…",
             "options": ["80,0%", "82,5%", "84,8%", "86,2%", "88,0%"], "key": 2,
             "explanation": "Total diundang 40 + 25 + 30 + 50 = 145, total hadir 36 + 20 + 27 + 40 = 123. 123 ÷ 145 ≈ 84,8%. Jangan merata-ratakan persentase tiap bidang, karena jumlah pegawainya berbeda."},
            {"level": 3, "pattern": P_SAMA,
             "q": "Hasil 1,25 × 64 + 36 ÷ 0,75 sama dengan…",
             "options": ["0,8 × 150", "√16.900", "15% × 820", "3/4 × 172", "2⁷"], "key": 4, "keep_order": True,
             "explanation": "1,25 × 64 = 80 dan 36 ÷ 0,75 = 48, jumlahnya 128 = 2⁷. Pilihan lain: 0,8 × 150 = 120, √16.900 = 130, 15% × 820 = 123, 3/4 × 172 = 129."},
            {"level": 3, "pattern": P_PT, "q": "Nilai yang paling mendekati 0,23 × 880 + 0,48 × 620 adalah…",
             "options": ["480", "500", "520", "540", "560"], "key": 1, "jebakan": "0,2 × 900 + 0,5 × 600",
             "explanation": "Pecah pengalinya: 0,23 × 880 = 176 + 26,4 ≈ 202, dan 0,48 × 620 = 310 − 12,4 ≈ 298. Jumlahnya sekitar 500. Jawaban 480 muncul kalau 0,23 dibulatkan ke 0,2, padahal itu membuang lebih dari sepersepuluh nilainya."},
        ],
        # Slot soal kisi-kisi 2026 (seed_cpns_kisi_2026.sql) di topik ini ikut
        # diganti. Id kartu tetap, jadi progres pemain tidak berubah.
        "replaces": {
            "c5000000-0002-0004-0000-000000000001": {"level": 1, "sort": 1, "pattern": P_TB, "table": PENJUALAN,
                                                     "q": "Selisih rata-rata penjualan per bulan antara produk B dan produk C dari Januari sampai April adalah…",
                                                     "options": ["60 unit", "65 unit", "70 unit", "75 unit", "80 unit"], "key": 3,
                                                     "explanation": "Total B 200 + 180 + 210 + 190 = 780, total C 90 + 110 + 130 + 150 = 480. Selisih totalnya 300, dibagi 4 bulan = 75 unit. Cara cepat: hitung selisih total dulu, baru dibagi sekali."},
            "c5000000-0002-0004-0000-000000000006": {"level": 1, "sort": 6, "pattern": P_TB, "table": KEHADIRAN,
                                                     "q": "Dua bidang dengan persentase kehadiran paling tinggi adalah…",
                                                     "options": ["Umum dan Perencanaan", "Keuangan dan Pelayanan", "Umum dan Pelayanan", "Perencanaan dan Pelayanan", "Umum dan Keuangan"], "key": 0,
                                                     "explanation": "Umum 36 ÷ 40 = 90%, Perencanaan 27 ÷ 30 = 90%, Keuangan 20 ÷ 25 = 80%, Pelayanan 40 ÷ 50 = 80%. Jebakannya Pelayanan, yang paling banyak hadir dalam jumlah orang, bukan dalam persen."},
            "c5000000-0002-0004-0000-000000000002": {"level": 2, "sort": 2, "pattern": P_PK, "table": KEHADIRAN,
             "q": "x = persentase kehadiran Bidang Keuangan, y = persentase kehadiran Bidang Pelayanan. Hubungan x dan y adalah…",
             "options": PK, "key": EQ,
             "explanation": "Keuangan 20 ÷ 25 = 80%, Pelayanan 40 ÷ 50 = 80%. Jadi x = y, walau jumlah orangnya berbeda."},
            "c5000000-0002-0004-0000-000000000003": {"level": 2, "sort": 3, "pattern": P_PK,
             "passage": "Harga sebuah printer Rp2.000.000. Toko X memberi diskon 20%, lalu diskon tambahan 10% dari harga setelah diskon pertama. Toko Y memberi diskon langsung 30%.",
             "q": "x = harga akhir di toko X, y = harga akhir di toko Y. Hubungan x dan y adalah…",
             "options": PK, "key": GT,
             "explanation": "x = 2.000.000 × 0,8 × 0,9 = 1.440.000. y = 2.000.000 × 0,7 = 1.400.000. Diskon bertingkat 20% + 10% setara 28%, bukan 30%, jadi x > y."},
            "c5000000-0002-0004-0000-000000000004": {"level": 3, "sort": 4, "pattern": P_SC,
             "q": "Pengecatan gedung dijadwalkan selesai dalam 24 hari oleh 10 tukang. Setelah 8 hari, pekerjaan terhenti 4 hari karena hujan. Agar tetap selesai tepat waktu, tambahan tukang yang dibutuhkan paling sedikit…",
             "options": ["3 orang", "4 orang", "5 orang", "6 orang", "14 orang"], "key": 1,
             "explanation": "Sisa pekerjaan 10 × 16 = 160 tukang-hari, sisa waktu 24 − 8 − 4 = 12 hari. 160 ÷ 12 = 13,3, dibulatkan ke atas jadi 14 tukang, jadi tambah 4. Jebakannya pilihan 14, yaitu jumlah total."},
            "c5000000-0002-0004-0000-000000000005": {"level": 3, "sort": 5, "pattern": P_PK,
             "q": "a = 15% dari 240, b = 3/8 dari 96, dan c = 0,35 × 100. Hubungan yang tepat adalah…",
             "options": ["a = b = c", "a = b > c", "a > b > c", "a < b = c", "c > a = b"], "key": 1, "keep_order": True,
             "explanation": "a = 36, b = 36, c = 35. Jadi a = b > c. Trik: 15% dari 240 = 10% (24) + 5% (12)."},
        },
    },
    "figural-simbol": topik.figural_simbol.TOPIC,
}
