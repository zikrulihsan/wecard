"""Isi seri "Kenal Diri": pertanyaan refleksi untuk dimainkan sendirian.

"Kamu" adalah pemain itu sendiri. Jawabannya dipikirkan, ditulis, atau
diucapkan pelan; tidak ada yang menilai.

Pegangan menulis:
- Satu kartu satu pertanyaan yang jelas, bukan nasihat atau kutipan motivasi.
- Pertanyaan berat selalu disusul yang bisa dilakukan atau yang menenangkan.
- Tidak menggali trauma, tidak menyebut diagnosis, dan tidak menjanjikan
  kesembuhan. Ini bahan merenung, bukan pengganti bantuan psikolog.
"""

from seri import ngobrol, tantangan

EDITIONS = [
    {
        "slug": "tutup-hari",
        "name": "Tutup Hari",
        "theme": "violet",
        "mode": "ngobrol",
        "description": "Satu sampai tiga kartu sebelum tidur, untuk melihat lagi hari ini lalu melepaskannya. Cocok sambil menulis jurnal.",
        "sections": [
            {
                "slug": "hari-ini", "name": "Melihat Hari Ini", "description": "Sebelum besok datang, lihat dulu yang tadi.", "icon": "🌆",
                "cards": [
                    ngobrol("Kalau hari ini cuma boleh menyisakan satu foto, foto apa?", "Apa yang kelihatan di pinggir fotonya?"),
                    ngobrol("Apa yang paling banyak menghabiskan tenagamu hari ini?", "Sepadan atau tidak?"),
                    ngobrol("Kapan hari ini kamu berhenti memikirkan pendapat orang?", "Sedang apa kamu waktu itu?"),
                    ngobrol("Tadi pagi kamu menduga hari ini bakal seperti apa?", "Bagian mana yang meleset?"),
                    ngobrol("Percakapan mana hari ini yang masih terngiang?", "Apa yang sebenarnya ingin kamu katakan waktu itu?"),
                    ngobrol("Apa satu hal yang kamu tunda hari ini?", "Apa yang membuatnya terasa berat?"),
                    tantangan("Beri judul untuk hari ini, seperti judul bab di buku. Tulis di catatan HP-mu."),
                    ngobrol("Siapa yang membuat harimu sedikit lebih ringan?", "Sudah tahukah ia?"),
                    ngobrol("Kalau hari ini bisa diulang dari pukul 12 siang, apa yang kamu ubah?", "Apa yang tetap kamu biarkan?"),
                    ngobrol("Hal kecil apa yang kamu lakukan dengan baik hari ini, walaupun tidak ada yang melihat?"),
                ],
            },
            {
                "slug": "isi-hati", "name": "Isi Hati", "description": "Memberi nama pada yang sedang terasa.", "icon": "🌧️",
                "cards": [
                    ngobrol("Satu kata untuk perasaanmu sekarang. Apa?", "Di bagian tubuh mana kamu merasakannya?"),
                    ngobrol("Kekhawatiran apa yang paling suka muncul saat lampu sudah mati?", "Kira-kira besok siang masih sebesar itu?"),
                    ngobrol("Kapan terakhir kali kamu bilang \"tidak apa-apa\" padahal tidak?", "Apa yang sebenarnya terjadi?"),
                    ngobrol("Apa yang bikin kamu kesal minggu ini?", "Batas apa yang sepertinya dilanggar?"),
                    tantangan("Tulis tiga kalimat yang diawali \"Aku capek karena...\" Tidak perlu diperbaiki, cukup ditulis."),
                    ngobrol("Apa yang sedang kamu rindukan?", "Bentuk kecilnya apa yang bisa kamu dapat minggu ini?"),
                    ngobrol("Kalau sahabatmu merasakan yang kamu rasakan sekarang, apa yang akan kamu katakan kepadanya?", "Coba katakan itu ke dirimu."),
                    ngobrol("Apa yang belakangan membuatmu iri?", "Keinginan apa yang ada di baliknya?"),
                    ngobrol("Pesan, video, atau kejadian apa yang terakhir membuatmu tertawa sendirian?", "Ceritakan ke satu orang besok."),
                    ngobrol("Kalau hari terasa terlalu berat, siapa yang bisa kamu hubungi?", "Simpan namanya. Minta bantuan psikolog juga langkah yang baik."),
                ],
            },
            {
                "slug": "lepas-dan-istirahat", "name": "Lepas & Istirahat", "description": "Tutup hari tanpa membawa semuanya ke kasur.", "icon": "🌌",
                "cards": [
                    tantangan("Tulis semua yang harus kamu ingat besok. Setelah tertulis, kepalamu boleh berhenti mengingatnya."),
                    tantangan("Sebutkan tiga hal yang hari ini berjalan biasa saja: tidak rusak, tidak hilang, tidak terlambat."),
                    ngobrol("Kalau temanmu melakukan kesalahan yang kamu buat hari ini, berapa menit kamu akan kesal kepadanya?", "Beri dirimu waktu yang sama, lalu selesai."),
                    tantangan("Tarik napas empat hitungan, embuskan enam hitungan. Ulangi lima kali, pelan-pelan saja."),
                    ngobrol("Barang apa di kamarmu yang dulu sangat kamu idamkan, dan sekarang terasa biasa?", "Dulu berapa lama kamu menunggunya?"),
                    ngobrol("Kalau kepalamu punya tab seperti di HP, tab apa yang masih terbuka malam ini?", "Pilih satu yang boleh ditutup sampai besok."),
                    ngobrol("Istirahat seperti apa yang paling kamu butuhkan sekarang: tidur, sepi, bergerak, atau ditemani?"),
                    tantangan("Siapkan satu hal kecil yang akan menyenangkan dirimu besok pagi: baju, gelas, atau catatan. Lakukan sekarang."),
                    tantangan("Taruh HP di tempat yang tidak terjangkau dari kasur malam ini. Besok pagi, ingat apa bedanya."),
                    ngobrol("Kalau bisa mengirim satu kalimat ke dirimu tadi pagi, apa isinya?", "Setelah itu, tutup harinya."),
                ],
            },
        ],
    },
    {
        "slug": "siapa-aku",
        "name": "Siapa Aku",
        "theme": "emerald",
        "mode": "ngobrol",
        "description": "Tentang yang kamu pegang, kebiasaan yang membentukmu, dan cerita yang selama ini kamu percaya soal dirimu.",
        "sections": [
            {
                "slug": "yang-kupegang", "name": "Yang Kupegang", "description": "Hal yang tidak ingin kamu tukar.", "icon": "⚓",
                "cards": [
                    ngobrol("Hal apa yang tetap kamu lakukan walaupun tidak ada yang memuji?", "Apa yang membuatmu terus melakukannya?"),
                    ngobrol("Pilihanmu yang mana yang dulu dipertanyakan orang, tetapi tetap kamu ambil?", "Kalau diulang, masih sama?"),
                    ngobrol("Sifat apa yang paling kamu hargai pada orang lain?", "Seberapa sering kamu menunjukkannya sendiri?"),
                    ngobrol("Apa yang bikin kamu marah saat melihatnya terjadi pada orang lain?"),
                    ngobrol("Tabunganmu cukup untuk setahun tanpa bekerja. Selasa pukul sepuluh pagi, kamu sedang apa?"),
                    tantangan("Tulis lima hal yang penting buatmu, lalu coret dua. Tiga yang tersisa apa?"),
                    ngobrol("Janji apa kepada diri sendiri yang selalu kamu tepati?", "Janji mana yang paling sering kamu ingkari?"),
                    ngobrol("Pendapat apa yang kamu pegang, padahal orang di sekitarmu tidak setuju?", "Dari mana asalnya?"),
                    ngobrol("Uang terakhir yang kamu keluarkan tanpa menyesal dipakai untuk apa?", "Apa yang penting buatmu di balik itu?"),
                    ngobrol("Kalau teman-temanmu membicarakanmu saat kamu tidak ada, cerita apa yang kamu harap keluar?", "Cerita apa yang mungkin benar-benar keluar?"),
                ],
            },
            {
                "slug": "polaku", "name": "Polaku", "description": "Kebiasaan yang berjalan tanpa disadari.", "icon": "🧶",
                "cards": [
                    ngobrol("Apa yang biasanya kamu lakukan saat sedang menghindari sesuatu?", "Sekarang sedang menghindari apa?"),
                    ngobrol("Pada jam berapa kamu paling jernih berpikir?", "Dipakai untuk apa jam itu selama ini?"),
                    ngobrol("Kebiasaan apa yang masih kamu lakukan, padahal alasannya sudah tidak ada?", "Dulu gunanya apa?"),
                    ngobrol("Pujian seperti apa yang susah kamu terima?", "Kira-kira kenapa?"),
                    ngobrol("Kapan kamu cenderung bilang \"ya\" padahal ingin bilang \"tidak\"?", "Kalimat menolak yang enak kamu ucapkan seperti apa?"),
                    ngobrol("Apa tanda pertama bahwa kamu mulai kelelahan?", "Siapa yang biasanya lebih dulu menyadarinya?"),
                    tantangan("Buka catatan waktu layar di HP-mu. Apa yang mengejutkanmu, dan apa yang ingin kamu tukar?"),
                    ngobrol("Saat ada masalah dengan orang, kamu cenderung bicara, diam, atau pergi?", "Kapan cara itu berhasil?"),
                    ngobrol("Hal apa yang selalu kamu mulai, tetapi jarang selesai?", "Mau dilanjutkan, atau boleh dihentikan dengan sadar?"),
                    ngobrol("Kalau pagimu berantakan, apa yang biasanya terlewat?", "Berapa menit sebenarnya yang dibutuhkan untuk itu?"),
                ],
            },
            {
                "slug": "ceritaku", "name": "Ceritaku", "description": "Dari mana kamu datang, dan apa yang kamu bawa.", "icon": "📷",
                "cards": [
                    ngobrol("Waktu kecil, kamu paling betah melakukan apa?", "Di mana jejaknya dalam hidupmu sekarang?"),
                    ngobrol("Kalimat siapa yang tanpa sadar sering kamu ulangi ke orang lain?", "Kamu masih setuju dengan isinya?"),
                    ngobrol("Kebetulan kecil apa yang ternyata membelokkan hidupmu, misalnya ikut teman ke suatu acara?", "Kalau hari itu kamu di rumah saja, sekarang kamu di mana?"),
                    ngobrol("Sebutan apa tentang dirimu yang sejak lama kamu percaya, misalnya \"si pemalu\"?", "Masih benarkah sekarang?"),
                    ngobrol("Masalah apa yang dulu membuatmu susah tidur, dan sekarang jarang kamu ingat?", "Kapan kira-kira ia mulai mengecil?"),
                    tantangan("Cari satu foto lamamu di HP. Tulis satu kalimat untuk orang di foto itu."),
                    ngobrol("Penolakan mana yang dulu membuatmu sedih, tetapi sekarang malah membuatmu lega?", "Kalau waktu itu diterima, kamu sedang apa sekarang?"),
                    ngobrol("Barang apa yang dulu kamu jaga mati-matian, dan sekarang entah di mana?", "Apa yang sekarang menggantikan tempatnya?"),
                    ngobrol("Apa yang sering salah ditebak orang tentang kamu?", "Siapa yang pernah menebak dengan benar?"),
                    ngobrol("Kalau hidupmu film dan dijeda tepat sekarang, penonton sedang tegang, tertawa, atau mengantuk?", "Adegan berikutnya apa?"),
                ],
            },
        ],
    },
    {
        "slug": "arah",
        "name": "Mau ke Mana",
        "theme": "sky",
        "mode": "ngobrol",
        "description": "Untuk saat bingung soal kerja, hubungan, atau langkah berikutnya. Tiap bagian ditutup dengan satu langkah kecil.",
        "sections": [
            {
                "slug": "kerja-dan-karya", "name": "Kerja & Karya", "description": "Yang dikerjakan tiap hari, dan alasannya.", "icon": "🛠️",
                "cards": [
                    ngobrol("Kapan terakhir kali kamu lupa makan karena asyik mengerjakan sesuatu?", "Apa yang kamu kerjakan waktu itu?"),
                    ngobrol("Apa yang orang lain sering minta bantuanmu?", "Kamu menikmatinya atau tidak?"),
                    ngobrol("Kalau tidak boleh diceritakan ke siapa pun, pencapaian apa yang masih kamu inginkan?"),
                    ngobrol("Kemampuan siapa yang membuatmu berpikir, \"Enak, ya, bisa begitu\"?", "Bagian mana yang bisa kamu coba 15 menit minggu ini?"),
                    ngobrol("Kapan terakhir kali kamu merasa pekerjaanmu berguna?", "Untuk siapa?"),
                    ngobrol("Apa yang sudah lama tersimpan di draf, keranjang, atau catatanmu, tetapi belum berani kamu mulai?", "Apa hal paling memalukan yang mungkin terjadi?"),
                    ngobrol("Apa yang kamu bandingkan dengan orang lain belakangan ini?", "Apa yang tidak kamu lihat dari hidup mereka?"),
                    ngobrol("Pekerjaan seperti apa yang tidak ingin kamu jalani sepuluh tahun lagi?"),
                    ngobrol("Apa yang sudah kamu capai, tetapi belum sempat kamu rayakan?", "Rayakan dengan apa?"),
                    tantangan("Pilih satu tugas yang sudah lama tertunda. Kerjakan lima menit pertama sekarang."),
                ],
            },
            {
                "slug": "orang-orangku", "name": "Orang-orangku", "description": "Siapa yang ingin kamu jaga tetap dekat.", "icon": "🫶",
                "cards": [
                    ngobrol("Bersama siapa kamu tidak perlu berpura-pura?", "Kapan terakhir kali kalian bertemu?"),
                    ngobrol("Chat siapa yang makin turun di daftarmu, padahal kamu tidak mau kehilangan orangnya?", "Cari satu foto lama kalian, lalu kirimkan."),
                    ngobrol("Apa yang orang terdekatmu perlu tahu, tetapi belum kamu katakan?", "Apa yang menahanmu?"),
                    ngobrol("Kapan terakhir kali kamu menunjukkan sayang tanpa bilang apa-apa?", "Kira-kira ia sadar atau tidak?"),
                    ngobrol("Siapa yang pernah menolongmu dan mungkin sudah lupa, tetapi kamu belum?", "Tulis satu kalimat untuknya."),
                    ngobrol("Hubungan mana yang membuatmu lebih sering lelah daripada senang?", "Batas kecil apa yang bisa kamu buat?"),
                    ngobrol("Kapan terakhir kali kamu meminta bantuan?", "Bagaimana rasanya?"),
                    ngobrol("Teman seperti apa kamu setahun belakangan?", "Teman seperti apa yang ingin kamu jadi?"),
                    ngobrol("Adakah maaf yang ingin kamu ucapkan?", "Kalau belum siap, tulis dulu tanpa dikirim."),
                    tantangan("Kirim satu pesan pendek ke orang yang tadi terlintas. Tidak perlu alasan khusus."),
                ],
            },
            {
                "slug": "langkah-berikutnya", "name": "Langkah Berikutnya", "description": "Dari bingung menjadi satu hal yang bisa dicoba.", "icon": "👣",
                "cards": [
                    ngobrol("Keputusan apa yang sedang kamu tunda?", "Informasi apa yang sebenarnya masih kurang?"),
                    ngobrol("Hari biasa yang kamu inginkan tiga tahun lagi seperti apa, dari bangun sampai tidur?"),
                    ngobrol("Buka kalendermu minggu ini. Acara mana yang kalau batal malah membuatmu lega?", "Bisakah yang seperti itu dikurangi?"),
                    ngobrol("Apa hal terburuk yang masuk akal kalau kamu mencoba?", "Kalau itu terjadi, apa yang akan kamu lakukan?"),
                    ngobrol("Kamu mencoba, dan ternyata berhasil. Siapa orang pertama yang kamu telepon?", "Kalimat pertamamu apa?"),
                    ngobrol("Nasihat apa yang sering kamu berikan ke orang lain, tetapi jarang kamu jalani?"),
                    ngobrol("Setahun lagi kamu membuka galeri HP. Foto apa yang kamu harap ada di sana?", "Apa yang perlu terjadi bulan ini supaya foto itu ada?"),
                    ngobrol("Kalau sampai akhir bulan cuma satu urusan yang boleh selesai, mana yang paling melegakan?", "Mana yang ternyata boleh menunggu?"),
                    tantangan("Tulis surat tiga kalimat untuk dirimu enam bulan lagi. Pasang pengingat untuk membacanya."),
                    tantangan("Dari semua kartu yang sudah kamu jawab, pilih satu hal kecil untuk dilakukan besok. Tulis jamnya."),
                ],
            },
        ],
    },
]
