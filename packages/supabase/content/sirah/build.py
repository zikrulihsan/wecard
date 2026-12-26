"""Bangun seed_sirah_nabawiyah.sql dari soal_makkah.py dan soal_madinah.py.

    python3 packages/supabase/content/sirah/build.py

Satu chapter = satu volume seri, satu episode = satu section dengan dua level:
Level 1 fakta dasar (gratis), Level 2 pendalaman. Jawaban benar ditulis pertama
di data; di sini urutan pilihannya diacak secara tetap (sama tiap build),
kecuali pilihan berupa angka yang diurutkan dari kecil ke besar.

Sumber tiap soal ikut tampil di bawah pembahasan sebagai "Rujukan".
"""

from __future__ import annotations

import hashlib
import json
import pathlib
import random
import re
import sys
from collections import Counter

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import soal_madinah  # noqa: E402
import soal_makkah  # noqa: E402

OUT = HERE.parent.parent / "seed_sirah_nabawiyah.sql"

SLUG = "sirah-nabawiyah"
NAME = "Sirah Nabawiyah"
DESCRIPTION = (
    "Kisah hidup Nabi Muhammad ﷺ dalam 8 chapter, dari Tahun Gajah sampai Haji Wada'. "
    "Jawab soalnya, balik kartunya, lalu baca kisah singkat beserta rujukannya."
)
SERIES_ID = "51a40000-0000-0000-0000-000000000001"

# Hanya dipakai saat baris pertama kali dibuat. Setelah itu database yang
# berlaku: menjalankan seed lagi tidak mengubah harga atau status gratisnya.
IS_FREE = False
PRICE_SERIES = 29000
PRICE_VOLUME = 15000

DIFFICULTY = {1: "easy", 2: "medium"}
CARD_LEVEL = {1: 2, 2: 3}
PER_LEVEL = 5
NUMBER = re.compile(r"^(\d[\d.]*)")


def sql(text: str) -> str:
    return "'" + text.replace("'", "''") + "'"


def number(option: str) -> int | None:
    match = NUMBER.match(option.removeprefix("Sekitar "))
    return int(match[1].replace(".", "")) if match else None


def arrange(question: str, options: list[str]) -> list[str]:
    numbers = [number(option) for option in options]
    if all(value is not None for value in numbers) and len(set(numbers)) == len(options):
        return sorted(options, key=lambda option: number(option) or 0)
    seed = hashlib.sha256(question.encode()).hexdigest()
    return random.Random(seed).sample(options, len(options))


