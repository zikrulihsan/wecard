"""Bangun seed_bank_soal_skd.sql: seri "Bank Soal SKD CPNS", satu dek per jenis soal.

    python3 -I packages/supabase/content/cpns_bank/bank_build.py

Bank Soal terpisah dari jalur level (path_level kosong). Isinya soal jalur yang
dipilah per jenis (tiu.py, topik/*) ditambah soal baru di bank_tiu.py dan
bank_tiu_figural.py. Tiap dek diurutkan dari mudah ke sulit; 3 soal pertama
tiap dek gratis sebagai contoh. Hasil juga ditulis ke
apps/web/src/content/bank-soal-pratinjau.json untuk halaman pratinjau.
"""

from __future__ import annotations

import json
import pathlib
import re
import sys
from collections import Counter, defaultdict

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import build  # noqa: E402
import bank_tiu  # noqa: E402
import bank_tiu_figural  # noqa: E402

OUT = HERE.parent.parent / "seed_bank_soal_skd.sql"
REVIEW_OUT = HERE.parents[3] / "apps" / "web" / "src" / "content" / "bank-soal-pratinjau.json"

SERIES_ID = "c5100000-0000-0000-0000-000000000001"
SERIES = {
    "slug": "bank-soal-skd-cpns",
    "name": "Bank Soal SKD CPNS",
    "description": "Latihan per jenis soal: satu dek hanya berisi satu bentuk soal, misalnya tabel, kecukupan data, atau matriks gambar, supaya kamu bisa fokus pada bagian yang paling lemah. Pilihan ganda A–E dengan pembahasan dan cara cepatnya.",
    "theme": "indigo",
    "price": 25000,
    "sort": 3,
}
VOLUMES = {
    "tiu": {
        "id": "c5100000-0000-0000-0000-000000000012", "volume": 1, "slug": "bank-soal-skd-cpns-tiu",
        "name": "Bank Soal SKD CPNS · Vol. 1: TIU per Jenis Soal",
        "description": "14 dek TIU: tabel, kecukupan data, perbandingan x dan y, perkiraan, kombinasi hitung, deret, tabel angka, soal cerita, silogisme, analitis, penalaran induktif, dan tiga jenis figural.",
        "price": 10000, "sort": 41, "theme": "indigo",
    },
}
FREE_PER_DECK = 3
TARGET = {"penalaran-induktif": 30}
DEFAULT_TARGET = 20


def deck_of(slug: str, item: dict) -> str:
    """Pilah soal jalur TIU ke dek Bank Soal menurut jenisnya."""
    pattern = (item.get("pattern") or "").lower()
    options = " | ".join(item["options"]).lower()
    if slug == "figural-simbol":
        return {"series": "figural-serial", "analogy": "figural-analogi", "matrix": "figural-matriks"}[item["figure"]["kind"]]
    if slug == "penalaran-induktif":
        return "penalaran-induktif"
    if slug == "logika":
        return "analitis" if any(k in pattern for k in ("jadwal", "posisi", "urutan", "analitis", "susunan")) else "silogisme"
    if slug == "numerik":
        if pattern.startswith("pola grid"):
            return "tabel-angka"
        return "deret-angka" if any(k in pattern for k in ("deret", "suku ke-n")) else "soal-cerita"
    if slug == "perbandingan-hitung-cepat":
        if "cukup" in options:
            return "kecukupan-data"
        if pattern.startswith("perkiraan"):
            return "perkiraan-terdekat"
        if pattern.startswith("tabel"):
            return "tabel-grafik"
        if pattern.startswith("kombinasi"):
            return "hitung-hasil-sama"
        if pattern.startswith("perbandingan"):
            return "perbandingan-x-y"
        return "soal-cerita"
    raise ValueError(f"topik tidak dikenal: {slug}")


def number(text: str) -> float:
    return float(text.replace(".", "").replace(",", "."))


def perkiraan_items(errors: list[str]) -> list[dict]:
    items = []
    for level, expr, options, key, explanation in bank_tiu.PERKIRAAN:
        py = expr.replace(".", "").replace(",", ".").replace("×", "*").replace("÷", "/").replace("³", "**3").replace("²", "**2").replace("%", "/100").replace("−", "-")
        py = re.sub(r"√([0-9.]+)", r"(\1**0.5)", py)
        exact = eval(py, {})  # noqa: S307 (ekspresi angka dari data sendiri)
        nearest = min(range(5), key=lambda i: abs(number(options[i]) - exact))
        if nearest != key:
            errors.append(f"perkiraan {expr}: terdekat {options[nearest]}, bukan {options[key]} (nilai {exact:.3f})")
        items.append({"level": level, "pattern": bank_tiu.P_PT, "q": f"Nilai yang paling mendekati {expr} adalah…",
                      "options": options, "key": key, "explanation": explanation})
    return items


