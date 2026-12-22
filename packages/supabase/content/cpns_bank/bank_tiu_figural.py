# Bank Soal TIU: soal figural baru (serial, analogi, matriks). Gambar memakai
# bentuk yang sama dengan topik/figural_simbol.py. Semua gambar orisinal.
from topik.figural_simbol import (  # noqa: F401
    S, many, corner, spot, arrow, half, nested, arrow_dots, series, analogy, matrix,
    P_SERI, P_ANALOGI, P_GRID, Q_SERI, Q_SERI2, Q_ANALOGI, Q_GRID, ROWS3,
)

SLOTS = [3, 0, 4, 1, 2, 4, 1, 3, 0, 2]
_count = [0]


def item(level, pattern, figure, q, options, explanation):
    """options = [(gambar, keterangan)] × 5, jawaban benar di urutan pertama."""
    slot = SLOTS[_count[0] % len(SLOTS)]
    _count[0] += 1
    options = list(options)
    right = options.pop(0)
    options.insert(slot, right)
    return {
        "level": level, "pattern": pattern, "figure": figure, "q": q,
        "options": [text for _, text in options],
        "option_figures": [figure_ for figure_, _ in options],
        "key": slot, "explanation": explanation, "keep_order": True,
    }


def tri(rot, size):
    return [S("triangle", rot=rot, size=size)]


SERIAL = [
    item(1, P_SERI, series(arrow(0), arrow(45), arrow(90), arrow(135), None), Q_SERI,
         [(arrow(180), "Panah ke bawah"), (arrow(225), "Panah ke kiri bawah"), (arrow(135), "Panah ke kanan bawah"),
          (arrow(90), "Panah ke kanan"), (arrow(0), "Panah ke atas")],
         "Panah berputar 45° searah jarum jam tiap langkah: atas, kanan atas, kanan, kanan bawah. Berikutnya ke bawah."),
    item(1, P_SERI, series(many(2, "square", "empty"), many(3, "square", "empty"), many(4, "square", "empty"), many(5, "square", "empty"), None), Q_SERI,
         [(many(6, "square", "empty"), "Enam persegi putih"), (many(5, "square", "empty"), "Lima persegi putih"),
          (many(6, "square", "solid"), "Enam persegi hitam"), (many(6, "circle", "empty"), "Enam lingkaran putih"),
          (many(4, "square", "empty"), "Empat persegi putih")],
         "Jumlah persegi putih bertambah satu tiap langkah: 2, 3, 4, 5. Berikutnya enam persegi putih."),
    item(2, P_SERI, series(spot("kiri atas"), spot("tengah atas"), spot("kanan atas"), spot("kanan tengah"), None), Q_SERI2,
         [(spot("kanan bawah"), "Titik di kanan bawah"), (spot("pusat"), "Titik di pusat"), (spot("tengah bawah"), "Titik di tengah bawah"),
          (spot("kiri bawah"), "Titik di kiri bawah"), (spot("kanan atas"), "Titik di kanan atas")],
         "Titik berjalan menyusuri tepi bingkai searah jarum jam, satu petak tiap langkah: kiri atas, tengah atas, kanan atas, kanan tengah. Berikutnya kanan bawah."),
    item(2, P_SERI, series(half(0), half(180), half(90), half(270), None), Q_SERI,
         [(half(180), "Hitam di bawah"), (half(0), "Hitam di atas"), (half(90), "Hitam di kanan"),
          (half(270), "Hitam di kiri"), (half(45), "Hitam di kanan atas")],
         "Putarannya bergantian +180° lalu −90°: 0 → 180 → 90 → 270. Langkah berikutnya −90°, jadi bagian hitam di bawah (180°)."),
    item(2, P_SERI, series(many(1, "triangle", "solid"), many(2, "triangle", "empty"), many(3, "triangle", "solid"), many(4, "triangle", "empty"), None), Q_SERI,
         [(many(5, "triangle", "solid"), "Lima segitiga hitam"), (many(5, "triangle", "empty"), "Lima segitiga putih"),
          (many(4, "triangle", "solid"), "Empat segitiga hitam"), (many(5, "circle", "solid"), "Lima lingkaran hitam"),
          (many(6, "triangle", "empty"), "Enam segitiga putih")],
         "Dua aturan berjalan bersama: jumlah segitiga bertambah satu, dan warnanya bergantian hitam-putih. Berikutnya lima segitiga hitam."),
    item(3, P_SERI, series(arrow_dots(0, 5), arrow_dots(45, 4), arrow_dots(90, 3), arrow_dots(135, 2), None), Q_SERI,
         [(arrow_dots(180, 1), "Panah ke bawah, satu titik"), (arrow_dots(180, 2), "Panah ke bawah, dua titik"),
          (arrow_dots(135, 1), "Panah ke kanan bawah, satu titik"), (arrow_dots(225, 1), "Panah ke kiri bawah, satu titik"),
          (arrow_dots(90, 1), "Panah ke kanan, satu titik")],
         "Panah berputar 45° searah jarum jam dan jumlah titik berkurang satu tiap langkah. Setelah kanan bawah dengan dua titik, berikutnya ke bawah dengan satu titik."),
    item(3, P_SERI, series(nested("circle", "square", "solid"), nested("square", "triangle", "empty"), nested("triangle", "circle", "solid"), nested("circle", "square", "empty"), None), Q_SERI,
         [(nested("square", "triangle", "solid"), "Persegi berisi segitiga hitam"), (nested("square", "triangle", "empty"), "Persegi berisi segitiga putih"),
          (nested("triangle", "circle", "solid"), "Segitiga berisi lingkaran hitam"), (nested("square", "circle", "solid"), "Persegi berisi lingkaran hitam"),
          (nested("circle", "triangle", "solid"), "Lingkaran berisi segitiga hitam")],
         "Pasangan bentuk berulang tiap tiga langkah (lingkaran-persegi, persegi-segitiga, segitiga-lingkaran), sedangkan isi bentuk dalam bergantian hitam-putih. Langkah kelima: persegi berisi segitiga, dan warnanya hitam."),
    item(3, P_SERI, series(tri(0, 70), tri(90, 60), tri(180, 50), tri(270, 40), None), Q_SERI,
         [(tri(0, 30), "Segitiga kecil menghadap atas"), (tri(0, 70), "Segitiga besar menghadap atas"),
          (tri(90, 30), "Segitiga kecil menghadap kanan"), (tri(270, 30), "Segitiga kecil menghadap kiri"),
          (tri(0, 40), "Segitiga sedang menghadap atas")],
         "Segitiga berputar 90° searah jarum jam dan mengecil satu tingkat tiap langkah. Setelah menghadap kiri, berikutnya menghadap atas dengan ukuran paling kecil."),
]

