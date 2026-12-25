"""Alat bersama untuk seri kartu yang isinya ditulis per edisi.

Tiap seri punya `kartu.py` (isi) dan `build.py` (nama, harga, id) yang memanggil
`build()` di sini. Satu edisi = satu volume seri, jadi bisa dibeli satuan atau
sepaket. Dua kartu pertama bagian pertama dan kartu pertama tiap bagian lain
jadi preview gratis.
"""

from __future__ import annotations

import hashlib
import json
import pathlib
import sys

DIFFICULTIES = {1: "easy", 2: "easy", 3: "medium", 4: "hard", 5: "hard"}
MAX_TEXT = 230
MAX_ANSWER = 260
MAX_NOTE = 170


def ngobrol(text, follow_up=""):
    """Pertanyaan obrolan, dengan pertanyaan lanjutan kalau ada."""
    return ("talk", None, f"{text} 💡 Lanjut: {follow_up}" if follow_up else text, None)


def tantangan(text, level=None):
    return ("action", level, text, None)


def debat(text):
    """Pernyataan untuk dibela atau dibantah; sisinya diundi aplikasi."""
    return ("opinion", None, text, None)


def pilih(level, text, right, wrong, why):
    return ("multiple_choice", level, text, {"right": right, "wrong": wrong, "explanation": why})


def benar_salah(level, text, is_true, why):
    return ("true_false", level, text, {"isTrue": is_true, "explanation": why})


def urut(level, text, items, why=""):
    return ("ordering", level, text, {"items": items} | ({"explanation": why} if why else {}))


def tebak(level, text, clues, answer, why=""):
    return ("clue", level, text, {"clues": clues, "answer": answer} | ({"explanation": why} if why else {}))


def buka(level, text, questions, note):
    """Kartu tanpa kunci: jawaban di baliknya contoh, dan pemain tidak dinilai."""
    return ("listening", level, text, {
        "questions": [{"question": q, "answer": a} for q, a in questions], "openEnded": True, "explanation": note,
    })


def sql(text: str) -> str:
    return "'" + text.replace("'", "''") + "'"


def arrange(right: str, wrong: list[str], key: str) -> list[str]:
    """Acak pilihan, tetapi selalu sama tiap build supaya hasilnya stabil."""
    return sorted([right, *wrong], key=lambda option: hashlib.sha256(f"{key}|{option}".encode()).hexdigest())


