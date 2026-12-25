"""Bangun seed_cpns_bank_soal.sql dari data soal di folder ini.

    python3 packages/supabase/content/cpns_bank/build.py

Data per materi ada di twk.py, tiu.py, tkp.py. Tiap topik:
    section  id section yang sudah ada (seed_cpns.sql / seed_cpns_kisi_2026.sql)
    vol, sec nomor untuk id kartu
    items    daftar soal

Soal pilihan ganda:  (level, soal, [5 pilihan], indeks_benar, pembahasan[, "cek: ..."])
Soal TKP (berpoin):  (level, soal, [5 pilihan], [5 poin 1–5], pembahasan[, "cek: ..."])

level = level jalur (1 mudah, 2 sedang, 3 sulit). Untuk TWK, semua soal
berbobot SKD dan level ditentukan jenis soalnya, bukan pengecohnya:
    1  satu kasus, satu nilai atau aturan
    2  membandingkan beberapa hal: pernyataan bernomor, tabel, "paling bertentangan"
    3  menganalisis: menanggapi pendapat, prosedur hukum, kepentingan berbenturan
Perkiraan terdekat di TIU juga begitu: 1 satu perkalian/pembagian atau persen,
2 dua operasi, akar, atau kuadrat, 3 beberapa pembulatan sekaligus. Isi
"jebakan" dengan hitungan yang membulatkan semua angka; bank_build.py
memastikan hasilnya jatuh di pilihan yang salah.
Bahasa Indonesia: 1 ejaan dan kata baku, 2 kalimat efektif dan kepaduan,
3 isi dan simpulan paragraf. Elemen ke-6 opsional,
catatan fakta yang perlu dicek; dikumpulkan ke PERLU_DICEK.md.

Soal format baru (stimulus gaya SKD) boleh ditulis sebagai dict, lihat
format_baru.py: level, q, options, key, explanation, dan opsional pattern,
passage, table, statements, keep_order, cek, dan sumber (rujukan fakta yang
sudah dicek; tidak masuk PERLU_DICEK.md).

Topik juga boleh punya:
    rename    {"name", "description"} untuk memperbarui section-nya
    replaces  {id kartu lama: soal dict + "sort"} untuk menulis ulang kartu
              dari seed lain (mis. seed_cpns_kisi_2026.sql) di slot yang sama Contoh di format_baru.py juga
ditulis ke apps/web/src/content/cpns-contoh-format.json untuk halaman contoh.

Seri Bank Soal (satu dek per jenis soal, tanpa jalur level) dibangun terpisah
oleh bank_build.py, yang memakai ulang soal di sini. Jalankan keduanya setelah
mengubah soal TIU supaya seed_bank_soal_skd.sql ikut diperbarui.
"""

from __future__ import annotations

import importlib.util
import hashlib
import json
import random
import pathlib
import sys
from collections import Counter

HERE = pathlib.Path(__file__).resolve().parent
# Data materi boleh memakai konstanta dari format_baru.py (pilihan baku, tabel).
sys.path.insert(0, str(HERE))
OUT = HERE.parent.parent / "seed_cpns_bank_soal.sql"
SAMPLES_OUT = HERE.parents[3] / "apps" / "web" / "src" / "content" / "cpns-contoh-format.json"
# Semua soal bank, untuk halaman pratinjau yang tidak membaca database.
REVIEW_OUT = HERE.parents[3] / "apps" / "web" / "src" / "content" / "cpns-pratinjau.json"
STIMULUS = ("pattern", "passage", "table", "statements", "figure")
CHECK = HERE / "PERLU_DICEK.md"
MATERI = ["twk", "tiu", "tkp"]
DIFFICULTY = {1: "easy", 2: "medium", 3: "hard"}
CARD_LEVEL = {1: 2, 2: 3, 3: 4}


def load(name: str):
    spec = importlib.util.spec_from_file_location(name, HERE / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)  # type: ignore[union-attr]
    return module


def keep_order(options: list[str]) -> bool:
    """Pilihan yang urutannya bermakna (angka, pasal, ordinal) tidak diacak."""
    firsts = {option.split()[0] for option in options}
    return (
        all(option[:1].isdigit() for option in options)
        or len(firsts) == 1
        or any("tidak dapat ditentukan" in option.lower() for option in options)
        # Pilihan baku kecukupan data selalu berurutan A–E seperti di SKD.
        or any(option.startswith("Pernyataan (1) saja") for option in options)
    )


def shuffle_order(seed: str, options: list[str], force: bool = False) -> list[int]:
    """Urutan acak yang tetap (sama tiap build) supaya kunci jawaban tersebar."""
    order = list(range(5))
    if force or not keep_order(options):
        random.Random(hashlib.sha256(seed.encode()).hexdigest()).shuffle(order)
    return order


