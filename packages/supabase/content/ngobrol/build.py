"""Bangun seed_edisi_ngobrol.sql dari edisi.py.

    python3 packages/supabase/content/ngobrol/build.py

Satu edisi = satu volume seri, jadi bisa dibeli satuan atau sepaket lewat
checkout yang sudah ada. Tiap edisi 3 bagian x 12 kartu; dua kartu pertama
bagian pertama dan kartu pertama dua bagian lain jadi preview gratis.
"""

from __future__ import annotations

import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from edisi import EDITIONS  # noqa: E402

OUT = HERE.parent.parent / "seed_edisi_ngobrol.sql"

SLUG = "edisi-ngobrol"
NAME = "Edisi Ngobrol"
DESCRIPTION = (
    "Kartu obrolan untuk tiap orang di hidupmu: pasangan, anak, orang tua, sahabat, orang baru, dan rekan kerja. "
    "Ambil satu kartu, baca, lalu dengarkan jawabannya."
)
SERIES_ID = "0b401000-0000-0000-0000-000000000001"

# Hanya dipakai saat baris pertama kali dibuat. Setelah itu database yang
# berlaku: menjalankan seed lagi tidak mengubah harga atau status tayangnya.
PRICE_SERIES = 35000
PRICE_VOLUME = 10000

DIFFICULTIES = ["easy", "medium", "hard"]
PER_SECTION = 12
MAX_LENGTH = 230


def sql(text: str) -> str:
    return "'" + text.replace("'", "''") + "'"


def main() -> int:
    errors: list[str] = []
    seen: set[str] = set()
    volumes: list[str] = []
    sections: list[str] = []
    cards: list[str] = []
    summary: list[str] = []

    for vol, edition in enumerate(EDITIONS, start=1):
        volume_id = f"0b401000-0000-0000-0000-{10 + vol:012d}"
        volumes.append(
            f"  ('{volume_id}', '{SLUG}-{edition['slug']}', {sql(NAME + ' · ' + edition['name'])}, {sql(edition['description'])}, "
            f"false, {PRICE_VOLUME}, {60 + vol}, '{edition['theme']}', 'ngobrol', 'id', '{SERIES_ID}', {vol}, false)"
        )
        summary.append(f"-- {vol}. {edition['name']}: {sum(len(s['cards']) for s in edition['sections'])} kartu")
        for sec, section in enumerate(edition["sections"], start=1):
            section_id = f"0b401000-0000-0000-{vol:04d}-{sec:012d}"
            sections.append(
                f"  ('{section_id}', '{volume_id}', '{section['slug']}', {sql(section['name'])}, "
                f"{sql(section['description'])}, '{section['icon']}', {sec})"
            )
            if len(section["cards"]) != PER_SECTION:
                errors.append(f"{edition['slug']}/{section['slug']}: {len(section['cards'])} kartu, harusnya {PER_SECTION}")
            for index, (kind, prompt, follow_up) in enumerate(section["cards"], start=1):
                where = f"{edition['slug']}/{section['slug']} #{index}"
                text = f"{prompt} 💡 Lanjut: {follow_up}" if follow_up else prompt
                if kind not in ("talk", "action"):
                    errors.append(f"{where}: jenis {kind}")
                if prompt in seen:
                    errors.append(f"{where}: kartu ganda")
                if len(text) > MAX_LENGTH:
                    errors.append(f"{where}: {len(text)} karakter, maksimal {MAX_LENGTH}")
                seen.add(prompt)
                preview = index == 1 or (sec == 1 and index == 2)
                cards.append(
                    f"  ('0b401000-{vol:04d}-{sec:04d}-0000-{index:012d}', '{section_id}', '{kind}', "
                    f"'{DIFFICULTIES[sec - 1]}', {sql(text)}, {index}, {str(preview).lower()})"
                )

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    joiner = ",\n"
    newline = "\n"
    OUT.write_text(
        f"""-- ============================================================
-- SERI "EDISI NGOBROL" ({len(volumes)} edisi, {len(cards)} kartu)
-- DIBUAT OTOMATIS dari packages/supabase/content/ngobrol/build.py.
-- Jangan diedit langsung: ubah edisi.py lalu jalankan build.py lagi.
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
  ('{SERIES_ID}', '{SLUG}', {sql(NAME)}, {sql(DESCRIPTION)}, 'violet', 'id', {PRICE_SERIES}, 4, false)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO categories (id, slug, name, description, is_free, price_idr, sort_order, theme, mode, language, series_id, volume, is_active) VALUES
{joiner.join(volumes)}
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, theme = EXCLUDED.theme, volume = EXCLUDED.volume;

INSERT INTO sections (id, category_id, slug, name, description, icon, sort_order) VALUES
{joiner.join(sections)}
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, icon = EXCLUDED.icon, sort_order = EXCLUDED.sort_order;

INSERT INTO cards (id, section_id, card_type, difficulty, content_text, sort_order, is_free_preview) VALUES
{joiner.join(cards)}
ON CONFLICT (id) DO UPDATE SET section_id = EXCLUDED.section_id, card_type = EXCLUDED.card_type, difficulty = EXCLUDED.difficulty,
  content_text = EXCLUDED.content_text, sort_order = EXCLUDED.sort_order, is_free_preview = EXCLUDED.is_free_preview;

COMMIT;
""",
        encoding="utf-8",
    )
    print(f"{len(volumes)} edisi, {len(cards)} kartu → {OUT.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
