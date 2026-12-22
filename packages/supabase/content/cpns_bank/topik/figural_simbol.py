# TIU · Figural (gambar), format SKD sesuai kisi KepmenPANRB 674/2026:
# serial, analogi gambar, dan penalaran matriks. Gambar tidak disimpan
# sebagai file: tiap panel berupa daftar bentuk (lihat CardFigure di
# packages/types) yang digambar aplikasi sebagai SVG. Pilihan A–E juga gambar.
# Pola penyajian mengikuti soal figural bergambar di paket tryout yang
# diamati (analogi, serial); semua gambar dan soal orisinal.
#
# Konvensi putaran: 0 = menghadap atas, 90 = kanan, 180 = bawah, 270 = kiri
# (searah jarum jam). Bentuk "half" = lingkaran dengan setengah hitam; putaran 0
# berarti bagian hitam di atas.

P_SERI = "Figural serial: lihat satu atribut dulu (arah, jumlah, posisi, isi), tentukan aturan langkahnya, lalu cek atribut lain."
P_ANALOGI = "Analogi gambar: catat semua perubahan dari gambar 1 ke gambar 2 (arah, isi, ukuran, jumlah, posisi), lalu terapkan persis ke gambar 3."
P_GRID = "Penalaran matriks: baca aturan per baris, cocokkan dengan aturan per kolom, baru isi sel yang kosong."


def S(shape, fill="empty", rot=0, x=50, y=50, size=56, sides=None):
    """Satu bentuk; nilai bawaan tidak ditulis supaya data tetap ringkas."""
    data = {"shape": shape}
    if fill != "empty":
        data["fill"] = fill
    if rot:
        data["rotate"] = rot
    if x != 50:
        data["x"] = x
    if y != 50:
        data["y"] = y
    if size != 56:
        data["size"] = size
    if sides:
        data["sides"] = sides
    return data


SPOTS = {
    1: [(50, 50)],
    2: [(30, 50), (70, 50)],
    3: [(20, 50), (50, 50), (80, 50)],
    4: [(30, 30), (70, 30), (30, 70), (70, 70)],
    5: [(26, 26), (74, 26), (50, 50), (26, 74), (74, 74)],
    6: [(20, 32), (50, 32), (80, 32), (20, 68), (50, 68), (80, 68)],
}


def many(n, shape="circle", fill="solid", size=None):
    """n bentuk kecil yang tersusun rapi dalam satu panel."""
    size = size or (22 if n <= 3 else 20)
    return [S(shape, fill, x=x, y=y, size=size) for x, y in SPOTS[n]]


CORNER = {"kiri atas": (26, 26), "kanan atas": (74, 26), "kanan bawah": (74, 74), "kiri bawah": (26, 74)}


def corner(where, fill="solid"):
    """Bingkai persegi dengan satu titik di salah satu sudutnya."""
    x, y = CORNER[where]
    return [S("frame", size=86), S("circle", fill, x=x, y=y, size=20)]


GRID = {"kiri atas": (22, 22), "tengah atas": (50, 22), "kanan atas": (78, 22),
        "kiri tengah": (22, 50), "pusat": (50, 50), "kanan tengah": (78, 50),
        "kiri bawah": (22, 78), "tengah bawah": (50, 78), "kanan bawah": (78, 78)}


def spot(where):
    """Bingkai dengan satu titik di salah satu dari sembilan posisi."""
    x, y = GRID[where]
    return [S("frame", size=88), S("circle", "solid", x=x, y=y, size=18)]


def arrow(rot, fill="empty", size=58):
    return [S("arrow", fill, rot=rot, size=size)]


def half(rot):
    return [S("half", rot=rot, size=60)]


def nested(outer, inner, inner_fill="empty"):
    """Bentuk besar dengan bentuk kecil di dalamnya."""
    return [S(outer, size=78), S(inner, inner_fill, size=30)]


