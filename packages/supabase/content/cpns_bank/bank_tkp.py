# Bank Soal TKP: seri terpisah dari jalur level, satu dek per aspek.
# Dek diisi ulang dari soal jalur (tkp.py dan topik/*) lalu ditambah soal baru
# di bawah. Poin ditulis per pilihan (1–5). Semua soal orisinal.
# Dibangun oleh bank_build.py.
from topik.sosbud_tik import Q, P_KEKERASAN, P_EKSKLUSIF, P_DONASI, P_SIMBOL
from topik.jejaring_tik import P_JJ

P_PAHAM = "TKP paham radikal di tempat kerja: dengarkan dulu, luruskan dengan data dan aturan, ajak ke wadah resmi, lalu laporkan bila mengarah ke penolakan dasar negara atau kekerasan; menjauh diam-diam = skor rendah."
P_KONTEN = "TKP konten radikal daring: jangan bagikan atau ikut berkomentar keras, simpan bukti, laporkan ke platform dan kanal aduan resmi, lalu bantu orang sekitar memahami bahayanya."

# (slug, nama dek, deskripsi)
DECKS = [
    ("pelayanan-publik", "Pelayanan Publik", "Warga yang marah, antrean, calo dan pungli, layanan disabilitas, warga yang kesulitan teknologi, dan kesalahan instansi."),
    ("profesionalisme", "Profesionalisme", "Beban kerja menumpuk, tugas di luar keahlian, kesalahan sendiri, jadwal bentrok, darurat keluarga, gratifikasi, dan integritas."),
    ("jejaring-kerja", "Jejaring Kerja", "Membangun kerja sama lintas unit dan instansi, menyelesaikan konflik, dan memilih mitra secara terbuka."),
    ("sosial-budaya", "Sosial Budaya", "Rekan dan warga dari latar budaya berbeda, candaan SARA, warga pendatang, tradisi lokal, media sosial, dan hoaks."),
    ("teknologi-informasi", "Teknologi Informasi", "Memakai teknologi untuk menyelesaikan masalah, menjaga keamanan akun, melindungi data, dan memeriksa informasi."),
    ("anti-radikalisme", "Anti-Radikalisme", "Kelompok tertutup, ajakan kekerasan, donasi mencurigakan, penolakan simbol negara, dan paham yang menolak dasar negara."),
]

