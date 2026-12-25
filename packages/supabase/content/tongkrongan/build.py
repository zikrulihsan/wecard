"""Bangun seed_nongkrong_seru.sql dari kartu.py.

    python3 packages/supabase/content/tongkrongan/build.py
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
        out=HERE.parent.parent / "seed_nongkrong_seru.sql",
        source="tongkrongan",
        slug="nongkrong-seru",
        name="Nongkrong Seru",
        description="Permainan kartu untuk ramai-ramai: tebak-tebakan, tunjuk teman, debat receh, dan tantangan. Tinggal pilih tema yang cocok dengan tongkronganmu.",
        theme="orange",
        prefix="0a5e4000",
        price_series=30000,
        price_volume=10000,
        sort_order=9,
        volume_order=110,
        editions=EDITIONS,
        weights=("easy",),
    ))
