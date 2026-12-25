"""Bangun mode "Per jenis soal" untuk seri Latihan SKD CPNS.

    python3 -I packages/supabase/content/cpns_bank/build.py
    python3 -I packages/supabase/content/cpns_bank/bank_build.py

Mode ini memakai soal jalur yang sama, dikelompokkan per jenis soal lewat
details.deck yang ditulis build.py (lihat bank_decks.py), ditambah soal baru
yang hanya ada di mode ini (bank_tiu.py, bank_tiu_figural.py, bank_twk.py,
bank_tkp.py). Soal baru itu masuk satu section per materi di volume yang
sama, tanpa path_level, jadi ikut terbuka saat volume dibeli dan tidak muncul
di jalur level. Hasil:

- packages/supabase/seed_cpns_latihan_per_jenis.sql: soal baru saja.
- apps/web/src/content/latihan-per-jenis.json: daftar dek untuk aplikasi.
- apps/web/src/content/bank-soal-pratinjau.json: semua soal per dek, untuk
  halaman pratinjau yang tidak membaca database.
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
import bank_decks  # noqa: E402
import bank_tiu  # noqa: E402
import bank_tiu_figural  # noqa: E402
import bank_twk  # noqa: E402
import bank_tkp  # noqa: E402

OUT = HERE.parent.parent / "seed_cpns_latihan_per_jenis.sql"
WEB = HERE.parents[3] / "apps" / "web" / "src" / "content"
DECKS_OUT = WEB / "latihan-per-jenis.json"
REVIEW_OUT = WEB / "bank-soal-pratinjau.json"

SERIES_SLUG = "latihan-skd-cpns"
# Volume jalur Latihan SKD CPNS (seed_cpns.sql). Soal baru per materi masuk
# section nomor 90 di volume itu.
VOLUMES = {
    "twk": {"volume": 1, "category": "c5000000-0000-0000-0000-000000000011"},
    "tiu": {"volume": 2, "category": "c5000000-0000-0000-0000-000000000012"},
    "tkp": {"volume": 3, "category": "c5000000-0000-0000-0000-000000000013"},
}
EXTRA_SEC = 90
TARGET = {
    "penalaran-induktif": 30,
    "pancasila-toleransi": 30, "uud-lembaga-negara": 30, "nasionalisme-sejarah": 30, "bpupki-ppki": 15, "kalimat-efektif": 15,
    "pelayanan-publik": 30, "profesionalisme": 21,
}
DEFAULT_TARGET = 20


def number(text: str) -> float:
    return float(text.replace(".", "").replace(",", "."))


def nilai(expr: str) -> float:
    """Hitung ekspresi angka bergaya Indonesia, mis. "(603 × 58) ÷ 31"."""
    py = expr.replace(".", "").replace(",", ".").replace(" dari ", " * ")
    for sign, op in (("×", "*"), ("÷", "/"), ("³", "**3"), ("²", "**2"), ("%", "/100"), ("−", "-")):
        py = py.replace(sign, op)
    py = re.sub(r"√([0-9.]+)", r"(\1**0.5)", py)
    return eval(py, {})  # noqa: S307 (ekspresi angka dari data sendiri)


def perkiraan_items() -> list[dict]:
    return [
        {"level": level, "pattern": bank_tiu.P_PT, "q": f"Nilai yang paling mendekati {expr} adalah…",
         "options": options, "key": key, "jebakan": trap, "explanation": explanation}
        for level, expr, options, key, trap, explanation in bank_tiu.PERKIRAAN
    ]


def check_perkiraan(item: dict, errors: list[str]) -> None:
    """Kunci harus jelas terdekat, dan membulatkan semua angka (jebakan) harus jatuh tepat di pilihan yang salah."""
    expr = re.fullmatch(r"Nilai yang paling mendekati (.+) adalah…", item["q"]).group(1)
    exact, trap = nilai(expr), nilai(item["jebakan"])
    values = [number(option) for option in item["options"]]
    ranked = sorted(range(5), key=lambda i: abs(values[i] - exact))
    if ranked[0] != item["key"]:
        errors.append(f"perkiraan {expr}: terdekat {item['options'][ranked[0]]}, bukan {item['options'][item['key']]} (nilai {exact:.3f})")
    # Jarak ke kunci paling banyak setengah jarak ke pilihan terdekat kedua.
    elif abs(values[ranked[0]] - exact) > 0.5 * abs(values[ranked[1]] - exact):
        errors.append(f"perkiraan {expr}: nilai {exact:.3f} terlalu dekat ke pilihan {item['options'][ranked[1]]}")
    if not any(abs(value - trap) < 1e-9 for i, value in enumerate(values) if i != item["key"]):
        errors.append(f"perkiraan {expr}: jebakan {trap:g} bukan salah satu pilihan yang salah")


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


def tiu_extra(errors: list[str]) -> dict[str, list[dict]]:
    decks: dict[str, list[dict]] = defaultdict(list)
    for deck, items in bank_tiu.LAMA.items():
        decks[deck].extend(items)
    for index, item in enumerate(bank_tiu.SAMA):
        item = {"pattern": bank_tiu.P_SAMA, **item}
        if not item.get("keep_order"):
            # Pilihan berawalan angka tidak diacak build.py, dan kuncinya ditulis pertama:
            # geser supaya jawabannya tidak selalu di pilihan pertama.
            shift = (index * 2 + 1) % 5
            item["options"] = item["options"][-shift:] + item["options"][:-shift] if shift else item["options"]
            item["key"] = (item["key"] + shift) % 5
            item["keep_order"] = True
        decks["hitung-hasil-sama"].append(item)
    decks["tabel-grafik"].extend(bank_tiu.TABEL)
    decks["kecukupan-data"].extend(bank_tiu.KECUKUPAN)
    decks["perbandingan-x-y"].extend(bank_tiu.PERBANDINGAN)
    decks["perkiraan-terdekat"].extend(perkiraan_items())
    decks["tabel-angka"].extend(grid_items(errors))
    decks["deret-angka"].extend(bank_tiu.DERET)
    decks["soal-cerita"].extend(bank_tiu.CERITA)
    decks["silogisme"].extend(bank_tiu.SILOGISME)
    decks["analitis"].extend(bank_tiu.ANALITIS)
    decks["figural-serial"].extend(bank_tiu_figural.SERIAL)
    decks["figural-analogi"].extend(bank_tiu_figural.ANALOGI)
    decks["figural-matriks"].extend(bank_tiu_figural.MATRIKS)
    return decks


MATERI = {
    "twk": (bank_twk.DECKS, lambda errors: bank_twk.BARU),
    "tiu": (bank_tiu.DECKS, tiu_extra),
    "tkp": (bank_tkp.DECKS, lambda errors: bank_tkp.BARU),
}


def jalur_cards(materi: str) -> dict[str, list[tuple[str, dict]]]:
    """Kartu jalur per dek: (id kartu, soal). Id sama dengan yang ditulis build.py."""
    decks: dict[str, list[tuple[str, dict]]] = defaultdict(list)
    module = build.load(materi)
    for slug, topic in module.TOPICS.items():
        entries = [
            (f"c5000000-{topic['vol']:04d}-{topic['sec']:04d}-0001-{index:012d}", raw)
            for index, raw in enumerate(topic["items"], start=1)
        ] + list(topic.get("replaces", {}).items())
        for position, (card_id, raw) in enumerate(entries):
            item = dict(build.normalize(raw))
            item.pop("sort", None)
            decks[bank_decks.deck_for(materi, slug, position, item)].append((card_id, item))
    return decks


def main() -> int:
    errors: list[str] = []
    sql = build.sql
    lines: list[str] = []
    review: list[dict] = []
    deck_index: list[dict] = []
    summary: list[str] = []
    positions: Counter[int] = Counter()
    total_new = 0
    order = 0
    for materi, (deck_list, extra_of) in MATERI.items():
        volume = VOLUMES[materi]
        names = {slug for slug, _name, _description in deck_list}
        jalur = jalur_cards(materi)
        extra = extra_of(errors)
        for slug in [*jalur, *extra]:
            if slug not in names:
                errors.append(f"{materi}: dek {slug} tidak ada di DECKS")
        section_id = f"c5000000-0000-0000-{volume['volume']:04d}-{EXTRA_SEC:012d}"
        lines.append(
            f"\n-- {materi.upper()}: soal baru mode per jenis soal\n"
            "INSERT INTO sections (id, category_id, slug, name, description, icon, sort_order) VALUES "
            f"({sql(section_id)}, {sql(volume['category'])}, {sql(materi + '-latihan-per-jenis')}, {sql('Latihan per Jenis Soal')}, "
            f"{sql('Soal tambahan untuk mode latihan per jenis soal. Soal jalur level ikut dikelompokkan per jenis di mode itu.')}, NULL, {EXTRA_SEC})\n"
            "ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;"
        )
        rows = []
        decks_out = []
        new_index = 0
        for slug, name, description in deck_list:
            order += 1
            entries = [(card_id, item, True) for card_id, item in jalur.get(slug, [])]
            for item in extra.get(slug, []):
                new_index += 1
                entries.append((f"c5000000-{volume['volume']:04d}-{EXTRA_SEC:04d}-0000-{new_index:012d}", item, False))
            entries.sort(key=lambda entry: entry[1]["level"])
            if slug == "perkiraan-terdekat":
                for _id, item, _jalur in entries:
                    check_perkiraan(item, errors)
            target = TARGET.get(slug, DEFAULT_TARGET)
            if len(entries) != target:
                errors.append(f"dek {materi}-{slug}: {len(entries)} soal, seharusnya {target}")
            questions = Counter(item["q"] + json.dumps(item.get("table") or item.get("figure") or item.get("statements") or item.get("passage"), sort_keys=True, ensure_ascii=False) for _id, item, _jalur in entries)
            for q, count in questions.items():
                if count > 1:
                    errors.append(f"dek {materi}-{slug}: soal ganda {q[:60]}")
            free = 0
            for sort, (card_id, item, is_jalur) in enumerate(entries, start=1):
                where = f"per-jenis/{materi}-{slug} #{sort}"
                details = build.card_details(item, where, errors)
                details["deck"] = slug
                level = item["level"]
                # Kartu jalur Level 1 gratis (build.py); soal baru hanya untuk pembeli.
                is_free = is_jalur and level == 1
                free += is_free
                if "scores" not in details:
                    positions[details["correctIndex"]] += 1
                if not is_jalur:
                    rows.append(
                        f"  ({sql(card_id)}, {sql(section_id)}, 'multiple_choice', {sql(build.DIFFICULTY[level])}, {build.CARD_LEVEL[level]}, "
                        f"{sql(item['q'])}, {sql(json.dumps(details, ensure_ascii=False))}::jsonb, {1000 + new_index_of(card_id)}, false)"
                    )
                    total_new += 1
                review.append({
                    "id": card_id, "content_text": item["q"], "card_type": "multiple_choice",
                    "difficulty": build.DIFFICULTY[level], "special_kind": None, "level": build.CARD_LEVEL[level],
                    "details": details, "section_name": name, "section_slug": f"{materi}-{slug}", "materi": materi.upper(),
                    "path_level": None, "sort": sort, "order": order, "free": is_free,
                })
            decks_out.append({"slug": slug, "name": name, "description": description, "total": len(entries), "free": free})
            levels = Counter(item["level"] for _id, item, _jalur in entries)
            new = sum(not is_jalur for _id, _item, is_jalur in entries)
            summary.append(f"-- {materi.upper()} {slug}: {len(entries)} soal, {new} baru (level {dict(sorted(levels.items()))})")
        deck_index.append({"volume": volume["volume"], "materi": materi.upper(), "decks": decks_out})
        if rows:
            lines.append(
                "INSERT INTO cards (id, section_id, card_type, difficulty, level, content_text, details, sort_order, is_free_preview) VALUES\n"
                + ",\n".join(rows)
                + "\nON CONFLICT (id) DO UPDATE SET section_id = EXCLUDED.section_id, difficulty = EXCLUDED.difficulty, level = EXCLUDED.level,"
                " content_text = EXCLUDED.content_text, details = EXCLUDED.details, sort_order = EXCLUDED.sort_order, is_free_preview = EXCLUDED.is_free_preview;"
            )
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    total = len(review)
    header = f"""-- ============================================================
