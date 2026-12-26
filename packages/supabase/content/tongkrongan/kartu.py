"""Isi seri "Nongkrong Seru": permainan ringan untuk ramai-ramai.

Tiap edisi satu cara main, dan tiap bagiannya satu tema (kuliner, grup chat,
liburan), bukan tingkatan. Jadi orang memilih tema yang cocok dengan
tongkrongannya, dan boleh mulai dari mana saja.

Pegangan menulis:
- Tidak ada kartu soal minuman keras, badan orang, atau hal seksual, dan tidak
  ada hukuman yang mempermalukan atau berbahaya.
- Kartu "siapa yang paling" menunjuk kebiasaan lucu, bukan aib.
- Pernyataan debat selalu receh: bukan agama, politik, suku, atau tim bola.
- Tebakan dan fakta hanya yang sudah pasti.
"""

from seri import benar_salah, debat, ngobrol, tantangan, tebak

KULINER = "Makanan apakah aku?"
TEMPAT = "Tempat di Indonesia apakah aku?"
BENDA = "Benda apakah aku?"


def tunjuk(text, follow_up):
    return ngobrol(f"Hitung sampai tiga, lalu tunjuk bareng: siapa yang paling {text}?", follow_up)


EDITIONS = [
    {
        "slug": "tebak-tebakan",
        "name": "Tebak-tebakan",
        "theme": "teal",
        "mode": "kuis",
        "description": "Buka petunjuk satu per satu, yang paling cepat menebak menang. Temanya kuliner, tempat, benda di rumah, dan mitos.",
        "sections": [
            {
                "slug": "kuliner", "name": "Kuliner Nusantara", "description": "Jangan dimainkan saat lapar.", "icon": "🍛",
                "cards": [
                    tebak(1, KULINER, ["Aku berbumbu gelap dan pedas.", "Aku dimasak lama dengan santan sampai kering.", "Aku berasal dari Minangkabau."], "Rendang"),
                    tebak(1, KULINER, ["Aku terbuat dari ikan dan sagu.", "Kapal selam adalah salah satu bentukku.", "Aku disiram cuko dan identik dengan Palembang."], "Pempek"),
                    tebak(1, KULINER, ["Namaku singkatan.", "Aku kenyal dan berbumbu kacang.", "Aku terbuat dari aci dan dimakan dengan ditusuk."], "Cilok", "Cilok berarti aci dicolok."),
                    tebak(2, KULINER, ["Rasaku cenderung manis.", "Bahan utamaku nangka muda.", "Aku identik dengan Yogyakarta."], "Gudeg"),
                    tebak(2, KULINER, ["Kuahku hitam.", "Warnaku berasal dari kluwek.", "Aku sup daging khas Jawa Timur."], "Rawon"),
                    tebak(2, KULINER, ["Aku bulat dan hijau.", "Badanku ditaburi kelapa parut.", "Kalau digigit, gula merahku meletus di mulut."], "Klepon"),
                    tebak(2, KULINER, ["Aku manis dan dingin.", "Pisangku dibungkus adonan hijau.", "Aku berasal dari Makassar."], "Es pisang ijo"),
                    tebak(3, KULINER, ["Kuahku kental berbumbu kacang tanah.", "Isiku daging dan jeroan sapi.", "Aku sering dimakan dengan ketupat atau buras di Makassar."], "Coto Makassar"),
                    tebak(3, KULINER, ["Aku lengket seperti lem.", "Aku terbuat dari sagu.", "Orang Papua dan Maluku memakanku dengan ikan kuah kuning."], "Papeda"),
                    tebak(3, KULINER, ["Bahanku beras ketan dan telur.", "Aku dimasak dengan wajan yang dibalik menghadap arang.", "Aku makanan khas Betawi."], "Kerak telor"),
                ],
            },
            {
                "slug": "keliling-indonesia", "name": "Keliling Indonesia", "description": "Siapa yang paling sering jalan-jalan?", "icon": "🗺️",
                "cards": [
                    tebak(1, TEMPAT, ["Aku berdiri di ibu kota.", "Pelataranku sering dipakai jalan-jalan.", "Puncakku berbentuk api berlapis emas."], "Monas"),
                    tebak(1, TEMPAT, ["Aku dibangun dari batu, lebih dari seribu tahun lalu.", "Aku candi Buddha.", "Letakku di Magelang, Jawa Tengah."], "Candi Borobudur"),
                    tebak(1, TEMPAT, ["Aku nama jalan.", "Orang berfoto dengan papan namaku.", "Aku pusat belanja dan jalan kaki di Yogyakarta."], "Malioboro"),
                    tebak(2, TEMPAT, ["Aku danau yang sangat besar.", "Aku terbentuk dari letusan gunung api purba.", "Pulau Samosir ada di tengahku."], "Danau Toba"),
                    tebak(2, TEMPAT, ["Orang bangun tengah malam untuk melihat matahari terbit dariku.", "Lautan pasir mengelilingiku.", "Suku Tengger tinggal di sekitarku."], "Gunung Bromo"),
                    tebak(2, TEMPAT, ["Aku kepulauan di ujung barat Papua.", "Penyelam dari seluruh dunia datang kepadaku.", "Dalam namaku ada angka empat."], "Raja Ampat"),
                    tebak(2, TEMPAT, ["Aku pulau di Nusa Tenggara Timur.", "Aku bagian dari taman nasional.", "Kadal terbesar di dunia tinggal di sini."], "Pulau Komodo"),
                    tebak(3, TEMPAT, ["Aku menunjukkan waktu.", "Atapku bergaya Minangkabau.", "Aku ikon kota Bukittinggi."], "Jam Gadang"),
                    tebak(3, TEMPAT, ["Aku menghubungkan dua sisi kota.", "Aku melintas di atas Sungai Musi.", "Aku ikon Palembang."], "Jembatan Ampera"),
                    tebak(3, TEMPAT, ["Aku daerah pegunungan di Sulawesi Selatan.", "Rumah adatku bernama tongkonan.", "Kopiku terkenal sampai luar negeri."], "Tana Toraja"),
                ],
            },
            {
                "slug": "benda-di-rumah", "name": "Benda di Rumah", "description": "Dilihat tiap hari, tetapi tetap bikin bingung.", "icon": "🔌",
                "cards": [
                    tebak(1, BENDA, ["Aku sering dipinjam dan jarang kembali.", "Semua orang mencariku saat angkanya merah.", "Tanpaku, HP-mu mati."], "Charger HP"),
                    tebak(1, BENDA, ["Aku selalu berdua.", "Aku sering tertukar di depan masjid.", "Bunyiku ceplak-ceplok."], "Sandal jepit"),
                    tebak(1, BENDA, ["Aku dibuka saat orang lain menutup jendela.", "Aku sering tertinggal di tempat makan.", "Aku dipakai saat hujan."], "Payung"),
                    tebak(2, BENDA, ["Orang membukaku, menatap isiku, lalu menutupku lagi.", "Lampuku menyala kalau aku dibuka.", "Badanku selalu dingin."], "Kulkas"),
                    tebak(2, BENDA, ["Aku sering hilang padahal tidak pernah keluar rumah.", "Biasanya aku terselip di sofa.", "Aku mengganti saluran dari jauh."], "Remote TV"),
                    tebak(2, BENDA, ["Yang menghabiskanku sering pura-pura tidak tahu.", "Mengangkatku butuh tenaga.", "Isiku 19 liter."], "Galon air"),
                    tebak(2, BENDA, ["Aku meniru semua gerakanmu.", "Aku tidak pernah bicara.", "Kamu menatapku sebelum berangkat."], "Cermin"),
                    tebak(3, BENDA, ["Aku bukan makanan, tetapi tamu sering memintaku.", "Aku harus ditulis tepat, besar dan kecilnya.", "Tanpaku, kuotamu cepat habis."], "Kata sandi Wi-Fi"),
                    tebak(3, BENDA, ["Aku tahu berapa tahun umurmu di rumah ini.", "Aku tergantung di dinding dan makin tipis.", "Tiap bulan satu lembarku dibuka."], "Kalender dinding"),
                    tebak(3, BENDA, ["Aku punya gigi, tetapi tidak makan.", "Bentukku pipih.", "Aku merapikan rambutmu."], "Sisir"),
                ],
            },
            {
                "slug": "mitos-atau-fakta", "name": "Mitos atau Fakta", "description": "Pilih dulu, baru cari alasan.", "icon": "🧪",
                "cards": [
                    benar_salah(1, "Gurita punya tiga jantung.", True, "Dua memompa darah ke insang, satu ke seluruh tubuh."),
                    benar_salah(1, "Petir tidak pernah menyambar tempat yang sama dua kali.", False, "Bisa, bahkan sering. Gedung tinggi tersambar berkali-kali dalam setahun."),
                    benar_salah(2, "Manusia hanya memakai 10 persen otaknya.", False, "Pemindaian menunjukkan hampir semua bagian otak bekerja, termasuk saat tidur."),
                    benar_salah(2, "Kelelawar itu buta.", False, "Kelelawar bisa melihat. Banyak jenisnya juga memakai pantulan suara untuk mencari jalan."),
                    benar_salah(2, "Permen karet yang tertelan akan mengendap di perut selama tujuh tahun.", False, "Memang tidak tercerna sepenuhnya, tetapi biasanya keluar dalam beberapa hari."),
                    benar_salah(2, "Madu yang tersimpan rapat bisa bertahan sangat lama tanpa basi.", True, "Kadar airnya rendah dan sifatnya asam, jadi kuman sulit tumbuh."),
                    benar_salah(3, "Dari Bulan, Tembok Besar Tiongkok terlihat jelas dengan mata telanjang.", False, "Temboknya terlalu sempit untuk terlihat dari jarak sejauh itu."),
                    benar_salah(3, "Menurut ilmu tumbuhan, pisang termasuk buah beri.", True, "Beri dalam ilmu tumbuhan adalah buah berdaging yang tumbuh dari satu bakal buah. Stroberi justru tidak termasuk."),
                    benar_salah(3, "Ingatan ikan mas cuma tiga detik.", False, "Percobaan menunjukkan ikan mas bisa mengingat hal yang dilatihkan sampai berbulan-bulan."),
                    benar_salah(4, "Di Venus, satu putaran planetnya lebih lama daripada satu tahunnya.", True, "Venus berputar sekali dalam sekitar 243 hari Bumi, sedangkan mengelilingi Matahari sekitar 225 hari."),
                ],
            },
        ],
    },
    {
        "slug": "siapa-paling",
        "name": "Siapa yang Paling...",
        "theme": "pink",
        "mode": "ngobrol",
        "description": "Hitung sampai tiga, tunjuk bareng, lalu yang terpilih boleh membela diri. Temanya makan, grup chat, duit, dan liburan.",
        "sections": [
            {
                "slug": "soal-makan", "name": "Soal Makan", "description": "Dari yang lama memilih sampai yang minta sesuap.", "icon": "🍜",
                "cards": [
                    tunjuk("sering menyesal setelah melihat pesanan orang lain", "Pesanan siapa yang biasanya ia incar?"),
                    tunjuk("sering bilang \"terserah\", lalu menolak semua usulan", "Yang terpilih sebut tiga tempat sekarang juga."),
                    tunjuk("mungkin bilang tidak lapar, lalu minta sesuap", "Kejadian terakhirnya kapan?"),
                    tunjuk("yakin kuat pedas, lalu minum tiga gelas", "Sambal apa yang akhirnya mengalahkannya?"),
                    tunjuk("mungkin menyuruh semua orang berhenti makan demi foto", "Berapa menit rekor terlamanya?"),
                    tunjuk("hafal tempat makan enak yang murah", "Minta satu rekomendasi sekarang."),
                    tunjuk("mungkin menghabiskan gorengan terakhir tanpa bertanya", "Ia merasa bersalah atau tidak?"),
                    tunjuk("mungkin memasak mi instan sampai gosong", "Masakan apa yang masih bisa kita percayakan kepadanya?"),
                    tunjuk("susah diajak mencoba makanan baru", "Apa yang sampai sekarang belum mau ia coba?"),
                    tunjuk("mungkin buka warung, lalu bangkrut karena teman-temannya makan gratis", "Siapa yang utangnya paling banyak?"),
                ],
            },
            {
                "slug": "grup-chat", "name": "Grup Chat", "description": "Yang aktif, yang mengintip, yang salah kirim.", "icon": "📱",
                "cards": [
                    tunjuk("mungkin membalas chat minggu lalu seolah baru masuk", "Kalimat pembukanya biasanya apa?"),
                    tunjuk("rajin membaca grup, tetapi tidak pernah muncul", "Ia punya sepuluh detik untuk membela diri."),
                    tunjuk("banyak mengirim stiker", "Tunjukkan stiker andalannya."),
                    tunjuk("sering mengirim pesan suara panjang", "Bisakah ia merangkum ceritanya dalam lima kata?"),
                    tunjuk("mungkin salah kirim pesan ke grup yang salah", "Pernah kejadian betulan?"),
                    tunjuk("rajin menghidupkan grup yang sepi", "Biasanya mulai dari topik apa?"),
                    tunjuk("sering bilang \"OTW\" padahal belum mandi", "Berapa menit sebenarnya?"),
                    tunjuk("banyak menyimpan foto kita yang jelek", "Boleh tunjukkan satu, kalau orangnya setuju."),
                    tunjuk("sering bertanya hal yang sudah dijawab di atas", "Apa pertanyaan terakhirnya?"),
                    tunjuk("cocok jadi admin grup", "Aturan pertamanya apa?"),
                ],
            },
            {
                "slug": "soal-duit", "name": "Soal Duit", "description": "Yang hemat, yang kalap, yang jadi bendahara.", "icon": "💸",
                "cards": [
                    tunjuk("jago menawar harga", "Praktikkan: tawar minuman orang di sebelahnya."),
                    tunjuk("sering kalap saat diskon tanggal kembar", "Barang apa yang belum pernah dipakai?"),
                    tunjuk("rapi mencatat patungan", "Masih ada yang belum bayar?"),
                    tunjuk("mungkin jadi bos, lalu tetap minta ditraktir", "Kita dapat posisi apa di kantornya?"),
                    tunjuk("sering bilang \"nanti aku ganti\"", "Sudah diganti belum?"),
                    tunjuk("mungkin repot mengembalikan uang seribu, tetapi lupa utang lima puluh ribu", "Utangnya ke siapa?"),
                    tunjuk("hafal semua promo dan kode voucher", "Bagi satu yang masih berlaku."),
                    tunjuk("royal ke teman, tetapi pelit ke diri sendiri", "Apa yang seharusnya ia beli untuk dirinya?"),
                    tunjuk("mungkin menang undian lalu lupa mengambil hadiahnya", "Hadiahnya kita apakan?"),
                    tunjuk("pantas memegang uang kas kita", "Siapa yang jangan sampai memegangnya?"),
                ],
            },
            {
                "slug": "liburan-bareng", "name": "Liburan Bareng", "description": "Bayangkan kita semua satu mobil selama enam jam.", "icon": "🧳",
                "cards": [
                    tunjuk("banyak membawa barang untuk pergi dua hari", "Barang apa yang tidak pernah terpakai?"),
                    tunjuk("mungkin ketinggalan kereta", "Kita tunggu atau tinggal?"),
                    tunjuk("dulu tertidur di perjalanan", "Siapa yang harus menemani sopir?"),
                    tunjuk("rajin menyusun jadwal per jam", "Siapa yang paling dulu merusaknya?"),
                    tunjuk("yakin tahu jalan, lalu menyasar", "Cerita menyasar terjauhnya?"),
                    tunjuk("sering minta difoto ulang", "Berapa kali sampai puas?"),
                    tunjuk("tenang waktu kita nyasar, karena sebenarnya tidak sadar", "Siapa yang biasanya sadar duluan?"),
                    tunjuk("pantas memegang musik di mobil", "Lagu pertamanya apa?"),
                    tunjuk("mungkin pulang liburan membawa nomor HP ibu warung", "Siapa kenalan paling tak terduganya?"),
                    tunjuk("semangat merencanakan, lalu batal ikut", "Kita kunci tanggalnya sekarang?"),
                ],
            },
        ],
    },
    {
        "slug": "debat-receh",
        "name": "Debat Receh",
        "theme": "orange",
        "mode": "berpendapat",
        "description": "Baca pernyataannya, balik kartu, lalu bela sisi yang kamu dapat walaupun tidak setuju. Temanya selalu receh.",
        "sections": [
            {
                "slug": "urusan-perut", "name": "Urusan Perut", "description": "Perdebatan yang tidak pernah selesai.", "icon": "🍳",
                "cards": [
                    debat("Bubur ayam harus diaduk."), debat("Mi instan kuah lebih enak daripada mi instan goreng."), debat("Nasi goreng buatan sendiri kalah dari nasi goreng abang gerobak."),
                    debat("Kerupuk itu wajib, bukan pelengkap."), debat("Sambal lebih penting daripada lauknya."), debat("Martabak manis yang asli cukup cokelat dan kacang."),
                    debat("Kalau sudah ada es teh, air putih tidak perlu dipesan."), debat("Sarapan tanpa nasi belum bisa disebut sarapan."), debat("Buah tidak boleh ada di dalam makanan asin."),
                    debat("Mengambil potongan terakhir tanpa bertanya itu tidak salah."),
                ],
            },
            {
                "slug": "hidup-sehari-hari", "name": "Hidup Sehari-hari", "description": "Kebiasaan kecil yang ternyata bikin ribut.", "icon": "🛏️",
                "cards": [
                    debat("Di hari libur, mandi sekali saja sudah cukup."), debat("Merapikan kasur itu sia-sia, nanti berantakan lagi."), debat("Datang 15 menit lebih awal sama mengganggunya dengan datang terlambat."),
                    debat("Alarm cukup satu."), debat("Hujan adalah alasan yang sah untuk batal datang."), debat("Senin pagi lebih enak daripada Minggu malam."),
                    debat("Kucing yang punya rumah, manusia cuma menumpang."), debat("Kado terbaik adalah uang."), debat("Menyetrika baju itu kebiasaan yang bisa dihapus."),
                    debat("Tidur siang harus masuk jam kerja."),
                ],
            },
            {
                "slug": "hp-dan-internet", "name": "HP & Internet", "description": "Centang biru, spoiler, dan foto profil.", "icon": "🌐",
                "cards": [
                    debat("Pesan suara lebih sopan daripada chat panjang."), debat("Mematikan centang biru itu mencurigakan."), debat("Menelepon tanpa bertanya dulu itu tidak sopan."),
                    debat("Boleh membocorkan akhir film yang sudah tayang lebih dari setahun."), debat("HP yang berbunyi saat makan bareng boleh diangkat siapa saja."), debat("Menonton film paling enak dengan kecepatan 1,5 kali."),
                    debat("Membalas chat dengan satu huruf \"y\" itu tanda marah."), debat("Foto KTP lebih jujur daripada foto profil."), debat("Grup keluarga lebih seru daripada grup teman."),
                    debat("Teman yang tidak menyukai unggahanmu perlu ditegur."),
                ],
            },
            {
                "slug": "aturan-nongkrong", "name": "Aturan Nongkrong", "description": "Kesepakatan yang belum pernah disepakati.", "icon": "🪑",
                "cards": [
                    debat("Yang mengajak harus yang membayar."), debat("Patungan harus dibagi rata, berapa pun yang dipesan."), debat("Yang datang paling telat wajib membelikan camilan."),
                    debat("Yang rumahnya selalu dipakai nongkrong tidak perlu ikut patungan."), debat("Kalau anggota grup lebih dari lima, rencananya pasti gagal."), debat("Boleh pulang duluan tanpa memberi alasan."),
                    debat("Membawa teman baru harus izin dulu ke semua orang."), debat("Rencana mendadak selalu lebih seru daripada yang disusun sebulan."), debat("Kursi yang ditinggal ke toilet boleh diambil orang."),
                    debat("Obrolan terbaik selalu terjadi di parkiran saat mau pulang."),
                ],
            },
        ],
    },
    {
        "slug": "tantangan-meja",
        "name": "Tantangan Meja",
        "theme": "amber",
        "mode": "tantangan",
        "description": "Tantangan pendek yang bisa dilakukan sambil duduk, tanpa alat. Temanya akting, suara, kata, dan kekompakan.",
        "sections": [
            {
                "slug": "akting-dadakan", "name": "Akting Dadakan", "description": "Tanpa naskah dan tanpa malu.", "icon": "🎬",
                "cards": [
                    tantangan("Jadilah pembawa berita yang melaporkan apa yang sedang terjadi di meja ini. 20 detik."), tantangan("Tolak ajakan nongkrong dengan alasan paling mustahil, tetapi tetap meyakinkan."),
                    tantangan("Jual benda terdekat seolah itu barang terakhir di dunia. Ada yang mau beli?"), tantangan("Berpidatolah menerima penghargaan \"Orang Paling Sering Telat\"."),
                    tantangan("Peragakan orang yang pura-pura tahu lagunya di konser. Tanpa suara."), tantangan("Jadilah pemandu wisata yang menjelaskan sejarah gelas di depanmu."),
                    tantangan("Peragakan orang yang bilang \"aku sudah di jalan\" padahal masih di kasur. Tanpa suara, 20 detik."), tantangan("Tirukan cara seseorang di meja ini tertawa. Yang lain menebak siapa. Orangnya boleh membalas."),
                    tantangan("Bersama orang di sebelahmu, peragakan dua orang yang berebut membayar tagihan."), tantangan("Ceritakan dongeng Kancil dalam 30 detik dengan gaya komentator bola."),
                ],
            },
            {
                "slug": "suara-dan-lagu", "name": "Suara & Lagu", "description": "Suara fals justru diutamakan.", "icon": "🎤",
                "cards": [
                    tantangan("Senandungkan satu lagu tanpa kata. Yang menebak lebih dulu mengambil kartu berikutnya."), tantangan("Nyanyikan \"Balonku\" dengan gaya lagu sedih."),
                    tantangan("Tirukan suara motor yang susah dinyalakan sampai akhirnya menyala. Yang lain menebak umur motornya."), tantangan("Ucapkan \"Aku tidak apa-apa\" dalam empat nada: senang, marah, takut, dan mengantuk."),
                    tantangan("Buat lagu iklan sepuluh detik untuk minuman orang di sebelah kirimu."), tantangan("Sebut satu kata. Semua bergiliran menyanyikan lagu yang memuat kata itu sampai ada yang macet."),
                    tantangan("Baca pesan terakhir yang boleh dibaca di HP-mu dengan gaya pembaca puisi."), tantangan("Buat irama dengan meja. Tiap orang menambah satu bunyi sampai semua ikut."),
                    tantangan("Tirukan ayam yang bangun kesiangan. Yang lain memutuskan: lulus atau ulang."), tantangan("Ucapkan \"kuku kaki kakakku kaku-kaku\" lima kali dengan cepat. Salah satu suku kata, ulang dari awal."),
                ],
            },
            {
                "slug": "adu-kata", "name": "Adu Kata", "description": "Otak panas, mulut kepeleset.", "icon": "🔤",
                "cards": [
                    tantangan("Bergiliran sebut alasan telat yang belum pernah dipakai. Yang mengulang atau macet keluar."), tantangan("Bicaralah selama satu menit tanpa memakai kata \"yang\"."),
                    tantangan("Bergiliran bikin nama warung yang berima, misalnya \"Soto Pak Toto\". Yang macet keluar."), tantangan("Sebutkan lima barang yang hampir pasti ada di rumah nenek. Sepuluh detik, mulai sekarang."),
                    tantangan("Pilih satu kata terlarang untuk lima menit ke depan. Yang mengucapkannya mengambil satu tantangan lagi."), tantangan("Jelaskan \"internet\" kepada orang dari tahun 1800. Tanpa kata HP, komputer, dan jaringan."),
                    tantangan("Buat pantun untuk orang di depanmu. Boleh dibantu satu orang."), tantangan("Bergiliran sebut judul sinetron yang belum ada, tetapi terdengar sungguhan. Yang macet jadi pemeran utamanya."),
                    tantangan("Jawab tiga pertanyaan dari teman tanpa bilang \"ya\", \"tidak\", dan \"mungkin\"."), tantangan("Ceritakan film terkenal dalam satu kalimat yang buruk. Yang lain menebak judulnya."),
                ],
            },
            {
                "slug": "adu-kompak", "name": "Adu Kompak", "description": "Seberapa nyambung kalian sebenarnya?", "icon": "🤜",
                "cards": [
                    tantangan("Pilih satu teman. Hitung sampai tiga, lalu sebut warna bersamaan. Ulangi sampai jawabannya sama."), tantangan("Semua berhitung dari 1 sampai jumlah orang di sini tanpa janjian. Kalau dua orang bicara bersamaan, ulang dari satu."),
                    tantangan("Saling tatap dengan orang di depanmu selama 30 detik. Yang tertawa duluan mengambil kartu berikutnya."), tantangan("Bersama satu teman, ceritakan satu kejadian bergantian, satu kata per orang."),
                    tantangan("Semua tutup mata dan angkat tangan saat merasa sudah satu menit. Siapa yang paling tepat?"), tantangan("Ciptakan salam khusus bertiga dengan minimal empat gerakan. Pakai lagi saat pulang."),
                    tantangan("Tebak tiga barang di tas atau saku orang di sebelah kananmu. Tiap tebakan yang salah, ia boleh bertanya satu hal."), tantangan("Semua menulis satu kata untuk menggambarkan malam ini di HP, lalu tunjukkan bersamaan."),
                    tantangan("Dalam satu menit, cari satu hal yang tidak disukai semua orang di sini. Kalau ada satu saja yang membela, cari lagi."), tantangan("Tentukan tanggal nongkrong berikutnya sekarang juga. Kartu ini belum selesai sampai semua setuju."),
                ],
            },
        ],
    },
]