def grid_items(errors: list[str]) -> list[dict]:
    items = []
    for (level, rows, rule, answer, options, extra), fn in zip(bank_tiu.GRID, bank_tiu.GRID_RULES):
        filled = []
        for row in rows:
            values = [answer if cell == "?" else cell for cell in row]
            a, b, c = (int(v) for v in values)
            if fn(a, b) != c:
                errors.append(f"tabel angka {rows}: baris {values} tidak memenuhi {rule}")
            filled.append(values)
        if answer not in options:
            errors.append(f"tabel angka {rows}: jawaban {answer} tidak ada di pilihan")
        known = [r for r in rows if "?" not in r]
        examples = " dan ".join(f"{r[0]}, {r[1]} → {r[2]}" for r in known)
        items.append({
            "level": level, "pattern": bank_tiu.P_GRID + extra,
            "table": {"caption": "Setiap baris mengikuti aturan yang sama", "headers": ["Kolom 1", "Kolom 2", "Kolom 3"], "rows": rows},
            "q": "Bilangan yang tepat untuk menggantikan tanda tanya adalah…",
            "options": options, "key": options.index(answer),
            "explanation": f"Aturannya {rule}, terlihat dari baris lengkap ({examples}). Dengan aturan itu, tanda tanya diisi {answer}.",
        })
    return items


def collect(errors: list[str]) -> dict[str, list[dict]]:
    decks: dict[str, list[dict]] = defaultdict(list)
    tiu = build.load("tiu")
    for slug, topic in tiu.TOPICS.items():
        for raw in [*topic["items"], *topic.get("replaces", {}).values()]:
            item = dict(build.normalize(raw))
            item.pop("sort", None)
            decks[deck_of(slug, item)].append(item)
    for deck, items in bank_tiu.LAMA.items():
        decks[deck].extend(items)
    for item in bank_tiu.SAMA:
        decks["hitung-hasil-sama"].append({"pattern": bank_tiu.P_SAMA, **item})
    decks["tabel-grafik"].extend(bank_tiu.TABEL)
    decks["kecukupan-data"].extend(bank_tiu.KECUKUPAN)
    decks["perbandingan-x-y"].extend(bank_tiu.PERBANDINGAN)
    decks["perkiraan-terdekat"].extend(perkiraan_items(errors))
    decks["tabel-angka"].extend(grid_items(errors))
    decks["deret-angka"].extend(bank_tiu.DERET)
    decks["soal-cerita"].extend(bank_tiu.CERITA)
    decks["silogisme"].extend(bank_tiu.SILOGISME)
    decks["analitis"].extend(bank_tiu.ANALITIS)
    decks["figural-serial"].extend(bank_tiu_figural.SERIAL)
    decks["figural-analogi"].extend(bank_tiu_figural.ANALOGI)
    decks["figural-matriks"].extend(bank_tiu_figural.MATRIKS)
    return decks


