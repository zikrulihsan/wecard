"""Bangun seed_ramadan_keluarga.sql dari kartu.py.

    python3 packages/supabase/content/ramadan/build.py
"""

import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]

from kartu import EDITIONS  # noqa: E402
from seri import build  # noqa: E402

# Harga di sini hanya isian awal selama seri tersembunyi; belum diputuskan.
if __name__ == "__main__":
    raise SystemExit(build(
        out=HERE.parent.parent / "seed_ramadan_keluarga.sql",
        source="ramadan",
        slug="ramadan-keluarga",
        name="Ramadan Bareng Keluarga",
        description="Satu kartu saat sahur, satu kartu saat buka, dan kuis ringan untuk seluruh keluarga. Tiap edisi 30 kartu, pas untuk sebulan.",
        theme="emerald",
        prefix="0a3ada00",
        price_series=25000,
        price_volume=15000,
        sort_order=7,
        volume_order=90,
        editions=EDITIONS,
    ))
