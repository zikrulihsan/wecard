"""Bangun seed_siap_wawancara.sql dari kartu.py.

    python3 packages/supabase/content/wawancara/build.py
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
        out=HERE.parent.parent / "seed_siap_wawancara.sql",
        source="wawancara",
        slug="siap-wawancara",
        name="Siap Wawancara Kerja",
        description="Latihan menjawab pertanyaan HRD dengan suara keras: maksud pertanyaan, contoh jawaban, dan yang perlu dihindari. Untuk lulusan baru dan yang mau pindah kerja.",
        theme="sky",
        prefix="0a11ca00",
        price_series=25000,
        price_volume=15000,
        sort_order=8,
        volume_order=100,
        editions=EDITIONS,
    ))