BARU = {
    "jejaring-kerja": [
        {"level": 2, "pattern": P_JJ,
         "passage": "Anda staf dinas kesehatan yang menyiapkan program pemeriksaan gigi di sekolah dasar. Jadwalnya sering bentrok dengan kegiatan sekolah karena dinas pendidikan belum pernah dilibatkan sejak awal.",
         "q": Q,
         "options": [
             "Mengundang perwakilan dinas pendidikan untuk menyusun jadwal bersama dan menyepakati penghubung di tiap sekolah",
             "Mengirim jadwal ke setiap sekolah dan meminta mereka menyesuaikan",
             "Melaporkan masalah ini kepada atasan agar beliau yang menghubungi dinas pendidikan",
             "Menunggu sekolah yang lebih dulu menghubungi bila jadwalnya bentrok",
             "Membatalkan pemeriksaan di sekolah yang jadwalnya bentrok",
         ], "key": [5, 2, 3, 4, 1],
         "explanation": "Jejaring yang baik melibatkan mitra sejak perencanaan dan menyepakati penghubung tetap. Melapor ke atasan hanya langkah tengah, menunggu bersifat pasif, sedangkan membatalkan merugikan siswa."},
    ],
    "anti-radikalisme": [
        {"level": 1, "pattern": P_PAHAM,
         "passage": "Saat makan siang, seorang rekan berkata bahwa aturan negara tidak perlu ditaati karena dibuat manusia, dan mengajak Anda ikut pengajian yang mengajarkan hal itu.",
         "q": Q,
         "options": [
             "Menolak ajakan dengan sopan dan menjelaskan bahwa sebagai ASN kita terikat sumpah setia pada Pancasila dan UUD 1945",
             "Ikut sekali untuk mengetahui isi pengajian itu",
             "Diam saja dan pindah tempat duduk",
             "Langsung memarahinya di depan rekan-rekan lain",
             "Menolak ajakan tanpa memberi alasan",
         ], "key": [5, 2, 3, 1, 4],
         "explanation": "Tolak dengan santun sambil meluruskan pandangannya dengan dasar yang jelas. Memarahi di depan umum membuatnya defensif, sedangkan ikut atau diam membiarkan paham itu menyebar."},
        {"level": 1, "pattern": P_KONTEN,
         "passage": "Anda menemukan akun media sosial yang mengunggah video ajakan bergabung dengan kelompok bersenjata untuk mendirikan negara baru. Videonya sudah dibagikan ratusan kali.",
         "q": Q,
         "options": [
             "Membagikan video itu dengan keterangan kecaman agar orang waspada",
             "Melaporkan akun ke platform dan ke kanal aduan konten pemerintah, lalu menyimpan tautannya sebagai bukti",
             "Menulis komentar kasar di unggahan tersebut",
             "Mengabaikannya karena bukan urusan Anda",
             "Memblokir akun itu agar tidak muncul lagi di beranda Anda",
         ], "key": [2, 5, 1, 3, 4],
         "explanation": "Melapor ke platform dan kanal resmi menghentikan penyebarannya. Membagikan, walau dengan kecaman, tetap menambah jangkauan video, dan komentar kasar memancing keributan."},
        {"level": 1, "pattern": P_SIMBOL,
         "passage": "Seorang anggota baru di unit Anda tidak pernah ikut menyanyikan lagu Indonesia Raya dalam apel dan mengatakan bahwa menghormati lagu kebangsaan itu terlarang menurut keyakinannya.",
         "q": Q,
         "options": [
             "Mengajaknya berbincang secara pribadi tentang makna lagu kebangsaan dan aturan apel bagi ASN",
             "Melaporkannya ke atasan tanpa pernah berbicara dengannya",
             "Menyindirnya di grup percakapan unit",
             "Membiarkannya karena itu urusan pribadinya",
             "Memintanya berdiri di barisan paling belakang agar tidak terlihat",
         ], "key": [5, 3, 1, 2, 4],
         "explanation": "Dialog pribadi meluruskan bahwa lagu kebangsaan adalah simbol negara, bukan objek ibadah, dan menyampaikan aturan apel. Menyindir di grup mempermalukan, sedangkan membiarkan tidak menyelesaikan masalah."},
        {"level": 2, "pattern": P_EKSKLUSIF,
         "passage": "Adik Anda yang kuliah mulai jarang pulang. Ia bercerita bahwa kelompok barunya melarang anggota menghadiri acara keluarga yang berbeda keyakinan dan meminta seluruh kegiatannya dirahasiakan.",
         "q": Q,
         "options": [
             "Melarangnya keluar rumah sampai ia mau keluar dari kelompok itu",
             "Mengajaknya berbicara dari hati ke hati, mendengarkan alasannya, lalu menghubungi pihak kampus bila tanda-tandanya makin kuat",
             "Membiarkannya karena ia sudah dewasa",
             "Menceritakan masalah ini di grup keluarga besar",
             "Memintanya pindah kampus",
         ], "key": [2, 5, 1, 3, 4],
         "explanation": "Kelompok yang memutus hubungan dengan orang berbeda dan bersifat rahasia adalah tanda awal paham eksklusif. Pendekatan dialog menjaga kepercayaannya, sedangkan larangan keras atau mempermalukan di grup keluarga bisa membuatnya makin menjauh."},
        {"level": 2, "pattern": P_KEKERASAN,
         "passage": "Setelah sebuah rumah ibadah di daerah lain dirusak, beberapa warga di grup percakapan desa mengajak membalas dengan mendatangi rumah ibadah kelompok tersebut di desa Anda malam ini.",
         "q": Q,
         "options": [
             "Menolak ajakan di grup, mengajak warga menahan diri, dan melaporkan rencana itu kepada kepala desa dan polisi",
             "Keluar dari grup agar tidak terlibat",
             "Ikut datang untuk memastikan tidak terjadi kerusakan",
             "Menunggu apakah ajakan itu benar-benar dilaksanakan",
             "Menulis di grup bahwa Anda tidak setuju lalu tidak berbuat apa-apa lagi",
         ], "key": [5, 2, 1, 3, 4],
         "explanation": "Rencana kekerasan harus dicegah lewat penolakan terbuka dan laporan ke aparat. Ikut datang berisiko terseret, sedangkan keluar grup atau menunggu membiarkan rencana berjalan."},
        {"level": 2, "pattern": P_DONASI,
         "passage": "Seorang rekan menyebarkan kotak amal di kantor untuk \"saudara yang sedang berjuang\". Ketika ditanya, ia tidak mau menyebut lembaga penyalurnya dan meminta sumbangan tunai tanpa tanda terima.",
         "q": Q,
         "options": [
             "Menyumbang sedikit agar tidak menyinggung perasaannya",
             "Menolak menyumbang, meminta kejelasan lembaga penyalurnya, dan melapor ke atasan bila tidak ada kejelasan",
             "Menolak menyumbang tanpa berbuat apa-apa lagi",
             "Menyebarkan kecurigaan Anda ke rekan-rekan lain",
             "Mengambil kotak amal itu diam-diam",
         ], "key": [1, 5, 3, 4, 2],
         "explanation": "Penggalangan dana tanpa lembaga dan tanda terima patut dicurigai bisa mendanai kegiatan terlarang. Menolak dan meminta kejelasan lewat jalur resmi lebih tepat daripada menyebar kecurigaan atau mengambil kotaknya."},
        {"level": 2, "pattern": P_PAHAM,
         "passage": "Dalam diskusi tim, seorang staf berpendapat bahwa sistem demokrasi harus diganti karena tidak sesuai dengan keyakinannya dan mengajak anggota tim mendukung gerakan yang memperjuangkan hal itu.",
         "q": Q,
         "options": [
             "Mengakhiri diskusi dan tidak mau lagi bekerja dengannya",
             "Menanggapi dengan tenang bahwa Pancasila dan UUD 1945 adalah kesepakatan bersama yang wajib dijaga ASN, lalu menyampaikan ajakan itu kepada atasan",
             "Membiarkannya karena setiap orang bebas berpendapat",
             "Mendebatnya keras sampai ia mengaku salah",
             "Mendukungnya agar suasana tim tetap rukun",
         ], "key": [2, 5, 3, 4, 1],
         "explanation": "Berpendapat boleh, tetapi mengajak mengganti dasar negara bertentangan dengan sumpah ASN. Luruskan dengan tenang dan sampaikan ke atasan; debat keras tidak menyelesaikan, dan mendukung adalah pilihan terburuk."},
        {"level": 3, "pattern": P_KONTEN,
         "passage": "Anda pengelola akun media sosial instansi. Sebuah akun anonim membanjiri kolom komentar dengan ajakan memusuhi pemeluk agama tertentu dan tautan ke grup tertutup.",
         "q": Q,
         "options": [
             "Membalas setiap komentar dengan bantahan panjang",
             "Menyembunyikan komentar itu sesuai pedoman moderasi, melaporkan akunnya ke platform, menyimpan bukti, dan meneruskannya ke tim yang berwenang",
             "Menutup kolom komentar selamanya",
             "Membiarkan komentar itu karena menghapusnya bisa dianggap membatasi kebebasan berpendapat",
             "Masuk ke grup tertutup itu untuk mencari tahu siapa pemiliknya",
         ], "key": [2, 5, 3, 1, 4],
         "explanation": "Ujaran permusuhan disembunyikan sesuai pedoman, dilaporkan, dan buktinya diteruskan ke pihak berwenang. Menyelidiki sendiri ke grup tertutup berisiko, dan membiarkan komentar ikut menyebarkan kebencian."},
        {"level": 3, "pattern": P_PAHAM,
         "passage": "Anda kepala seksi. Seorang staf yang biasanya ramah mulai menolak bekerja dengan rekan yang berbeda keyakinan, sering membagikan tulisan yang membenarkan kekerasan, dan mengaku sedang dibimbing seseorang lewat aplikasi pesan.",
         "q": Q,
         "options": [
             "Memindahkannya ke bagian lain tanpa penjelasan",
             "Mengajaknya berbicara secara pribadi, mendengarkan masalahnya, menegaskan aturan kerja, dan melaporkan tanda-tanda itu kepada atasan dan pembina kepegawaian",
             "Menegurnya di depan seluruh staf agar yang lain tidak meniru",
             "Menunggu sampai ia melakukan pelanggaran yang jelas",
             "Meminta rekan-rekannya menjauhinya",
         ], "key": [3, 5, 2, 4, 1],
         "explanation": "Tanda-tanda itu mengarah ke radikalisasi, jadi perlu pendekatan pribadi sekaligus laporan ke pembina kepegawaian. Mengucilkan dan mempermalukan justru mendorongnya makin dekat ke kelompok itu."},
        {"level": 3, "pattern": P_EKSKLUSIF,
         "passage": "Anda ketua panitia kegiatan keagamaan di kantor. Seorang anggota panitia mengusulkan penceramah yang di media sosialnya kerap menyebut ASN yang ikut upacara bendera sebagai orang sesat.",
         "q": Q,
         "options": [
             "Menerima usulan itu karena penceramah tersebut populer",
             "Menolak usulan dengan menjelaskan kriteria penceramah yang menghormati kebangsaan, lalu mengusulkan penceramah lain yang moderat",
             "Menyerahkan keputusan kepada pemungutan suara panitia",
             "Menerima dengan syarat penceramah tidak membahas upacara bendera",
             "Membatalkan seluruh kegiatan agar tidak ada masalah",
         ], "key": [1, 5, 3, 2, 4],
         "explanation": "Kegiatan di instansi negara tidak boleh menjadi panggung bagi paham yang menolak simbol negara. Menolak dengan kriteria yang jelas dan menawarkan pengganti lebih tepat daripada membatalkan kegiatan atau menyerahkannya pada suara terbanyak."},
    ],
}