def main() -> int:
    errors: list[str] = []
    positions: Counter[int] = Counter()
    seen: set[str] = set()
    total = 0
    volumes: list[str] = []
    sections: list[str] = []
    cards: list[str] = []
    summary: list[str] = []

    for chapter in [*soal_makkah.CHAPTERS, *soal_madinah.CHAPTERS]:
        vol = chapter["vol"]
        volume_id = f"51a40000-0000-0000-0000-{10 + vol:012d}"
        volumes.append(
            f"  ({sql(volume_id)}, {sql(f'{SLUG}-{chapter['slug']}')}, {sql(f'{NAME} · Vol. {vol}: {chapter['name']}')}, "
            f"{sql(chapter['description'])}, {str(IS_FREE).lower()}, {PRICE_VOLUME}, {40 + vol}, {sql(chapter['theme'])}, "
            f"'kuis', 'id', '{SERIES_ID}', {vol})"
        )
        for sec, topic in enumerate(chapter["topics"], start=1):
            section_id = f"51a40000-0000-0000-{vol:04d}-{sec:012d}"
            sections.append(
                f"  ('{section_id}', '{volume_id}', {sql(topic['slug'])}, {sql(topic['name'])}, "
                f"{sql(topic['description'])}, {sql(topic['icon'])}, {sec})"
            )
            per_level = Counter(item[0] for item in topic["items"])
            if per_level != {1: PER_LEVEL, 2: PER_LEVEL}:
                errors.append(f"{topic['slug']}: jumlah soal per level {dict(per_level)}")
            summary.append(f"-- Vol. {vol} · {topic['name']}: {len(topic['items'])} soal")
            for index, (level, question, right, wrong, explanation, source) in enumerate(topic["items"], start=1):
                where = f"{topic['slug']} #{index}"
                options = arrange(question, [right, *wrong])
                if len(set(options)) != 4:
                    errors.append(f"{where}: pilihan harus 4 dan berbeda")
                if question in seen:
                    errors.append(f"{where}: soal ganda")
                if not source.strip():
                    errors.append(f"{where}: belum ada rujukan")
                seen.add(question)
                correct = options.index(right)
                positions[correct] += 1
                source = re.sub(r"Ar-Rahiq(?! al)", "Ar-Rahiq al-Makhtum", source)
                details = {
                    "options": options,
                    "correctIndex": correct,
                    "explanation": f"{explanation}\n\nRujukan: {source}.",
                }
                cards.append(
                    f"  ('51a40000-{vol:04d}-{sec:04d}-0000-{index:012d}', '{section_id}', 'multiple_choice', "
                    f"'{DIFFICULTY[level]}', {CARD_LEVEL[level]}, {level}, {sql(question)}, "
                    f"{sql(json.dumps(details, ensure_ascii=False))}::jsonb, {index}, {str(level == 1).lower()})"
                )
                total += 1

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    OUT.write_text(
        f"""-- ============================================================
-- SERI "SIRAH NABAWIYAH" ({len(volumes)} chapter, {total} soal)
-- DIBUAT OTOMATIS dari packages/supabase/content/sirah/build.py.
-- Jangan diedit langsung: ubah datanya lalu jalankan build.py lagi.
--
-- Tiap chapter berisi 2 episode, tiap episode 2 level x {PER_LEVEL} soal.
-- Rujukan utama: Al-Qur'an, kitab hadis, Ar-Rahiq al-Makhtum, dan Sirah Ibnu
-- Hisyam. Hal yang diperselisihkan ulama sengaja tidak dimasukkan.
--
-- PERHATIAN: begitu dijalankan di database produksi, seri ini langsung
-- terlihat di Toko tanpa menunggu rilis web.
--
-- Butuh migration 00001-00019. Aman dijalankan ulang: teks diperbarui, tetapi
-- harga dan status gratis yang sudah ada di database tidak diubah.
-- ============================================================
{chr(10).join(summary)}

BEGIN;

INSERT INTO series (id, slug, name, description, theme, language, price_idr, sort_order, has_path) VALUES
  ('{SERIES_ID}', '{SLUG}', {sql(NAME)}, {sql(DESCRIPTION)}, 'emerald', 'id', {PRICE_SERIES}, 3, true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, has_path = EXCLUDED.has_path;

INSERT INTO categories (id, slug, name, description, is_free, price_idr, sort_order, theme, mode, language, series_id, volume) VALUES
{(',' + chr(10)).join(volumes)}
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, theme = EXCLUDED.theme, volume = EXCLUDED.volume;

INSERT INTO sections (id, category_id, slug, name, description, icon, sort_order) VALUES
{(',' + chr(10)).join(sections)}
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, icon = EXCLUDED.icon, sort_order = EXCLUDED.sort_order;

INSERT INTO cards (id, section_id, card_type, difficulty, level, path_level, content_text, details, sort_order, is_free_preview) VALUES
{(',' + chr(10)).join(cards)}
ON CONFLICT (id) DO UPDATE SET section_id = EXCLUDED.section_id, difficulty = EXCLUDED.difficulty, level = EXCLUDED.level,
  path_level = EXCLUDED.path_level, content_text = EXCLUDED.content_text, details = EXCLUDED.details,
  sort_order = EXCLUDED.sort_order, is_free_preview = EXCLUDED.is_free_preview;

COMMIT;
""",
        encoding="utf-8",
    )
    print(f"{total} soal → {OUT.name}")
    print("Sebaran kunci jawaban (A–D):", [positions[i] for i in range(4)])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