def shuffled(question: str, options: list[str], key):
    """Acak urutan pilihan secara tetap (sama tiap build) supaya kunci jawaban tersebar."""
    order = shuffle_order(question, options)
    new_options = [options[i] for i in order]
    if isinstance(key, list):
        return new_options, [key[i] for i in order]
    return new_options, order.index(key)


FIGURE_SHAPES = {"circle", "square", "triangle", "diamond", "star", "arrow", "polygon", "half", "line", "cross", "frame"}
FIGURE_FILLS = {"solid", "empty", "striped"}


def check_panel(panel, where: str, errors: list[str]) -> None:
    if not isinstance(panel, list) or not panel:
        errors.append(f"{where}: panel gambar kosong")
        return
    for shape in panel:
        if shape.get("shape") not in FIGURE_SHAPES:
            errors.append(f"{where}: bentuk {shape.get('shape')!r}")
        if shape.get("fill", "empty") not in FIGURE_FILLS:
            errors.append(f"{where}: isi {shape.get('fill')!r}")
        for field, low, high in (("x", 0, 100), ("y", 0, 100), ("size", 4, 96)):
            if field in shape and not low <= shape[field] <= high:
                errors.append(f"{where}: {field} {shape[field]} di luar {low}–{high}")


def canon(panel) -> str:
    """Bentuk baku sebuah panel, untuk memastikan lima gambar pilihan berbeda."""
    def norm(shape):
        data = {"x": 50, "y": 50, "size": 56, "fill": "empty", "rotate": 0, **shape}
        data["rotate"] = data["rotate"] % 360
        if data["shape"] in ("circle", "frame"):
            data["rotate"] = 0
        if data["shape"] in ("line",):
            data["rotate"] %= 180
        if data["shape"] in ("square", "cross"):
            data["rotate"] %= 90
        if data["shape"] == "diamond":
            data["rotate"] %= 180
        if data["shape"] in ("line", "cross", "half", "frame"):
            data["fill"] = "-"
        return json.dumps(data, sort_keys=True)
    return json.dumps(sorted(norm(shape) for shape in panel))


def normalize(item) -> dict:
    """Tuple lama atau dict baru → dict seragam."""
    if isinstance(item, dict):
        return item
    data = {"level": item[0], "q": item[1], "options": item[2], "key": item[3], "explanation": item[4]}
    if len(item) > 5:
        data["cek"] = item[5]
    return data


def card_details(item: dict, where: str, errors: list[str]) -> dict:
    """Validasi satu soal dan bentuk kolom details-nya."""
    level, question, options = item["level"], item["q"], list(item["options"])
    if level not in DIFFICULTY:
        errors.append(f"{where}: level {level}")
    if len(options) != 5 or len(set(options)) != 5:
        errors.append(f"{where}: pilihan harus 5 dan berbeda")
    figures = item.get("option_figures")
    if item.get("keep_order"):
        key = item["key"]
        order = list(range(5))
    else:
        # Soal figural sering berkalimat sama; gambarnya ikut menentukan urutan acak.
        seed = question + (json.dumps(item.get("figure"), sort_keys=True) if item.get("figure") else "")
        # Pilihan bergambar tidak punya urutan bermakna, jadi selalu diacak.
        order = shuffle_order(seed, options, force=figures is not None)
        options = [options[i] for i in order]
        key = [item["key"][i] for i in order] if isinstance(item["key"], list) else order.index(item["key"])
    details: dict = {}
    for field in ("passage", "table", "statements"):
        if item.get(field):
            details[field] = item[field]
    if item.get("statements") and len(item["statements"]) > 5:
        errors.append(f"{where}: pernyataan bernomor paling banyak 5")
    if item.get("figure"):
        figure = item["figure"]
        panels = figure.get("panels", [])
        expected = {"matrix": 9, "analogy": 4}.get(figure.get("kind"))
        if figure.get("kind") not in ("series", "analogy", "matrix"):
            errors.append(f"{where}: jenis gambar {figure.get('kind')!r}")
        if expected and len(panels) != expected:
            errors.append(f"{where}: gambar {figure.get('kind')} harus {expected} panel")
        if sum(panel is None for panel in panels) != 1:
            errors.append(f"{where}: harus ada tepat satu panel tanda tanya")
        for n, panel in enumerate(panels):
            if panel is not None:
                check_panel(panel, f"{where} panel {n + 1}", errors)
        details["figure"] = figure
    if figures is not None:
        if len(figures) != 5:
            errors.append(f"{where}: gambar pilihan harus 5")
        else:
            for n, panel in enumerate(figures):
                check_panel(panel, f"{where} pilihan {n + 1}", errors)
            if len({canon(panel) for panel in figures}) != 5:
                errors.append(f"{where}: lima gambar pilihan harus berbeda")
            figure = item.get("figure")
            if figure:
                answer = canon(figures[item["key"] if not isinstance(item["key"], list) else 0])
                shown = [canon(panel) for panel in figure["panels"] if panel is not None]
                if figure["kind"] == "series" and answer in shown[-1:]:
                    errors.append(f"{where}: jawaban sama dengan gambar terakhir deret")
            details["optionFigures"] = [figures[i] for i in order]
    table = item.get("table")
    if table and any(len(row) != len(table["headers"]) for row in table["rows"]):
        errors.append(f"{where}: baris tabel tidak selebar header")
    details["options"] = options
    if isinstance(key, list):
        if len(key) != 5 or sorted(key) != [1, 2, 3, 4, 5]:
            errors.append(f"{where}: poin TKP harus 1–5 masing-masing sekali")
        details["correctIndex"] = key.index(max(key))
        details["scores"] = key
    else:
        if not 0 <= key < 5:
            errors.append(f"{where}: indeks benar {key}")
        details["correctIndex"] = key
    details["explanation"] = item["explanation"]
    if item.get("pattern"):
        details["pattern"] = item["pattern"]
    return details


