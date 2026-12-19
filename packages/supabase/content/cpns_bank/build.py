"""Bangun seed_cpns_bank_soal.sql dari data soal di folder ini.

    python3 packages/supabase/content/cpns_bank/build.py

Data per materi ada di twk.py, tiu.py, tkp.py. Tiap topik:
    section  id section yang sudah ada (seed_cpns.sql / seed_cpns_kisi_2026.sql)
    vol, sec nomor untuk id kartu
    items    daftar soal

Soal pilihan ganda:  (level, soal, [5 pilihan], indeks_benar, pembahasan[, "cek: ..."])
Soal TKP (berpoin):  (level, soal, [5 pilihan], [5 poin 1–5], pembahasan[, "cek: ..."])

level = level jalur (1 mudah, 2 sedang, 3 sulit). Elemen ke-6 opsional,
catatan fakta yang perlu dicek; dikumpulkan ke PERLU_DICEK.md.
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
OUT = HERE.parent.parent / "seed_cpns_bank_soal.sql"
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
    )


def shuffled(question: str, options: list[str], key):
    """Acak urutan pilihan secara tetap (sama tiap build) supaya kunci jawaban tersebar."""
    if keep_order(options):
        return options, key
    order = list(range(5))
    random.Random(hashlib.sha256(question.encode()).hexdigest()).shuffle(order)
    new_options = [options[i] for i in order]
    if isinstance(key, list):
        return new_options, [key[i] for i in order]
    return new_options, order.index(key)


def sql(text: str) -> str:
    return "'" + text.replace("'", "''") + "'"


def main() -> int:
    lines: list[str] = []
    checks: list[str] = []
    errors: list[str] = []
    summary: list[str] = []
    positions: Counter[int] = Counter()
    total = 0
    for name in MATERI:
        path = HERE / f"{name}.py"
        if not path.exists():
            continue
        module = load(name)
        lines.append(f"\n-- {name.upper()}")
        for slug, topic in module.TOPICS.items():
            items = topic["items"]
            per_level = Counter(item[0] for item in items)
            summary.append(f"-- {name.upper()} {slug}: +{len(items)} soal (level {dict(sorted(per_level.items()))})")
            seen: set[str] = set()
            rows = []
            for index, item in enumerate(items, start=1):
                level, question, options = item[0], item[1], item[2]
                where = f"{name}/{slug} #{index}"
                if level not in DIFFICULTY:
                    errors.append(f"{where}: level {level}")
                if len(options) != 5 or len(set(options)) != 5:
                    errors.append(f"{where}: pilihan harus 5 dan berbeda")
                if question in seen:
                    errors.append(f"{where}: soal ganda")
                seen.add(question)
                options, key = shuffled(question, list(options), item[3])
                details: dict = {"options": options}
                if isinstance(key, list):
                    scores = key
                    if len(scores) != 5 or sorted(scores) != [1, 2, 3, 4, 5]:
                        errors.append(f"{where}: poin TKP harus 1–5 masing-masing sekali")
                    details["correctIndex"] = scores.index(max(scores))
                    details["scores"] = scores
                else:
                    if not 0 <= key < 5:
                        errors.append(f"{where}: indeks benar {key}")
                    details["correctIndex"] = key
                details["explanation"] = item[4]
                positions[details["correctIndex"]] += 1
                if len(item) > 5:
                    checks.append(f"- **{name.upper()} · {slug} #{index}** — {question[:90]}…  \n  {item[5]}")
                card_id = f"c5000000-{topic['vol']:04d}-{topic['sec']:04d}-0001-{index:012d}"
                rows.append(
                    f"  ({sql(card_id)}, {sql(topic['section'])}, 'multiple_choice', {sql(DIFFICULTY.get(level, 'easy'))}, "
                    f"{CARD_LEVEL.get(level, 3)}, {level}, {sql(question)}, "
                    f"{sql(json.dumps(details, ensure_ascii=False))}::jsonb, {100 + index}, {str(level == 1).lower()})"
                )
                total += 1
            lines.append(
                f"-- {slug}\nINSERT INTO cards (id, section_id, card_type, difficulty, level, path_level, content_text, details, sort_order, is_free_preview) VALUES\n"
                + ",\n".join(rows)
                + "\nON CONFLICT (id) DO UPDATE SET section_id = EXCLUDED.section_id, difficulty = EXCLUDED.difficulty, level = EXCLUDED.level,"
                " path_level = EXCLUDED.path_level, content_text = EXCLUDED.content_text, details = EXCLUDED.details,"
                " sort_order = EXCLUDED.sort_order, is_free_preview = EXCLUDED.is_free_preview;"
            )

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
    CHECK.write_text(
        "# Fakta yang perlu dicek ulang\n\nDibuat otomatis oleh build.py.\n\n"
        + ("\n".join(checks) if checks else "Tidak ada.") + "\n",
        encoding="utf-8",
    )
    print(f"{total} soal → {OUT.name}")
    print("Sebaran kunci jawaban (A–E):", [positions[i] for i in range(5)])
    for line in summary:
        print(line[3:])
    return 0


if __name__ == "__main__":
    sys.exit(main())