def main() -> int:
    errors: list[str] = []
    decks = collect(errors)
    names = {slug: (name, description) for slug, name, description in bank_tiu.DECKS}
    for slug in decks:
        if slug not in names:
            errors.append(f"dek {slug} tidak ada di DECKS")
    volume = VOLUMES["tiu"]
    sql = build.sql
    lines = [
        "INSERT INTO series (id, slug, name, description, theme, language, price_idr, sort_order) VALUES\n"
        f"  ({sql(SERIES_ID)}, {sql(SERIES['slug'])}, {sql(SERIES['name'])}, {sql(SERIES['description'])}, {sql(SERIES['theme'])}, 'id', {SERIES['price']}, {SERIES['sort']})\n"
        "ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, price_idr = EXCLUDED.price_idr;",
        "\n-- Vol. 1: TIU",
        "INSERT INTO categories (id, slug, name, description, is_free, price_idr, sort_order, theme, mode, language, series_id, volume) VALUES\n"
        f"  ({sql(volume['id'])}, {sql(volume['slug'])}, {sql(volume['name'])}, {sql(volume['description'])}, false, {volume['price']}, {volume['sort']}, {sql(volume['theme'])}, 'kuis', 'id', {sql(SERIES_ID)}, {volume['volume']})\n"
        "ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, price_idr = EXCLUDED.price_idr;",
    ]
    review = []
    summary = []
    positions: Counter[int] = Counter()
    total = 0
    for sec, (slug, name, description) in enumerate(bank_tiu.DECKS, start=1):
        items = sorted(decks.get(slug, []), key=lambda item: item["level"])
        target = TARGET.get(slug, DEFAULT_TARGET)
        if len(items) != target:
            errors.append(f"dek {slug}: {len(items)} soal, seharusnya {target}")
        questions = Counter(item["q"] + json.dumps(item.get("table") or item.get("figure") or item.get("statements") or item.get("passage"), sort_keys=True, ensure_ascii=False) for item in items)
        for q, count in questions.items():
            if count > 1:
                errors.append(f"dek {slug}: soal ganda {q[:60]}")
        section_id = f"c5100000-0000-0000-0001-{sec:012d}"
        lines.append(
            f"\n-- {slug}\nINSERT INTO sections (id, category_id, slug, name, description, icon, sort_order) VALUES "
            f"({sql(section_id)}, {sql(volume['id'])}, {sql('tiu-' + slug)}, {sql(name)}, {sql(description)}, NULL, {sec})\n"
            "ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;"
        )
        rows = []
        for index, item in enumerate(items, start=1):
            where = f"bank/{slug} #{index}"
            details = build.card_details(item, where, errors)
            positions[details["correctIndex"]] += 1
            card_id = f"c5100000-0001-{sec:04d}-0000-{index:012d}"
            level = item["level"]
            free = index <= FREE_PER_DECK
            rows.append(
                f"  ({sql(card_id)}, {sql(section_id)}, 'multiple_choice', {sql(build.DIFFICULTY[level])}, {build.CARD_LEVEL[level]}, "
                f"{sql(item['q'])}, {sql(json.dumps(details, ensure_ascii=False))}::jsonb, {index}, {str(free).lower()})"
            )
            review.append({
                "id": card_id, "content_text": item["q"], "card_type": "multiple_choice",
                "difficulty": build.DIFFICULTY[level], "special_kind": None, "level": build.CARD_LEVEL[level],
                "details": details, "section_name": name, "section_slug": "tiu-" + slug, "materi": "TIU",
                "path_level": None, "sort": index, "order": sec, "free": free,
            })
            total += 1
        lines.append(
            "INSERT INTO cards (id, section_id, card_type, difficulty, level, content_text, details, sort_order, is_free_preview) VALUES\n"
            + ",\n".join(rows)
            + "\nON CONFLICT (id) DO UPDATE SET section_id = EXCLUDED.section_id, difficulty = EXCLUDED.difficulty, level = EXCLUDED.level,"
            " content_text = EXCLUDED.content_text, details = EXCLUDED.details, sort_order = EXCLUDED.sort_order, is_free_preview = EXCLUDED.is_free_preview;"
        )
        levels = Counter(item["level"] for item in items)
        summary.append(f"-- TIU {slug}: {len(items)} soal (level {dict(sorted(levels.items()))})")
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    header = f"""-- ============================================================
-- BANK SOAL SKD CPNS ({total} soal), seri terpisah dari jalur level.
-- DIBUAT OTOMATIS dari packages/supabase/content/cpns_bank/bank_build.py.
-- Jangan diedit langsung: ubah datanya lalu jalankan bank_build.py lagi.
--
-- Satu dek (section) per jenis soal, diurutkan dari mudah ke sulit.
-- {FREE_PER_DECK} soal pertama tiap dek gratis sebagai contoh. Aman dijalankan
-- ulang (upsert). Tidak bergantung pada seed jalur level.
-- ============================================================
{chr(10).join(summary)}
"""
    OUT.write_text(header + "\n".join(lines) + "\n", encoding="utf-8")
    REVIEW_OUT.write_text(json.dumps(review, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{total} soal → {OUT.name}")
    print("Sebaran kunci jawaban (A–E):", [positions[i] for i in range(5)])
    for line in summary:
        print(line[3:])
    return 0


if __name__ == "__main__":
    sys.exit(main())