ANALOGI = [
    item(1, P_ANALOGI, analogy([S("circle")], [S("circle", "solid")], [S("square")]), Q_ANALOGI,
         [([S("square", "solid")], "Persegi hitam"), ([S("square")], "Persegi putih"), ([S("circle", "solid")], "Lingkaran hitam"),
          ([S("triangle", "solid")], "Segitiga hitam"), ([S("square", "striped")], "Persegi bergaris")],
         "Gambar 1 ke gambar 2: bentuk tetap, isinya berubah dari putih menjadi hitam. Persegi putih menjadi persegi hitam."),
    item(1, P_ANALOGI, analogy(arrow(90), arrow(270), arrow(0)), Q_ANALOGI,
         [(arrow(180), "Panah ke bawah"), (arrow(0), "Panah ke atas"), (arrow(90), "Panah ke kanan"),
          (arrow(270), "Panah ke kiri"), (arrow(45), "Panah ke kanan atas")],
         "Panah berbalik arah (berputar 180°): kanan menjadi kiri. Maka atas menjadi bawah."),
    item(1, P_ANALOGI, analogy(many(2, "circle"), many(4, "circle"), many(3, "square")), Q_ANALOGI,
         [(many(6, "square"), "Enam persegi hitam"), (many(5, "square"), "Lima persegi hitam"), (many(6, "circle"), "Enam lingkaran hitam"),
          (many(6, "square", "empty"), "Enam persegi putih"), (many(4, "square"), "Empat persegi hitam")],
         "Jumlahnya menjadi dua kali lipat dengan bentuk dan warna tetap: 2 menjadi 4, jadi 3 persegi hitam menjadi 6 persegi hitam."),
    item(1, P_ANALOGI, analogy([S("triangle", size=28)], [S("triangle", size=70)], [S("circle", size=28)]), Q_ANALOGI,
         [([S("circle", size=70)], "Lingkaran besar"), ([S("circle", size=28)], "Lingkaran kecil"), ([S("square", size=70)], "Persegi besar"),
          ([S("circle", "solid", size=70)], "Lingkaran besar hitam"), ([S("circle", size=48)], "Lingkaran sedang")],
         "Bentuk tetap, ukurannya membesar dari kecil ke besar. Lingkaran kecil menjadi lingkaran besar, warnanya tetap putih."),
    item(2, P_ANALOGI, analogy(nested("square", "circle"), nested("circle", "square"), nested("triangle", "square")), Q_ANALOGI,
         [(nested("square", "triangle"), "Persegi berisi segitiga"), (nested("triangle", "square"), "Segitiga berisi persegi"),
          (nested("circle", "triangle"), "Lingkaran berisi segitiga"), (nested("square", "circle"), "Persegi berisi lingkaran"),
          (nested("triangle", "circle"), "Segitiga berisi lingkaran")],
         "Bentuk luar dan bentuk dalam bertukar tempat. Segitiga berisi persegi menjadi persegi berisi segitiga."),
    item(2, P_ANALOGI, analogy(arrow(0), arrow(90, "solid"), arrow(180)), Q_ANALOGI,
         [(arrow(270, "solid"), "Panah hitam ke kiri"), (arrow(270), "Panah putih ke kiri"), (arrow(90, "solid"), "Panah hitam ke kanan"),
          (arrow(0, "solid"), "Panah hitam ke atas"), (arrow(180, "solid"), "Panah hitam ke bawah")],
         "Dua perubahan sekaligus: panah berputar 90° searah jarum jam dan isinya menjadi hitam. Panah ke bawah menjadi panah hitam ke kiri."),
    item(2, P_ANALOGI, analogy(half(0), half(180), half(90)), Q_ANALOGI,
         [(half(270), "Hitam di kiri"), (half(90), "Hitam di kanan"), (half(0), "Hitam di atas"),
          (half(180), "Hitam di bawah"), (half(45), "Hitam di kanan atas")],
         "Bagian hitam pindah ke sisi seberangnya (berputar 180°): atas menjadi bawah, jadi kanan menjadi kiri."),
    item(2, P_ANALOGI, analogy(corner("kiri atas"), corner("kanan bawah"), corner("kanan atas")), Q_ANALOGI,
         [(corner("kiri bawah"), "Titik di sudut kiri bawah"), (corner("kanan atas"), "Titik di sudut kanan atas"),
          (corner("kiri atas"), "Titik di sudut kiri atas"), (corner("kanan bawah"), "Titik di sudut kanan bawah"),
          (corner("kiri bawah", "empty"), "Titik putih di sudut kiri bawah")],
         "Titik pindah ke sudut yang berseberangan secara diagonal. Kanan atas berseberangan dengan kiri bawah, dan warnanya tetap hitam."),
    item(3, P_ANALOGI, analogy(many(2, "triangle", "empty"), many(3, "triangle", "solid"), many(4, "circle", "empty")), Q_ANALOGI,
         [(many(5, "circle", "solid"), "Lima lingkaran hitam"), (many(5, "circle", "empty"), "Lima lingkaran putih"),
          (many(4, "circle", "solid"), "Empat lingkaran hitam"), (many(6, "circle", "solid"), "Enam lingkaran hitam"),
          (many(5, "triangle", "solid"), "Lima segitiga hitam")],
         "Dua perubahan: jumlah bertambah satu dan warna berubah dari putih menjadi hitam, sedangkan bentuknya tetap. Empat lingkaran putih menjadi lima lingkaran hitam."),
    item(3, P_ANALOGI, analogy([S("polygon", sides=6)], [S("polygon", sides=4)], [S("polygon", sides=7)]), Q_ANALOGI,
         [([S("polygon", sides=5)], "Segi lima"), ([S("polygon", sides=6)], "Segi enam"), ([S("polygon", sides=4)], "Segi empat"),
          ([S("polygon", sides=7)], "Segi tujuh"), ([S("polygon", "solid", sides=5)], "Segi lima hitam")],
         "Banyak sisi berkurang dua: segi enam menjadi segi empat. Maka segi tujuh menjadi segi lima, warnanya tetap putih."),
    item(3, P_ANALOGI, analogy(arrow_dots(0, 1), arrow_dots(180, 3), arrow_dots(90, 2)), Q_ANALOGI,
         [(arrow_dots(270, 4), "Panah ke kiri, empat titik"), (arrow_dots(90, 4), "Panah ke kanan, empat titik"),
          (arrow_dots(270, 3), "Panah ke kiri, tiga titik"), (arrow_dots(270, 2), "Panah ke kiri, dua titik"),
          (arrow_dots(180, 4), "Panah ke bawah, empat titik")],
         "Panah berbalik arah (180°) dan jumlah titik bertambah dua. Panah ke kanan dengan dua titik menjadi panah ke kiri dengan empat titik."),
]

