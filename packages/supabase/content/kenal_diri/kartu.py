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
                    ngobrol("Momen mana hari ini yang ingin kamu simpan?", "Apa yang membuatnya berarti?"),
                    ngobrol("Apa yang paling banyak menghabiskan tenagamu hari ini?", "Sepadan atau tidak?"),
                    ngobrol("Kapan hari ini kamu merasa paling jadi diri sendiri?", "Sedang bersama siapa, atau sendirian?"),
                    ngobrol("Apa yang hari ini berjalan lebih baik daripada yang kamu kira?"),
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
                    ngobrol("Apa yang sedang kamu khawatirkan?", "Bagian mana yang bisa kamu atur, dan bagian mana yang tidak?"),
                    ngobrol("Kapan terakhir kali kamu bilang \"tidak apa-apa\" padahal tidak?", "Apa yang sebenarnya terjadi?"),
                    ngobrol("Apa yang bikin kamu kesal minggu ini?", "Batas apa yang sepertinya dilanggar?"),
                    tantangan("Tulis tiga kalimat yang diawali \"Aku capek karena...\" Tidak perlu diperbaiki, cukup ditulis."),
                    ngobrol("Apa yang sedang kamu rindukan?", "Bentuk kecilnya apa yang bisa kamu dapat minggu ini?"),
                    ngobrol("Kalau sahabatmu merasakan yang kamu rasakan sekarang, apa yang akan kamu katakan kepadanya?", "Coba katakan itu ke dirimu."),
                    ngobrol("Apa yang belakangan membuatmu iri?", "Keinginan apa yang ada di baliknya?"),
                    ngobrol("Kapan terakhir kali kamu tertawa sampai sakit perut?", "Apa yang lucu waktu itu?"),
                    ngobrol("Kalau hari terasa terlalu berat, siapa yang bisa kamu hubungi?", "Simpan namanya. Minta bantuan psikolog juga langkah yang baik."),
                ],
            },
            {
                "slug": "lepas-dan-istirahat", "name": "Lepas & Istirahat", "description": "Tutup hari tanpa membawa semuanya ke kasur.", "icon": "🌌",
                "cards": [
                    tantangan("Tulis semua yang harus kamu ingat besok. Setelah tertulis, kepalamu boleh berhenti mengingatnya."),
                    ngobrol("Apa tiga hal yang kamu syukuri hari ini?", "Yang ketiga harus sangat kecil."),
                    ngobrol("Apa yang boleh kamu maafkan dari dirimu hari ini?"),
                    tantangan("Tarik napas empat hitungan, embuskan enam hitungan. Ulangi lima kali, pelan-pelan saja."),
                    ngobrol("Apa yang sebenarnya sudah cukup, tetapi masih kamu anggap kurang?"),
                    ngobrol("Apa satu hal yang bisa kamu lepaskan malam ini?", "Apa yang terjadi kalau kamu benar-benar melepaskannya?"),
                    ngobrol("Istirahat seperti apa yang paling kamu butuhkan sekarang: tidur, sepi, bergerak, atau ditemani?"),
                    ngobrol("Apa yang kamu tunggu dari besok, sekecil apa pun?"),
                    tantangan("Taruh HP di tempat yang tidak terjangkau dari kasur malam ini. Besok pagi, ingat apa bedanya."),
                    ngobrol("Kalau hari ini punya satu pelajaran, apa bunyinya?", "Tulis dalam satu kalimat, lalu tutup harinya."),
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
                    ngobrol("Kapan terakhir kali kamu bangga pada pilihanmu sendiri?", "Nilai apa yang kamu bela waktu itu?"),
                    ngobrol("Sifat apa yang paling kamu hargai pada orang lain?", "Seberapa sering kamu menunjukkannya sendiri?"),
                    ngobrol("Apa yang bikin kamu marah saat melihatnya terjadi pada orang lain?"),
                    ngobrol("Kalau uang bukan masalah selama setahun, apa yang tetap akan kamu kerjakan?"),
                    tantangan("Tulis lima hal yang penting buatmu, lalu coret dua. Tiga yang tersisa apa?"),
                    ngobrol("Janji apa kepada diri sendiri yang selalu kamu tepati?", "Janji mana yang paling sering kamu ingkari?"),
                    ngobrol("Pendapat apa yang kamu pegang, padahal orang di sekitarmu tidak setuju?", "Dari mana asalnya?"),
                    ngobrol("Kapan kamu merasa hidupmu sejalan dengan yang kamu percaya?", "Kapan terasa jauh?"),
                    ngobrol("Kalau orang mengingatmu lewat satu hal saja, kamu ingin itu apa?"),
                ],
            },
            {
                "slug": "polaku", "name": "Polaku", "description": "Kebiasaan yang berjalan tanpa disadari.", "icon": "🧶",
                "cards": [
                    ngobrol("Apa yang biasanya kamu lakukan saat sedang menghindari sesuatu?", "Sekarang sedang menghindari apa?"),
                    ngobrol("Pada jam berapa kamu paling jernih berpikir?", "Dipakai untuk apa jam itu selama ini?"),
                    ngobrol("Kebiasaan apa yang dulu menolongmu, tetapi sekarang malah menghambat?"),
                    ngobrol("Pujian seperti apa yang susah kamu terima?", "Kira-kira kenapa?"),
                    ngobrol("Kapan kamu cenderung bilang \"ya\" padahal ingin bilang \"tidak\"?", "Kalimat menolak yang enak kamu ucapkan seperti apa?"),
                    ngobrol("Apa tanda pertama bahwa kamu mulai kelelahan?", "Siapa yang biasanya lebih dulu menyadarinya?"),
                    tantangan("Buka catatan waktu layar di HP-mu. Apa yang mengejutkanmu, dan apa yang ingin kamu tukar?"),
                    ngobrol("Saat ada masalah dengan orang, kamu cenderung bicara, diam, atau pergi?", "Kapan cara itu berhasil?"),
                    ngobrol("Hal apa yang selalu kamu mulai, tetapi jarang selesai?", "Mau dilanjutkan, atau boleh dihentikan dengan sadar?"),
                    ngobrol("Apa satu kebiasaan kecil yang membuat harimu hampir selalu lebih baik?"),
                ],
            },
            {
                "slug": "ceritaku", "name": "Ceritaku", "description": "Dari mana kamu datang, dan apa yang kamu bawa.", "icon": "📷",
                "cards": [
                    ngobrol("Waktu kecil, kamu paling betah melakukan apa?", "Di mana jejaknya dalam hidupmu sekarang?"),
                    ngobrol("Siapa yang paling memengaruhi cara berpikirmu?", "Apa yang kamu ambil darinya, dan apa yang tidak?"),
                    ngobrol("Keputusan apa yang mengubah arah hidupmu?", "Waktu itu kamu tahu atau tidak?"),
                    ngobrol("Sebutan apa tentang dirimu yang sejak lama kamu percaya, misalnya \"si pemalu\"?", "Masih benarkah sekarang?"),
                    ngobrol("Hal sulit apa yang pernah kamu lewati, dan sekarang bisa kamu ceritakan dengan tenang?", "Apa yang menolongmu waktu itu?"),
                    tantangan("Cari satu foto lamamu di HP. Tulis satu kalimat untuk orang di foto itu."),
                    ngobrol("Kegagalan mana yang belakangan kamu syukuri?", "Apa yang terbuka karenanya?"),
                    ngobrol("Apa yang dulu sangat penting buatmu, tetapi sekarang tidak lagi?"),
                    ngobrol("Bagian mana dari dirimu yang ingin lebih dikenal orang?", "Siapa yang aman untuk mulai tahu?"),
                    ngobrol("Kalau hidupmu sampai hari ini adalah buku, bab ini judulnya apa?", "Bab berikutnya?"),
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
                    ngobrol("Bagian mana dari pekerjaan atau kuliahmu yang membuatmu lupa waktu?", "Bisakah porsinya ditambah sedikit?"),
                    ngobrol("Apa yang orang lain sering minta bantuanmu?", "Kamu menikmatinya atau tidak?"),
                    ngobrol("Apa arti \"berhasil\" menurutmu, bukan menurut orang tua atau teman?"),
                    ngobrol("Kemampuan apa yang ingin kamu punya setahun lagi?", "Apa latihan paling kecilnya minggu ini?"),
                    ngobrol("Kapan terakhir kali kamu merasa pekerjaanmu berguna?", "Untuk siapa?"),
                    ngobrol("Kalau kamu tidak takut terlihat bodoh, apa yang akan kamu coba?"),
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
                    ngobrol("Hubungan mana yang ingin kamu rawat lebih baik tahun ini?", "Mulai dari hal kecil apa?"),
                    ngobrol("Apa yang orang terdekatmu perlu tahu, tetapi belum kamu katakan?", "Apa yang menahanmu?"),
                    ngobrol("Bagaimana biasanya kamu menunjukkan sayang?", "Apakah mereka menangkapnya?"),
                    ngobrol("Kepada siapa kamu ingin berterima kasih, tetapi belum sempat?"),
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
                    ngobrol("Apa yang harus kamu kurangi supaya hal penting punya tempat?"),
                    ngobrol("Apa hal terburuk yang masuk akal kalau kamu mencoba?", "Kalau itu terjadi, apa yang akan kamu lakukan?"),
                    ngobrol("Apa hal terbaik yang masuk akal kalau kamu mencoba?"),
                    ngobrol("Nasihat apa yang sering kamu berikan ke orang lain, tetapi jarang kamu jalani?"),
                    ngobrol("Apa yang akan disyukuri dirimu setahun lagi kalau kamu mulai sekarang?"),
                    ngobrol("Kalau hanya boleh punya satu tujuan sampai akhir bulan, kamu pilih apa?", "Apa yang boleh menunggu?"),
                    tantangan("Tulis surat tiga kalimat untuk dirimu enam bulan lagi. Pasang pengingat untuk membacanya."),
                    tantangan("Dari semua kartu yang sudah kamu jawab, pilih satu hal kecil untuk dilakukan besok. Tulis jamnya."),
                ],
            },
        ],
    },
]