-- LATIHAN PER JENIS SOAL untuk seri Latihan SKD CPNS ({total_new} soal baru)
-- DIBUAT OTOMATIS dari packages/supabase/content/cpns_bank/bank_build.py.
-- Jangan diedit langsung: ubah datanya lalu jalankan bank_build.py lagi.
--
-- Mode "Per jenis soal" mengelompokkan {total} soal per jenis lewat
-- details.deck: soal jalur (seed_cpns_bank_soal.sql) ditambah soal baru di
-- berkas ini. Soal baru masuk section "Latihan per Jenis Soal" di tiap
-- volume, tanpa path_level dan tanpa preview gratis.
--
-- WAJIB jalankan dulu: seed_cpns_bank_soal.sql (menulis details.deck pada
-- kartu jalur). JANGAN jalankan sync_path_preview atau seed_cpns_jalur.sql
-- setelah ini: fungsi itu akan memberi level pada soal baru di sini.
-- Aman dijalankan ulang (upsert).
-- ============================================================
{chr(10).join(summary)}
"""
    OUT.write_text(header + "\n".join(lines) + "\n", encoding="utf-8")
    DECKS_OUT.write_text(json.dumps({"series": SERIES_SLUG, "volumes": deck_index}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    REVIEW_OUT.write_text(json.dumps(review, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{total} soal per jenis, {total_new} soal baru → {OUT.name}")
    print("Sebaran kunci jawaban TWK/TIU (A–E):", [positions[i] for i in range(5)])
    for line in summary:
        print(line[3:])
    return 0


def new_index_of(card_id: str) -> int:
    return int(card_id.rsplit("-", 1)[1])


if __name__ == "__main__":
    sys.exit(main())
