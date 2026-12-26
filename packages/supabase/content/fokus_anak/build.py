"""Bangun seed_jago_fokus.sql dari soal.py.

    python3 packages/supabase/content/fokus_anak/build.py

Satu edisi = satu volume seri, jadi bisa dibeli satuan atau sepaket lewat
checkout yang sudah ada. Tiap edisi 3 bagian x 10 kartu; dua kartu pertama
bagian pertama dan kartu pertama dua bagian lain jadi preview gratis.

Di data, pilihan yang benar ditulis terpisah. Di sini urutan pilihannya diacak
secara tetap (sama tiap build), kecuali angka yang diurutkan dari kecil ke besar.
"""

from __future__ import annotations

import hashlib
import json
import pathlib
import random
import sys
from collections import Counter

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from soal import EDITIONS  # noqa: E402

OUT = HERE.parent.parent / "seed_jago_fokus.sql"

SLUG = "jago-fokus"
NAME = "Jago Fokus"
DESCRIPTION = (
    "Latihan mendengar dan logika untuk anak 5 sampai 10 tahun, dari satu kalimat pendek sampai teka-teki detektif. "
    "Cukup 10 menit sehari: bacakan, dengarkan jawabannya, lalu balik kartunya."
)
SERIES_ID = "0f0c5000-0000-0000-0000-000000000001"

# Hanya dipakai saat baris pertama kali dibuat. Setelah itu database yang
# berlaku: menjalankan seed lagi tidak mengubah harga atau status tayangnya.
PRICE_SERIES = 25000
PRICE_VOLUME = 15000

DIFFICULTIES = {1: "easy", 2: "easy", 3: "medium", 4: "hard", 5: "hard"}
PER_SECTION = 10


def sql(text: str) -> str:
    return "'" + text.replace("'", "''") + "'"


def arrange(question: str, options: list[str]) -> list[str]:
    if all(option.isdigit() for option in options):
        return sorted(options, key=int)
    seed = hashlib.sha256(question.encode()).hexdigest()
    return random.Random(seed).sample(options, len(options))


def main() -> int:
    errors: list[str] = []
    seen: set[str] = set()
    positions: Counter[int] = Counter()
    volumes: list[str] = []
    sections: list[str] = []
    cards: list[str] = []
    summary: list[str] = []

    for vol, edition in enumerate(EDITIONS, start=1):
        volume_id = f"0f0c5000-0000-0000-0000-{10 + vol:012d}"
        volumes.append(
            f"  ('{volume_id}', '{SLUG}-{edition['slug']}', {sql(NAME + ' · ' + edition['name'])}, {sql(edition['description'])}, "
            f"false, {PRICE_VOLUME}, {70 + vol}, '{edition['theme']}', '{edition['mode']}', 'id', '{SERIES_ID}', {vol}, false)"
        )
        summary.append(f"-- {vol}. {edition['name']}: {sum(len(s['cards']) for s in edition['sections'])} kartu")
        for sec, section in enumerate(edition["sections"], start=1):
            section_id = f"0f0c5000-0000-0000-{vol:04d}-{sec:012d}"
            sections.append(
                f"  ('{section_id}', '{volume_id}', '{section['slug']}', {sql(section['name'])}, "
                f"{sql(section['description'])}, '{section['icon']}', {sec})"
            )
            if len(section["cards"]) != PER_SECTION:
                errors.append(f"{edition['slug']}/{section['slug']}: {len(section['cards'])} kartu, harusnya {PER_SECTION}")
            for index, (kind, level, prompt, raw) in enumerate(section["cards"], start=1):
                where = f"{edition['slug']}/{section['slug']} #{index}"
                details = dict(raw or {})
                if kind == "multiple_choice":
                    right = details.pop("right")
                    options = arrange(prompt + right, [right, *details.pop("wrong")])
                    if len(set(options)) != 4:
                        errors.append(f"{where}: pilihan harus 4 dan berbeda")
                    correct = options.index(right)
                    positions[correct] += 1
                    details = {"options": options, "correctIndex": correct, **details}
                key = prompt + json.dumps(raw, ensure_ascii=False)
                if key in seen:
                    errors.append(f"{where}: kartu ganda")
                seen.add(key)
                preview = index == 1 or (sec == 1 and index == 2)
                value = f"{sql(json.dumps(details, ensure_ascii=False))}::jsonb" if details else "NULL"
                cards.append(
                    f"  ('0f0c5000-{vol:04d}-{sec:04d}-0000-{index:012d}', '{section_id}', '{kind}', "
                    f"'{DIFFICULTIES[level]}', {level}, {sql(prompt)}, {value}, {index}, {str(preview).lower()})"
                )

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    joiner = ",\n"
    newline = "\n"
    OUT.write_text(
        f"""-- ============================================================
-- SERI "JAGO FOKUS" ({len(volumes)} edisi, {len(cards)} kartu)
-- DIBUAT OTOMATIS dari packages/supabase/content/fokus_anak/build.py.
-- Jangan diedit langsung: ubah soal.py lalu jalankan build.py lagi.
--
-- Seri ini masuk dalam keadaan TERSEMBUNYI (is_active = false), jadi
-- menjalankan berkas ini belum menampilkan apa pun di Toko. Untuk
-- menayangkan, tetapkan harganya lalu nyalakan:
--
--   UPDATE categories SET is_active = true, price_idr = {PRICE_VOLUME}
--     WHERE series_id = '{SERIES_ID}';
--   UPDATE series SET is_active = true, price_idr = {PRICE_SERIES}
--     WHERE id = '{SERIES_ID}';
--
-- Butuh migration 00001-00019. Aman dijalankan ulang: teks diperbarui, tetapi
-- harga, status gratis, dan status tayang di database tidak diubah.
-- ============================================================
{newline.join(summary)}

BEGIN;

INSERT INTO series (id, slug, name, description, theme, language, price_idr, sort_order, is_active) VALUES
  ('{SERIES_ID}', '{SLUG}', {sql(NAME)}, {sql(DESCRIPTION)}, 'amber', 'id', {PRICE_SERIES}, 5, false)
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
    print(f"{len(volumes)} edisi, {len(cards)} kartu → {OUT.name}")
    print("Sebaran kunci jawaban (A-D):", [positions[i] for i in range(4)])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
