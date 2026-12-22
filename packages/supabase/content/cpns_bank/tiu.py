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
P_PT = "Perkiraan terdekat: bulatkan ke angka mudah, lalu pilih opsi terdekat."
P_PK = "Perbandingan: hitung tiap nilai dengan trik pecahan (25% = 1/4, 0,125 = 1/8), baru bandingkan."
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
            "description": "Kecukupan data, membaca tabel, perkiraan terdekat, dan perbandingan kuantitatif, lengkap dengan cara cepatnya.",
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
            {"level": 1, "pattern": P_KD, "q": "Berapa harga satu buku tulis?",
             "statements": ["Harga 5 buku tulis Rp20.000", "Harga 2 buku tulis Rp8.000"], "options": KD, "key": KD_EACH,
             "explanation": "(1) memberi Rp20.000 ÷ 5 = Rp4.000, (2) memberi Rp8.000 ÷ 2 = Rp4.000. Masing-masing sudah cukup."},
            {"level": 1, "pattern": P_KD, "q": "Apakah a lebih besar daripada b?",
             "statements": ["a + b = 10", "a − b = 4"], "options": KD, "key": KD2,
             "explanation": "(1) tidak menentukan mana yang lebih besar, misalnya 6 dan 4 atau 4 dan 6. (2) a − b = 4 positif, jadi a > b. Hanya (2) yang cukup, tanpa perlu menghitung nilainya."},
            {"level": 1, "pattern": P_PT, "q": "Nilai yang paling mendekati 49,8 × 20,1 adalah…",
             "options": ["900", "950", "1.000", "1.050", "1.100"], "key": 2,
             "explanation": "Bulatkan: 50 × 20 = 1.000. Hasil tepatnya 1.000,98."},
            {"level": 1, "pattern": P_PT, "q": "Nilai yang paling mendekati 19,9% dari 4.012 adalah…",
             "options": ["750", "800", "850", "900", "950"], "key": 1,
             "explanation": "19,9% ≈ 20% dan 4.012 ≈ 4.000. 20% × 4.000 = 800. Hasil sebenarnya sekitar 798,4."},
            {"level": 1, "pattern": P_PT, "q": "Nilai yang paling mendekati 302 × 9,8 adalah…",
             "options": ["2.700", "2.800", "2.900", "3.000", "3.100"], "key": 3,
             "explanation": "300 × 10 = 3.000. Hasil tepatnya 2.959,6, lebih dekat ke 3.000 daripada ke 2.900."},
            {"level": 1, "pattern": P_TB, "table": PENJUALAN, "q": "Produk yang penjualannya naik paling banyak dari Maret ke April adalah…",
             "options": ["Produk A", "Produk B", "Produk C", "Produk A dan C naik sama banyak", "Tidak ada produk yang naik"], "key": 0,
             "explanation": "A naik 180 − 135 = 45, B turun 20, C naik 20. Kenaikan terbesar produk A."},
            # Level 2
            {"level": 2, "pattern": P_KD, "q": "p adalah bilangan bulat. Apakah p bilangan genap?",
             "statements": ["p² adalah bilangan genap", "3p adalah bilangan genap"], "options": KD, "key": KD_EACH,
             "explanation": "Kuadrat bilangan ganjil selalu ganjil, jadi p² genap berarti p genap. 3 ganjil, jadi 3p genap hanya kalau p genap. Masing-masing sudah cukup."},
            {"level": 2, "pattern": P_KD, "q": "Berapakah umur Rina sekarang?",
             "statements": ["Lima tahun lalu, umur Rina dua kali umur Doni saat itu", "Umur Doni sekarang 15 tahun"], "options": KD, "key": KD_BOTH,
             "explanation": "Sendiri-sendiri tidak cukup. Bersama: lima tahun lalu Doni 10 tahun, Rina 20 tahun, jadi Rina sekarang 25 tahun."},
            {"level": 2, "pattern": P_KD, "q": "Sebuah koperasi menjual pena dan buku tulis. Berapakah harga satu pena?",
             "statements": ["Harga 2 pena dan 1 buku Rp13.000", "Harga 4 pena dan 2 buku Rp26.000"], "options": KD, "key": KD_NONE,
             "explanation": "Pernyataan (2) hanya dua kali pernyataan (1), jadi tidak ada informasi baru. Dua besaran dengan satu persamaan tidak bisa diselesaikan."},
            {"level": 2, "pattern": P_KD, "q": "Berapakah kecepatan rata-rata mobil dinas dari kantor ke lokasi kegiatan?",
             "statements": ["Jarak kantor ke lokasi kegiatan 90 km", "Mobil berangkat pukul 08.00 dan tiba pukul 09.30"], "options": KD, "key": KD_BOTH,
             "explanation": "Kecepatan = jarak ÷ waktu, jadi butuh keduanya: 90 km ÷ 1,5 jam = 60 km/jam."},
            {"level": 2, "pattern": P_PT, "q": "Nilai yang paling mendekati √99 + √63,9 adalah…",
             "options": ["16", "17", "18", "19", "20"], "key": 2,
             "explanation": "√99 sedikit di bawah √100 = 10, dan √63,9 sedikit di bawah √64 = 8. Jumlahnya sedikit di bawah 18, jadi paling dekat 18."},
            {"level": 2, "pattern": P_PT, "q": "Nilai yang paling mendekati 3,98 ÷ 0,502 adalah…",
             "options": ["2", "4", "6", "8", "10"], "key": 3,
             "explanation": "3,98 ≈ 4 dan 0,502 ≈ 0,5. Membagi dengan 0,5 sama dengan mengali 2, jadi 4 × 2 = 8."},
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
            {"level": 3, "pattern": P_KD, "q": "n bilangan bulat positif. Apakah n habis dibagi 6?",
             "statements": ["n habis dibagi 12", "n habis dibagi 4"], "options": KD, "key": KD1,
             "explanation": "(1) cukup: kelipatan 12 pasti kelipatan 6. (2) tidak cukup: 4 tidak habis dibagi 6, tetapi 12 habis. Hanya (1)."},
            {"level": 3, "pattern": P_KD, "q": "Berapakah nilai x?",
             "statements": ["x + y = 10", "2x + 2y = 20"], "options": KD, "key": KD_NONE,
             "explanation": "Pernyataan (2) hanyalah (1) dikali 2, jadi tetap satu persamaan dengan dua besaran. Jebakan: dua pernyataan tidak selalu berarti dua informasi."},
            {"level": 3, "pattern": P_TB, "table": ANGGARAN, "q": "Selisih total anggaran 2025 dibanding 2024 adalah…",
             "options": ["124 juta", "130 juta", "134 juta", "140 juta", "150 juta"], "key": 2,
             "explanation": "Total 2024 = 1.650 juta, total 2025 = 1.784 juta. Selisihnya 134 juta. Cara cepat: jumlahkan perubahannya, +90 + 19 − 30 + 55 = 134."},
            {"level": 3, "pattern": P_TB, "table": KEHADIRAN, "q": "Persentase kehadiran seluruh pegawai yang diundang adalah sekitar…",
             "options": ["80,0%", "82,5%", "84,8%", "86,2%", "88,0%"], "key": 2,
             "explanation": "Total diundang 40 + 25 + 30 + 50 = 145, total hadir 36 + 20 + 27 + 40 = 123. 123 ÷ 145 ≈ 84,8%. Jangan merata-ratakan persentase tiap bidang, karena jumlah pegawainya berbeda."},
            {"level": 3, "pattern": P_PT, "q": "Nilai yang paling mendekati (101 × 49) ÷ 9,9 adalah…",
             "options": ["400", "450", "500", "550", "600"], "key": 2,
             "explanation": "Bulatkan 101 ≈ 100 dan 9,9 ≈ 10: 100 × 49 ÷ 10 = 490. Pembulatan 101 ke bawah dan 9,9 ke atas sama-sama mengecilkan hasil, jadi nilai sebenarnya sedikit di atas 490, sekitar 500 (tepatnya 499,9)."},
            {"level": 3, "pattern": P_PT, "q": "Nilai yang paling mendekati 0,249 × 812 + 0,502 × 398 adalah…",
             "options": ["350", "375", "400", "425", "450"], "key": 2,
             "explanation": "0,249 ≈ 1/4 dan 0,502 ≈ 1/2: 812 ÷ 4 = 203, 398 ÷ 2 = 199. Jumlahnya sekitar 402, paling dekat 400."},
        ],
        # Slot soal kisi-kisi 2026 (seed_cpns_kisi_2026.sql) di topik ini ikut
        # diganti. Id kartu tetap, jadi progres pemain tidak berubah.
        "replaces": {
            "c5000000-0002-0004-0000-000000000001": {"level": 1, "sort": 1, "pattern": P_TB, "table": PENJUALAN,
             "q": "Rata-rata penjualan produk C per bulan dari Januari sampai April adalah…",
             "options": ["110 unit", "115 unit", "120 unit", "125 unit", "130 unit"], "key": 2,
             "explanation": "(90 + 110 + 130 + 150) ÷ 4 = 480 ÷ 4 = 120 unit."},
            "c5000000-0002-0004-0000-000000000006": {"level": 1, "sort": 6, "pattern": P_TB, "table": KEHADIRAN,
             "q": "Bidang dengan jumlah pegawai yang tidak hadir paling banyak adalah…",
             "options": ["Umum", "Keuangan", "Perencanaan", "Pelayanan", "Umum dan Keuangan sama banyak"], "key": 3,
             "explanation": "Tidak hadir = diundang − hadir: Umum 4, Keuangan 5, Perencanaan 3, Pelayanan 10. Terbanyak Pelayanan."},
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