def arrow_dots(rot, n, fill="solid"):
    """Panah di atas, deretan lingkaran kecil di bawah."""
    xs = {1: [50], 2: [36, 64], 3: [24, 50, 76], 4: [17, 39, 61, 83], 5: [14, 32, 50, 68, 86]}[n]
    return [S("arrow", rot=rot, y=36, size=42)] + [S("circle", fill, x=x, y=80, size=14) for x in xs]


ARAH = {0: "atas", 45: "kanan atas", 90: "kanan", 135: "kanan bawah", 180: "bawah",
        225: "kiri bawah", 270: "kiri", 315: "kiri atas"}


def series(*panels):
    return {"kind": "series", "panels": list(panels)}


def analogy(a, b, c):
    return {"kind": "analogy", "panels": [a, b, c, None]}


def matrix(*cells):
    return {"kind": "matrix", "panels": list(cells)}


Q_SERI = "Gambar yang tepat untuk mengisi kotak bertanda tanya pada deret di atas adalah…"
Q_SERI2 = "Deret gambar di atas mengikuti satu aturan. Gambar berikutnya adalah…"
Q_ANALOGI = "Gambar pengganti tanda tanya agar hubungan pasangan kedua sama dengan pasangan pertama adalah…"
Q_GRID = "Gambar yang tepat untuk mengisi sel bertanda tanya pada matriks adalah…"


# Letak jawaban benar diputar A–E secara bergiliran supaya tersebar rata.
SLOTS = [2, 4, 0, 3, 1, 3, 0, 4, 1, 2]
_count = [0]


def item(level, pattern, figure, q, options, key, explanation, sort=None):
    """options = [(gambar, keterangan teks)] × 5; keterangan dipakai sebagai label dan di pembahasan."""
    slot = SLOTS[_count[0] % len(SLOTS)]
    _count[0] += 1
    options = list(options)
    right = options.pop(key)
    options.insert(slot, right)
    data = {
        "level": level, "pattern": pattern, "figure": figure, "q": q,
        "options": [text for _, text in options],
        "option_figures": [figure_ for figure_, _ in options],
        "key": slot, "explanation": explanation, "keep_order": True,
    }
    if sort is not None:
        data["sort"] = sort
    return data


ROWS3 = ["circle", "square", "triangle"]

