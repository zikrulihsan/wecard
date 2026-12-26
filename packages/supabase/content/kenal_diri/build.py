"""Bangun seed_kenal_diri.sql dari kartu.py.

    python3 packages/supabase/content/kenal_diri/build.py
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
        out=HERE.parent.parent / "seed_kenal_diri.sql",
        source="kenal_diri",
        slug="kenal-diri",
        name="Kenal Diri",
        description="Kartu refleksi untuk dimainkan sendirian. Ambil satu, jawab jujur di kepala atau di buku catatan. Tidak ada yang menilai.",
        theme="violet",
        prefix="0a1d1400",
        price_series=25000,
        price_volume=15000,
        sort_order=10,
        volume_order=120,
        editions=EDITIONS,
        weights=("easy",),
    ))