FILLS = ["empty", "striped", "solid"]
CORNERS = ["kiri atas", "kanan atas", "kanan bawah", "kiri bawah"]
LATIN = [["circle", "square", "triangle"], ["square", "triangle", "circle"], ["triangle", "circle", "square"]]


def grid(cell, missing=(2, 2)):
    return matrix(*[cell(r, c) if (r, c) != missing else None for r in range(3) for c in range(3)])


MATRIKS = [
    item(1, P_GRID, grid(lambda r, c: [S(ROWS3[r], FILLS[c], size=50)]), Q_GRID,
         [([S("triangle", "solid", size=50)], "Segitiga hitam"), ([S("triangle", "striped", size=50)], "Segitiga bergaris"),
          ([S("square", "solid", size=50)], "Persegi hitam"), ([S("circle", "solid", size=50)], "Lingkaran hitam"),
          ([S("triangle", size=50)], "Segitiga putih")],
         "Bentuk ditentukan baris (lingkaran, persegi, segitiga), isi ditentukan kolom (putih, bergaris, hitam). Sel kanan bawah: segitiga hitam."),
    item(1, P_GRID, grid(lambda r, c: many(c + 1, ROWS3[r], "solid")), Q_GRID,
         [(many(3, "triangle", "solid"), "Tiga segitiga hitam"), (many(2, "triangle", "solid"), "Dua segitiga hitam"),
          (many(3, "square", "solid"), "Tiga persegi hitam"), (many(3, "triangle", "empty"), "Tiga segitiga putih"),
          (many(4, "triangle", "solid"), "Empat segitiga hitam")],
         "Jumlah bentuk mengikuti kolom (1, 2, 3) dan jenis bentuk mengikuti baris. Baris ketiga kolom ketiga: tiga segitiga hitam."),
    item(1, P_GRID, grid(lambda r, c: arrow(c * 90)), Q_GRID,
         [(arrow(180), "Panah ke bawah"), (arrow(90), "Panah ke kanan"), (arrow(0), "Panah ke atas"),
          (arrow(270), "Panah ke kiri"), (arrow(180, "solid"), "Panah hitam ke bawah")],
         "Setiap baris berisi urutan yang sama: atas, kanan, bawah. Sel terakhir panah putih ke bawah."),
    item(1, P_GRID, grid(lambda r, c: [S(ROWS3[r], size=[28, 44, 64][c])]), Q_GRID,
         [([S("triangle", size=64)], "Segitiga besar"), ([S("triangle", size=44)], "Segitiga sedang"), ([S("triangle", size=28)], "Segitiga kecil"),
          ([S("square", size=64)], "Persegi besar"), ([S("triangle", "solid", size=64)], "Segitiga besar hitam")],
         "Ukuran membesar dari kolom kiri ke kanan, bentuk mengikuti baris. Sel kanan bawah: segitiga besar berwarna putih."),
    item(2, P_GRID, grid(lambda r, c: [S(LATIN[r][c], FILLS[r], size=50)]), Q_GRID,
         [([S("square", "solid", size=50)], "Persegi hitam"), ([S("square", "striped", size=50)], "Persegi bergaris"),
          ([S("circle", "solid", size=50)], "Lingkaran hitam"), ([S("triangle", "solid", size=50)], "Segitiga hitam"),
          ([S("square", size=50)], "Persegi putih")],
         "Tiap baris dan kolom memuat lingkaran, persegi, dan segitiga tepat sekali, jadi sel kosong harus persegi. Isi ditentukan baris: baris ketiga hitam."),
    item(2, P_GRID, grid(lambda r, c: half((r * 90 + c * 90) % 360)), Q_GRID,
         [(half(0), "Hitam di atas"), (half(90), "Hitam di kanan"), (half(180), "Hitam di bawah"),
          (half(270), "Hitam di kiri"), (half(45), "Hitam di kanan atas")],
         "Setiap langkah ke kanan bagian hitam berputar 90°, dan setiap baris mulai 90° lebih jauh. Baris ketiga: bawah, kiri, lalu kembali ke atas."),
    item(2, P_GRID, grid(lambda r, c: many(r + c + 1)), Q_GRID,
         [(many(5), "Lima lingkaran hitam"), (many(4), "Empat lingkaran hitam"), (many(6), "Enam lingkaran hitam"),
          (many(5, "circle", "empty"), "Lima lingkaran putih"), (many(5, "square", "solid"), "Lima persegi hitam")],
         "Jumlah lingkaran bertambah satu ke kanan dan satu ke bawah. Baris ketiga: 3, 4, lalu 5 lingkaran hitam."),
    item(2, P_GRID, grid(lambda r, c: corner(CORNERS[(r + c) % 4])), Q_GRID,
         [(corner("kiri atas"), "Titik di sudut kiri atas"), (corner("kanan atas"), "Titik di sudut kanan atas"),
          (corner("kanan bawah"), "Titik di sudut kanan bawah"), (corner("kiri bawah"), "Titik di sudut kiri bawah"),
          (corner("kiri atas", "empty"), "Titik putih di sudut kiri atas")],
         "Titik bergeser satu sudut searah jarum jam setiap langkah ke kanan, dan tiap baris mulai satu sudut lebih jauh. Baris ketiga: kanan bawah, kiri bawah, lalu kiri atas."),
    item(3, P_GRID, matrix(*[None if (r, c) == (2, 2) else many(n, ROWS3[r], "solid")
                             for r, row in enumerate([[1, 2, 3], [2, 2, 4], [2, 3, 5]]) for c, n in enumerate(row)]), Q_GRID,
         [(many(5, "triangle", "solid"), "Lima segitiga hitam"), (many(4, "triangle", "solid"), "Empat segitiga hitam"),
          (many(6, "triangle", "solid"), "Enam segitiga hitam"), (many(5, "square", "solid"), "Lima persegi hitam"),
          (many(5, "triangle", "empty"), "Lima segitiga putih")],
         "Jumlah di kolom ketiga sama dengan jumlah kolom pertama ditambah kolom kedua: 1 + 2 = 3 dan 2 + 2 = 4. Baris ketiga 2 + 3 = 5 segitiga hitam."),
    item(3, P_GRID, grid(lambda r, c: arrow(r * 90, FILLS[(r + c) % 3])), Q_GRID,
         [(arrow(180, "striped"), "Panah bergaris ke bawah"), (arrow(180, "solid"), "Panah hitam ke bawah"),
          (arrow(180), "Panah putih ke bawah"), (arrow(90, "striped"), "Panah bergaris ke kanan"),
          (arrow(270, "striped"), "Panah bergaris ke kiri")],
         "Arah panah ditentukan baris (atas, kanan, bawah). Isinya berurutan putih, bergaris, hitam dan bergeser satu langkah di tiap baris. Baris ketiga: hitam, putih, lalu bergaris."),
    item(3, P_GRID, grid(lambda r, c: nested(ROWS3[r], ROWS3[(c + 1) % 3]), missing=(1, 1)), Q_GRID,
         [(nested("square", "triangle"), "Persegi berisi segitiga"), (nested("square", "circle"), "Persegi berisi lingkaran"),
          (nested("triangle", "square"), "Segitiga berisi persegi"), (nested("square", "square"), "Persegi berisi persegi"),
          (nested("circle", "triangle"), "Lingkaran berisi segitiga")],
         "Bentuk luar ditentukan baris (lingkaran, persegi, segitiga), bentuk dalam ditentukan kolom (persegi, segitiga, lingkaran). Sel tengah ada di baris kedua dan kolom kedua: persegi berisi segitiga."),
]