# ---------------- Level 1 ----------------
L1 = [
    item(1, P_SERI, series(arrow(0), arrow(90), arrow(180), arrow(270), None), Q_SERI,
         [(arrow(0), "Panah ke atas"), (arrow(90), "Panah ke kanan"), (arrow(180), "Panah ke bawah"),
          (arrow(270), "Panah ke kiri"), (arrow(45), "Panah ke kanan atas")], 0,
         "Panah berputar 90° searah jarum jam setiap langkah: atas, kanan, bawah, kiri. Langkah berikutnya kembali ke atas."),
    item(1, P_SERI, series(many(1), many(2), many(3), many(4), None), Q_SERI,
         [(many(5), "Lima lingkaran hitam"), (many(4), "Empat lingkaran hitam"), (many(6), "Enam lingkaran hitam"),
          (many(5, fill="empty"), "Lima lingkaran putih"), (many(3), "Tiga lingkaran hitam")], 0,
         "Jumlah lingkaran bertambah satu setiap langkah, warnanya tetap hitam. Setelah empat, berikutnya lima lingkaran hitam."),
    item(1, P_SERI, series(corner("kiri atas"), corner("kanan atas"), corner("kanan bawah"), corner("kiri bawah"), None), Q_SERI2,
         [(corner("kiri atas"), "Titik di sudut kiri atas"), (corner("kanan atas"), "Titik di sudut kanan atas"),
          (corner("kanan bawah"), "Titik di sudut kanan bawah"), (corner("kiri bawah"), "Titik di sudut kiri bawah"),
          (corner("kiri atas", "empty"), "Titik putih di sudut kiri atas")], 0,
         "Titik hitam berpindah ke sudut berikutnya searah jarum jam: kiri atas, kanan atas, kanan bawah, kiri bawah. Langkah berikutnya kembali ke kiri atas, tetap hitam."),
    item(1, P_SERI, series(half(0), half(90), half(180), half(270), None), Q_SERI,
         [(half(0), "Bagian hitam di atas"), (half(90), "Bagian hitam di kanan"), (half(180), "Bagian hitam di bawah"),
          (half(270), "Bagian hitam di kiri"), ([S("circle", "solid", size=60)], "Lingkaran hitam penuh")], 0,
         "Bagian hitam berputar 90° searah jarum jam: atas, kanan, bawah, kiri. Berikutnya kembali ke atas."),
    item(1, P_ANALOGI, analogy([S("circle", "solid")], [S("circle")], [S("triangle", "solid")]), Q_ANALOGI,
         [([S("triangle")], "Segitiga putih"), ([S("triangle", "solid")], "Segitiga hitam"),
          ([S("triangle", rot=180)], "Segitiga putih terbalik"), ([S("square")], "Persegi putih"),
          ([S("triangle", "striped")], "Segitiga bergaris")], 0,
         "Bentuknya tetap, hanya isinya berubah dari hitam menjadi putih. Segitiga hitam menjadi segitiga putih yang arahnya sama; segitiga terbalik salah karena arahnya ikut berubah.",
         sort=1),
    item(1, P_ANALOGI, analogy(arrow(0), arrow(90), arrow(270)), Q_ANALOGI,
         [(arrow(0), "Panah ke atas"), (arrow(180), "Panah ke bawah"), (arrow(90), "Panah ke kanan"),
          (arrow(270), "Panah ke kiri"), (arrow(315), "Panah ke kiri atas")], 0,
         "Panah atas menjadi panah kanan, artinya diputar 90° searah jarum jam. Panah kiri yang diputar 90° searah jarum jam menunjuk ke atas."),
    item(1, P_ANALOGI, analogy([S("square", size=28)], [S("square", size=70)], [S("star", size=28)]), Q_ANALOGI,
         [([S("star", size=70)], "Bintang besar putih"), ([S("star", size=28)], "Bintang kecil putih"),
          ([S("star", "solid", size=70)], "Bintang besar hitam"), ([S("square", size=70)], "Persegi besar putih"),
          ([S("star", size=70, rot=180)], "Bintang besar terbalik")], 0,
         "Bentuk dan isinya tetap, hanya ukurannya membesar. Bintang kecil menjadi bintang besar yang tetap putih dan menghadap ke atas."),
    item(1, P_GRID, matrix(*[[S(shape, fill, size=50)] if (r, c) != (2, 2) else None
                             for r, shape in enumerate(ROWS3) for c, fill in enumerate(["solid", "empty", "striped"])]), Q_GRID,
         [([S("triangle", "striped", size=50)], "Segitiga bergaris"), ([S("triangle", "solid", size=50)], "Segitiga hitam"),
          ([S("triangle", size=50)], "Segitiga putih"), ([S("square", "striped", size=50)], "Persegi bergaris"),
          ([S("triangle", "striped", size=50, rot=180)], "Segitiga bergaris terbalik")], 0,
         "Setiap baris memakai satu bentuk (lingkaran, persegi, segitiga). Setiap kolom memakai satu isi: hitam, putih, bergaris. Sel kosong ada di baris segitiga dan kolom bergaris.",
         sort=2),
    item(1, P_GRID, matrix(*[many(c + 1, shape, "empty", 20) if (r, c) != (2, 2) else None
                             for r, shape in enumerate(["circle", "square", "diamond"]) for c in range(3)]), Q_GRID,
         [(many(3, "diamond", "empty", 20), "Tiga belah ketupat putih"), (many(2, "diamond", "empty", 20), "Dua belah ketupat putih"),
          (many(3, "square", "empty", 20), "Tiga persegi putih"), (many(3, "diamond", "solid", 20), "Tiga belah ketupat hitam"),
          (many(4, "diamond", "empty", 20), "Empat belah ketupat putih")], 0,
         "Jumlah bentuk mengikuti kolom: satu, dua, tiga. Jenis bentuk mengikuti baris. Baris ketiga berisi belah ketupat putih, dan kolom ketiga berisi tiga bentuk."),
    item(1, P_GRID, matrix(arrow(0, size=46), arrow(90, size=46), arrow(180, size=46),
                           arrow(90, size=46), arrow(180, size=46), arrow(270, size=46),
                           arrow(180, size=46), arrow(270, size=46), None), Q_GRID,
         [(arrow(0, size=46), "Panah ke atas"), (arrow(90, size=46), "Panah ke kanan"), (arrow(180, size=46), "Panah ke bawah"),
          (arrow(270, size=46), "Panah ke kiri"), (arrow(45, size=46), "Panah ke kanan atas")], 0,
         "Dari kiri ke kanan, panah berputar 90° searah jarum jam. Baris ketiga: bawah, kiri, lalu atas. Kolom ketiga juga cocok: bawah, kiri, atas."),
]