def build_samples(errors: list[str]) -> int:
    """Contoh format baru → JSON untuk halaman contoh (belum ke database)."""
    path = HERE / "format_baru.py"
    if not path.exists():
        return 0
    rows = []
    seen: set[str] = set()
    for index, item in enumerate(load("format_baru").SAMPLES, start=1):
        where = f"format_baru #{index}"
        if item["q"] in seen and not (item.get("passage") or item.get("table") or item.get("statements")):
            errors.append(f"{where}: soal ganda")
        seen.add(item["q"])
        rows.append({
            "id": f"contoh-{index:03d}",
            "content_text": item["q"],
            "card_type": "multiple_choice",
            "difficulty": DIFFICULTY.get(item["level"], "easy"),
            "special_kind": None,
            "level": CARD_LEVEL.get(item["level"], 3),
            "details": card_details(item, where, errors),
            "section_name": item["format"],
            "section_slug": item["format"].lower().replace(" · ", "-").replace(" ", "-"),
        })
    if not errors:
        SAMPLES_OUT.parent.mkdir(parents=True, exist_ok=True)
        SAMPLES_OUT.write_text(json.dumps(rows, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return len(rows)


_ORDER: dict[str, int] = {}


def review_row(materi: str, slug: str, topic: dict, card_id: str, item: dict, details: dict, sort: int) -> dict:
    """Satu soal untuk pratinjau: bentuknya sama dengan baris kartu dari database."""
    order = _ORDER.setdefault(f"{materi}/{slug}", len(_ORDER))
    return {
        "id": card_id,
        "content_text": item["q"],
        "card_type": "multiple_choice",
        "difficulty": DIFFICULTY.get(item["level"], "easy"),
        "special_kind": None,
        "level": CARD_LEVEL.get(item["level"], 3),
        "details": details,
        "section_name": (topic.get("rename") or {}).get("name", slug),
        "section_slug": slug,
        "materi": materi.upper(),
        "path_level": item["level"],
        "sort": sort,
        "order": order,
    }


def sql(text: str) -> str:
    return "'" + text.replace("'", "''") + "'"


def main() -> int:
    import bank_decks  # jenis soal tiap kartu, untuk mode "Per jenis soal"

    lines: list[str] = []
    checks: list[str] = []
    errors: list[str] = []
    summary: list[str] = []
    positions: Counter[int] = Counter()
    review: list[dict] = []
    total = 0
    for name in MATERI:
        path = HERE / f"{name}.py"
        if not path.exists():
            continue
        module = load(name)
        lines.append(f"\n-- {name.upper()}")
        for slug, topic in module.TOPICS.items():
            items = topic["items"]
            per_level = Counter(normalize(item)["level"] for item in [*items, *topic.get("replaces", {}).values()])
            replaced = len(topic.get("replaces", {}))
            note = f", {replaced} menulis ulang kartu kisi" if replaced else ""
            summary.append(f"-- {name.upper()} {slug}: +{len(items)} soal{note} (level {dict(sorted(per_level.items()))})")
            seen: set[str] = set()
            rows = []
            for index, raw in enumerate(items, start=1):
                item = normalize(raw)
                level, question = item["level"], item["q"]
                where = f"{name}/{slug} #{index}"
                if question in seen and not any(item.get(field) for field in STIMULUS[1:]):
                    errors.append(f"{where}: soal ganda")
                seen.add(question)
                details = card_details(item, where, errors)
                details["deck"] = bank_decks.deck_for(name, slug, index - 1, item)
                positions[details["correctIndex"]] += 1
                if item.get("cek"):
                    checks.append(f"- **{name.upper()} · {slug} #{index}** — {question[:90]}…  \n  {item['cek']}")
                card_id = f"c5000000-{topic['vol']:04d}-{topic['sec']:04d}-0001-{index:012d}"
                rows.append(
                    f"  ({sql(card_id)}, {sql(topic['section'])}, 'multiple_choice', {sql(DIFFICULTY.get(level, 'easy'))}, "
                    f"{CARD_LEVEL.get(level, 3)}, {level}, {sql(question)}, "
                    f"{sql(json.dumps(details, ensure_ascii=False))}::jsonb, {100 + index}, {str(level == 1).lower()})"
                )
                review.append(review_row(name, slug, topic, card_id, item, details, 100 + index))
                total += 1
            for offset, (card_id, raw) in enumerate(topic.get("replaces", {}).items()):
                item = normalize(raw)
                level, question = item["level"], item["q"]
                where = f"{name}/{slug} {card_id}"
                if question in seen and not any(item.get(field) for field in STIMULUS[1:]):
                    errors.append(f"{where}: soal ganda")
                seen.add(question)
                details = card_details(item, where, errors)
                details["deck"] = bank_decks.deck_for(name, slug, len(items) + offset, item)
                positions[details["correctIndex"]] += 1
                if item.get("cek"):
                    checks.append(f"- **{name.upper()} · {slug} {card_id}** — {question[:90]}…  \n  {item['cek']}")
                rows.append(
                    f"  ({sql(card_id)}, {sql(topic['section'])}, 'multiple_choice', {sql(DIFFICULTY.get(level, 'easy'))}, "
                    f"{CARD_LEVEL.get(level, 3)}, {level}, {sql(question)}, "
                    f"{sql(json.dumps(details, ensure_ascii=False))}::jsonb, {item.get('sort', 0)}, {str(level == 1).lower()})"
                )
                review.append(review_row(name, slug, topic, card_id, item, details, item.get("sort", 0)))
                total += 1
            if topic.get("rename"):
                rename = topic["rename"]
                lines.append(
                    f"UPDATE sections SET name = {sql(rename['name'])}, description = {sql(rename['description'])} "
                    f"WHERE id = {sql(topic['section'])};"
                )
            lines.append(
                f"-- {slug}\nINSERT INTO cards (id, section_id, card_type, difficulty, level, path_level, content_text, details, sort_order, is_free_preview) VALUES\n"
                + ",\n".join(rows)
                + "\nON CONFLICT (id) DO UPDATE SET section_id = EXCLUDED.section_id, difficulty = EXCLUDED.difficulty, level = EXCLUDED.level,"
                " path_level = EXCLUDED.path_level, content_text = EXCLUDED.content_text, details = EXCLUDED.details,"
                " sort_order = EXCLUDED.sort_order, is_free_preview = EXCLUDED.is_free_preview;"
            )

    samples = build_samples(errors)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    header = f"""-- ============================================================
-- BANK SOAL TAMBAHAN: Latihan SKD CPNS ({total} soal)
-- DIBUAT OTOMATIS dari packages/supabase/content/cpns_bank/build.py.
-- Jangan diedit langsung: ubah datanya lalu jalankan build.py lagi.
--
-- Target: tiap topik 30 soal = 3 level × 10 soal di jalur level.
-- Soal orisinal, mengikuti kisi-kisi KepmenPANRB 674/2026.
-- Fakta yang perlu dicek ulang: content/cpns_bank/PERLU_DICEK.md.
--
-- WAJIB jalankan dulu, berurutan: migration 00016_level_path.sql,
-- seed_cpns.sql, seed_cpns_kisi_2026.sql, seed_cpns_jalur.sql.
-- Kartu di sini sudah membawa path_level sendiri (Level 1 = preview
-- gratis). Aman dijalankan ulang (upsert).
-- ============================================================
{chr(10).join(summary)}
"""
    OUT.write_text(header + "\n".join(lines) + "\n", encoding="utf-8")
    review.sort(key=lambda row: (row["order"], row["path_level"], row["sort"]))
    REVIEW_OUT.write_text(json.dumps(review, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    CHECK.write_text(
        "# Fakta yang perlu dicek ulang\n\nDibuat otomatis oleh build.py.\n\n"
        + ("\n".join(checks) if checks else "Tidak ada.") + "\n",
        encoding="utf-8",
    )
    print(f"{total} soal → {OUT.name}")
    print(f"{samples} contoh format baru → {SAMPLES_OUT.relative_to(HERE.parents[3])}")
    print("Sebaran kunci jawaban (A–E):", [positions[i] for i in range(5)])
    for line in summary:
        print(line[3:])
    return 0


if __name__ == "__main__":
    sys.exit(main())