def build(*, out: pathlib.Path, source: str, slug: str, name: str, description: str, theme: str, prefix: str,
          price_series: int, price_volume: int, sort_order: int, volume_order: int, editions: list, per_section: int = 10,
          weights: tuple[str, ...] = ("easy", "medium", "medium")) -> int:
    """Periksa isi lalu tulis berkas seed. `prefix` = 8 digit heksa khas seri ini.

    `weights` = kesulitan kartu tanpa bintang, menurut urutan bagiannya. Seri
    yang bagiannya berupa tema, bukan tingkatan, memakai satu nilai saja.
    """
    series_id = f"{prefix}-0000-0000-0000-000000000001"
    errors: list[str] = []
    seen: set[str] = set()
    volumes, sections, cards, summary = [], [], [], []

    for vol, edition in enumerate(editions, start=1):
        volume_id = f"{prefix}-0000-0000-0000-{10 + vol:012d}"
        volumes.append(
            f"  ('{volume_id}', '{slug}-{edition['slug']}', {sql(name + ' · ' + edition['name'])}, {sql(edition['description'])}, "
            f"false, {price_volume}, {volume_order + vol}, '{edition['theme']}', '{edition['mode']}', 'id', '{series_id}', {vol}, false)"
        )
        summary.append(f"-- {vol}. {edition['name']}: {sum(len(s['cards']) for s in edition['sections'])} kartu")
        for sec, section in enumerate(edition["sections"], start=1):
            section_id = f"{prefix}-0000-0000-{vol:04d}-{sec:012d}"
            sections.append(
                f"  ('{section_id}', '{volume_id}', '{section['slug']}', {sql(section['name'])}, "
                f"{sql(section['description'])}, '{section['icon']}', {sec})"
            )
            if len(section["cards"]) != per_section:
                errors.append(f"{edition['slug']}/{section['slug']}: {len(section['cards'])} kartu, harusnya {per_section}")
            for index, (kind, level, text, raw) in enumerate(section["cards"], start=1):
                where = f"{edition['slug']}/{section['slug']} #{index}"
                details = dict(raw or {})
                if kind == "multiple_choice":
                    right = details.pop("right")
                    options = arrange(right, details.pop("wrong"), text)
                    if len(set(options)) != 4:
                        errors.append(f"{where}: pilihan harus 4 dan berbeda")
                    details = {"options": options, "correctIndex": options.index(right), **details}
                key = text + str(details.get("answer", ""))
                if key in seen:
                    errors.append(f"{where}: kartu ganda")
                seen.add(key)
                limits = [(text, MAX_TEXT), (details.get("explanation", ""), MAX_NOTE)]
                limits += [(q["answer"], MAX_ANSWER) for q in details.get("questions", [])]
                for value, limit in limits:
                    if len(value) > limit:
                        errors.append(f"{where}: {len(value)} karakter, maksimal {limit}: {value[:40]}")
                difficulty = DIFFICULTIES[level] if level else weights[min(sec, len(weights)) - 1]
                preview = index == 1 or (sec == 1 and index == 2)
                packed = f"{sql(json.dumps(details, ensure_ascii=False))}::jsonb" if details else "NULL"
                cards.append(
                    f"  ('{prefix}-{vol:04d}-{sec:04d}-0000-{index:012d}', '{section_id}', '{kind}', "
                    f"'{difficulty}', {level or 'NULL'}, {sql(text)}, {packed}, {index}, {str(preview).lower()})"
                )

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    joiner = ",\n"
    newline = "\n"
    out.write_text(
        f"""-- ============================================================
-- SERI "{name.upper()}" ({len(volumes)} edisi, {len(cards)} kartu)
-- DIBUAT OTOMATIS dari packages/supabase/content/{source}/build.py.
-- Jangan diedit langsung: ubah kartu.py lalu jalankan build.py lagi.
--
-- Seri ini masuk dalam keadaan TERSEMBUNYI (is_active = false), jadi
-- menjalankan berkas ini belum menampilkan apa pun di Toko. Untuk
-- menayangkan, tetapkan harganya lalu nyalakan:
--
--   UPDATE categories SET is_active = true, price_idr = <harga per edisi>
--     WHERE series_id = '{series_id}';
--   UPDATE series SET is_active = true, price_idr = <harga paket>
--     WHERE id = '{series_id}';
--
-- Butuh migration 00001-00019. Aman dijalankan ulang: teks diperbarui, tetapi
-- harga, status gratis, dan status tayang di database tidak diubah.
-- ============================================================
{newline.join(summary)}

BEGIN;

INSERT INTO series (id, slug, name, description, theme, language, price_idr, sort_order, is_active) VALUES
  ('{series_id}', '{slug}', {sql(name)}, {sql(description)}, '{theme}', 'id', {price_series}, {sort_order}, false)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO categories (id, slug, name, description, is_free, price_idr, sort_order, theme, mode, language, series_id, volume, is_active) VALUES
{joiner.join(volumes)}
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, theme = EXCLUDED.theme, volume = EXCLUDED.volume;

INSERT INTO sections (id, category_id, slug, name, description, icon, sort_order) VALUES
{joiner.join(sections)}
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, icon = EXCLUDED.icon, sort_order = EXCLUDED.sort_order;

INSERT INTO cards (id, section_id, card_type, difficulty, level, content_text, details, sort_order, is_free_preview) VALUES
{joiner.join(cards)}
ON CONFLICT (id) DO UPDATE SET section_id = EXCLUDED.section_id, card_type = EXCLUDED.card_type, difficulty = EXCLUDED.difficulty,
  level = EXCLUDED.level, content_text = EXCLUDED.content_text, details = EXCLUDED.details, sort_order = EXCLUDED.sort_order, is_free_preview = EXCLUDED.is_free_preview;

COMMIT;
""",
        encoding="utf-8",
    )
    print(f"{len(volumes)} edisi, {len(cards)} kartu → {out.name}")
    return 0