# ---------------- Level 2 ----------------
L2 = [
    item(2, P_SERI, series([S("triangle", "solid")], [S("triangle", rot=90)], [S("triangle", "solid", rot=180)],
                           [S("triangle", rot=270)], None), Q_SERI,
         [([S("triangle", "solid")], "Segitiga hitam menghadap atas"), ([S("triangle")], "Segitiga putih menghadap atas"),
          ([S("triangle", "solid", rot=90)], "Segitiga hitam menghadap kanan"), ([S("triangle", "solid", rot=270)], "Segitiga hitam menghadap kiri"),
          ([S("triangle", rot=180)], "Segitiga putih menghadap bawah")], 0,
         "Ada dua aturan. Segitiga berputar 90° searah jarum jam, dan isinya bergantian hitam lalu putih. Gambar kelima menghadap atas lagi dan giliran hitam."),
    item(2, P_SERI, series(arrow(0), arrow(315), arrow(270), arrow(225), None), Q_SERI,
         [(arrow(180), "Panah ke bawah"), (arrow(135), "Panah ke kanan bawah"), (arrow(225), "Panah ke kiri bawah"),
          (arrow(0), "Panah ke atas"), (arrow(90), "Panah ke kanan")], 0,
         "Panah berputar 45° berlawanan arah jarum jam: atas, kiri atas, kiri, kiri bawah. Langkah berikutnya ke bawah."),
    item(2, P_SERI, series(corner("kiri atas"), corner("kanan atas", "empty"), corner("kanan bawah"), corner("kiri bawah", "empty"), None), Q_SERI2,
         [(corner("kiri atas"), "Titik hitam di kiri atas"), (corner("kiri atas", "empty"), "Titik putih di kiri atas"),
          (corner("kanan atas"), "Titik hitam di kanan atas"), (corner("kiri bawah"), "Titik hitam di kiri bawah"),
          (corner("kanan bawah", "empty"), "Titik putih di kanan bawah")], 0,
         "Titik berpindah searah jarum jam dari sudut ke sudut, dan warnanya bergantian hitam lalu putih. Gambar kelima kembali ke kiri atas dan giliran hitam."),
    item(2, P_SERI, series(many(1, "circle", "empty"), many(2, "square", "empty"), many(3, "circle", "empty"),
                           many(4, "square", "empty"), None), Q_SERI,
         [(many(5, "circle", "empty"), "Lima lingkaran putih"), (many(5, "square", "empty"), "Lima persegi putih"),
          (many(4, "circle", "empty"), "Empat lingkaran putih"), (many(6, "circle", "empty"), "Enam lingkaran putih"),
          (many(5, "circle", "solid"), "Lima lingkaran hitam")], 0,
         "Jumlah bentuk bertambah satu, dan jenisnya bergantian lingkaran lalu persegi. Gambar kelima berisi lima bentuk dan giliran lingkaran."),
    item(2, P_ANALOGI, analogy(arrow(0, "solid"), arrow(180), arrow(90, "solid")), Q_ANALOGI,
         [(arrow(270), "Panah putih ke kiri"), (arrow(270, "solid"), "Panah hitam ke kiri"), (arrow(90), "Panah putih ke kanan"),
          (arrow(0), "Panah putih ke atas"), (arrow(180), "Panah putih ke bawah")], 0,
         "Ada dua perubahan: arah panah berbalik (diputar 180°) dan isinya berubah dari hitam menjadi putih. Panah hitam ke kanan menjadi panah putih ke kiri.",
         sort=3),
    item(2, P_ANALOGI, analogy(many(2, "circle", "empty"), many(4, "circle", "empty"), many(3, "square", "empty")), Q_ANALOGI,
         [(many(6, "square", "empty"), "Enam persegi putih"), (many(5, "square", "empty"), "Lima persegi putih"),
          (many(4, "square", "empty"), "Empat persegi putih"), (many(6, "circle", "empty"), "Enam lingkaran putih"),
          (many(6, "square", "solid"), "Enam persegi hitam")], 0,
         "Jumlah bentuk menjadi dua kali lipat, jenis dan isinya tetap. Tiga persegi menjadi enam persegi putih. Lima persegi salah karena aturannya kali dua, bukan tambah dua."),
    item(2, P_ANALOGI, analogy(nested("circle", "square"), nested("square", "circle"), nested("triangle", "diamond")), Q_ANALOGI,
         [(nested("diamond", "triangle"), "Belah ketupat besar berisi segitiga kecil"),
          (nested("triangle", "diamond"), "Segitiga besar berisi belah ketupat kecil"),
          (nested("diamond", "diamond"), "Belah ketupat besar berisi belah ketupat kecil"),
          (nested("diamond", "triangle", "solid"), "Belah ketupat besar berisi segitiga kecil hitam"),
          (nested("triangle", "triangle"), "Segitiga besar berisi segitiga kecil")], 0,
         "Bentuk luar dan bentuk dalam bertukar tempat, isinya tetap putih. Segitiga besar berisi belah ketupat menjadi belah ketupat besar berisi segitiga."),
    item(2, P_GRID, matrix([S("circle", "solid", size=50)], [S("square", size=50)], [S("triangle", "striped", size=50)],
                           [S("square", "solid", size=50)], [S("triangle", size=50)], [S("circle", "striped", size=50)],
                           [S("triangle", "solid", size=50)], [S("circle", size=50)], None), Q_GRID,
         [([S("square", "striped", size=50)], "Persegi bergaris"), ([S("square", "solid", size=50)], "Persegi hitam"),
          ([S("circle", "striped", size=50)], "Lingkaran bergaris"), ([S("square", size=50)], "Persegi putih"),
          ([S("triangle", "striped", size=50)], "Segitiga bergaris")], 0,
         "Setiap baris dan kolom memuat lingkaran, persegi, dan segitiga masing-masing sekali, jadi sel kosong berbentuk persegi. Isi mengikuti kolom: kolom ketiga selalu bergaris.",
         sort=4),
    item(2, P_GRID, matrix(arrow(0, size=46), arrow(45, size=46), arrow(90, size=46),
                           arrow(90, size=46), arrow(135, size=46), arrow(180, size=46),
                           arrow(180, size=46), arrow(225, size=46), None), Q_GRID,
         [(arrow(270, size=46), "Panah ke kiri"), (arrow(225, size=46), "Panah ke kiri bawah"), (arrow(315, size=46), "Panah ke kiri atas"),
          (arrow(180, size=46), "Panah ke bawah"), (arrow(90, size=46), "Panah ke kanan")], 0,
         "Dalam satu baris, panah berputar 45° searah jarum jam ke kanan. Dari atas ke bawah, setiap kolom berputar 90°. Baris ketiga: bawah, kiri bawah, lalu kiri. Kolom ketiga (kanan, bawah, kiri) membenarkannya."),
    item(2, P_GRID, matrix([S("line", size=60)], [S("line", rot=90, size=60)], [S("cross", size=60)],
                           [S("square", size=64)], [S("circle", size=34)], [S("square", size=64), S("circle", size=34)],
                           [S("triangle", size=64)], [S("circle", "solid", size=14)], None), Q_GRID,
         [([S("triangle", size=64), S("circle", "solid", size=14)], "Segitiga dengan titik hitam di tengah"),
          ([S("triangle", size=64)], "Segitiga saja"), ([S("circle", "solid", size=14)], "Titik hitam saja"),
          ([S("triangle", "solid", size=64)], "Segitiga hitam"),
          ([S("square", size=64), S("circle", "solid", size=14)], "Persegi dengan titik hitam di tengah")], 0,
         "Kolom ketiga adalah gabungan kolom pertama dan kedua yang ditumpuk: garis tegak + garis mendatar = tanda tambah, persegi + lingkaran = persegi berisi lingkaran. Jadi segitiga + titik = segitiga dengan titik di tengah."),
]

# ---------------- Level 3 ----------------
L3 = [
    item(3, P_SERI, series(arrow(0), arrow(45), arrow(135), arrow(270), None), Q_SERI,
         [(arrow(90), "Panah ke kanan"), (arrow(0), "Panah ke atas"), (arrow(315), "Panah ke kiri atas"),
          (arrow(180), "Panah ke bawah"), (arrow(45), "Panah ke kanan atas")], 0,
         "Besar putarannya bertambah: 45°, 90°, 135° searah jarum jam. Langkah berikutnya 180°, sehingga panah kiri berbalik menjadi panah kanan."),
    item(3, P_SERI, series(arrow_dots(0, 1), arrow_dots(90, 2), arrow_dots(180, 3), arrow_dots(270, 4), None), Q_SERI,
         [(arrow_dots(0, 5), "Panah ke atas dan lima lingkaran"), (arrow_dots(0, 4), "Panah ke atas dan empat lingkaran"),
          (arrow_dots(90, 5), "Panah ke kanan dan lima lingkaran"), (arrow_dots(270, 5), "Panah ke kiri dan lima lingkaran"),
          (arrow_dots(0, 5, "empty"), "Panah ke atas dan lima lingkaran putih")], 0,
         "Dua aturan berjalan bersamaan. Panah berputar 90° searah jarum jam, dan jumlah lingkaran hitam bertambah satu. Gambar kelima: panah kembali ke atas dengan lima lingkaran hitam."),
    item(3, P_SERI, series([S("triangle", "solid")], [S("triangle", "striped", rot=90)], [S("triangle", rot=180)],
                           [S("triangle", "solid", rot=270)], None), Q_SERI,
         [([S("triangle", "striped")], "Segitiga bergaris menghadap atas"), ([S("triangle", "solid")], "Segitiga hitam menghadap atas"),
          ([S("triangle")], "Segitiga putih menghadap atas"), ([S("triangle", "striped", rot=90)], "Segitiga bergaris menghadap kanan"),
          ([S("triangle", "striped", rot=180)], "Segitiga bergaris menghadap bawah")], 0,
         "Arah segitiga berputar 90° searah jarum jam dengan siklus empat langkah, sedangkan isinya berputar dengan siklus tiga: hitam, bergaris, putih. Gambar kelima kembali menghadap atas, dan isinya giliran bergaris."),
    item(3, P_SERI, series(spot("kiri atas"), spot("tengah atas"), spot("kanan atas"), spot("kanan tengah"), spot("kanan bawah"), None),
         "Titik hitam bergerak menurut satu aturan. Posisi titik pada kotak bertanda tanya adalah…",
         [(spot("tengah bawah"), "Titik di tengah bawah"), (spot("kiri bawah"), "Titik di kiri bawah"),
          (spot("kanan tengah"), "Titik di kanan tengah"), (spot("kiri tengah"), "Titik di kiri tengah"),
          (spot("pusat"), "Titik di pusat")], 0,
         "Titik bergerak satu langkah menyusuri tepi kotak searah jarum jam: kiri atas, tengah atas, kanan atas, kanan tengah, kanan bawah. Langkah berikutnya tengah bawah, bukan langsung ke sudut kiri bawah."),
    item(3, P_ANALOGI, analogy(arrow_dots(0, 1), arrow_dots(90, 2, "empty"), arrow_dots(270, 1, "empty")), Q_ANALOGI,
         [(arrow_dots(0, 2), "Panah ke atas dan dua lingkaran hitam"), (arrow_dots(0, 2, "empty"), "Panah ke atas dan dua lingkaran putih"),
          (arrow_dots(180, 2), "Panah ke bawah dan dua lingkaran hitam"), (arrow_dots(0, 1), "Panah ke atas dan satu lingkaran hitam"),
          (arrow_dots(90, 2), "Panah ke kanan dan dua lingkaran hitam")], 0,
         "Ada tiga perubahan: panah berputar 90° searah jarum jam, lingkaran berganti warna, dan jumlah lingkaran bertambah satu. Panah kiri menjadi panah atas, lingkaran putih menjadi hitam, dan satu menjadi dua."),
    item(3, P_ANALOGI, analogy([S("arrow", rot=45, x=30, size=40), S("half", rot=270, x=72, size=40)],
                               [S("half", rot=90, x=28, size=40), S("arrow", rot=315, x=70, size=40)],
                               [S("arrow", rot=135, x=30, size=40), S("half", rot=0, x=72, size=40)]),
         "Gambar 2 adalah bayangan gambar 1 pada cermin yang berdiri tegak. Dengan aturan yang sama, pengganti tanda tanya adalah…",
         [([S("half", rot=0, x=28, size=40), S("arrow", rot=225, x=70, size=40)], "Hitam di atas di kiri, panah ke kiri bawah di kanan"),
          ([S("arrow", rot=225, x=30, size=40), S("half", rot=0, x=72, size=40)], "Panah ke kiri bawah di kiri, hitam di atas di kanan"),
          ([S("half", rot=180, x=28, size=40), S("arrow", rot=225, x=70, size=40)], "Hitam di bawah di kiri, panah ke kiri bawah di kanan"),
          ([S("half", rot=0, x=28, size=40), S("arrow", rot=135, x=70, size=40)], "Hitam di atas di kiri, panah ke kanan bawah di kanan"),
          ([S("half", rot=0, x=28, size=40), S("arrow", rot=315, x=70, size=40)], "Hitam di atas di kiri, panah ke kiri atas di kanan")], 0,
         "Cermin tegak membalik kiri dan kanan, sedangkan atas dan bawah tetap. Letak kedua bentuk bertukar, panah kanan atas menjadi kiri atas, dan hitam di kiri menjadi hitam di kanan. Pada gambar 3: lingkaran pindah ke kiri dengan hitam tetap di atas, panah pindah ke kanan dan menunjuk kiri bawah."),
    item(3, P_ANALOGI, analogy([S("polygon", sides=3, size=60)], [S("polygon", sides=4, size=60, rot=45)], [S("polygon", sides=5, size=60)]), Q_ANALOGI,
         [([S("polygon", sides=6, size=60)], "Segi enam putih"), ([S("polygon", sides=5, size=60, rot=36)], "Segi lima terbalik"),
          ([S("polygon", sides=4, size=60, rot=45)], "Persegi putih"), ([S("polygon", sides=6, size=60)] + [S("circle", "solid", size=12)], "Segi enam bertitik"),
          ([S("polygon", sides=3, size=60)], "Segitiga putih")], 0,
         "Jumlah sisi bertambah satu: segitiga (3 sisi) menjadi persegi (4 sisi). Segi lima (5 sisi) menjadi segi enam (6 sisi) yang tetap putih dan tanpa tambahan apa pun."),
    item(3, P_GRID, matrix(many(1), many(2), many(3), many(2), many(2), many(4), many(3), many(1), None), Q_GRID,
         [(many(4), "Empat lingkaran"), (many(3), "Tiga lingkaran"), (many(5), "Lima lingkaran"),
          (many(2), "Dua lingkaran"), (many(4, "square"), "Empat persegi")], 0,
         "Di setiap baris, jumlah lingkaran di kolom ketiga sama dengan jumlah kolom pertama ditambah kolom kedua: 1 + 2 = 3, 2 + 2 = 4. Baris ketiga: 3 + 1 = 4 lingkaran."),
    item(3, P_GRID, matrix([S("circle", "solid", size=50)], [S("square", size=50)], [S("triangle", "striped", size=50)],
                           [S("triangle", size=50)], [S("circle", "striped", size=50)], [S("square", "solid", size=50)],
                           [S("square", "striped", size=50)], [S("triangle", "solid", size=50)], None), Q_GRID,
         [([S("circle", size=50)], "Lingkaran putih"), ([S("circle", "solid", size=50)], "Lingkaran hitam"),
          ([S("circle", "striped", size=50)], "Lingkaran bergaris"), ([S("square", size=50)], "Persegi putih"),
          ([S("triangle", size=50)], "Segitiga putih")], 0,
         "Bentuk dan isi masing-masing muncul sekali di setiap baris dan kolom, tetapi dengan susunan berbeda. Baris ketiga sudah punya persegi dan segitiga, jadi bentuknya lingkaran. Isinya sudah ada bergaris dan hitam, jadi putih. Kolom ketiga (bergaris, hitam, putih) ikut cocok."),
    item(3, P_GRID, matrix(half(270), half(0), half(90), half(0), half(90), half(180), half(90), half(180), None), Q_GRID,
         [(half(270), "Bagian hitam di kiri"), (half(0), "Bagian hitam di atas"), (half(90), "Bagian hitam di kanan"),
          (half(180), "Bagian hitam di bawah"), ([S("circle", "solid", size=60)], "Lingkaran hitam penuh")], 0,
         "Dari kiri ke kanan, bagian hitam berputar 90° searah jarum jam, dan setiap baris dimulai satu langkah lebih jauh dari baris di atasnya. Baris ketiga: kanan, bawah, lalu kiri."),
]

TOPIC = {
    "section": "c5000000-0000-0000-0002-000000000005", "vol": 2, "sec": 5,
    "rename": {
        "name": "Figural (Pola Gambar)",
        "description": "Soal bergambar sesuai kisi 2026: deret gambar (serial), analogi gambar, dan penalaran matriks 3 × 3 dengan aturan putar, isi, jumlah, posisi, dan cermin.",
    },
    "_expect_items": {1: 8, 2: 8, 3: 10},
    "_expect_replaces": {
        "c5000000-0002-0005-0000-000000000001": (1, 1),
        "c5000000-0002-0005-0000-000000000002": (1, 2),
        "c5000000-0002-0005-0000-000000000003": (2, 3),
        "c5000000-0002-0005-0000-000000000004": (2, 4),
    },
    "items": [entry for entry in L1 + L2 + L3 if "sort" not in entry],
    # Slot lama di topik ini diganti di tempat. Id kartu tetap.
    "replaces": dict(zip(
        ["c5000000-0002-0005-0000-000000000001", "c5000000-0002-0005-0000-000000000002",
         "c5000000-0002-0005-0000-000000000003", "c5000000-0002-0005-0000-000000000004"],
        [entry for entry in L1 + L2 if "sort" in entry],
    )),
}
