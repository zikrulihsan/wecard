"""Jenis soal (dek) tiap kartu jalur Latihan SKD CPNS.

Dipakai build.py untuk menandai details.deck pada kartu jalur, dan oleh
bank_build.py untuk menyusun mode "Per jenis soal". Indeks adalah posisi soal
di [*items, *replaces.values()] berkas topiknya.
"""

from __future__ import annotations

import bank_twk

def tiu_deck(slug: str, item: dict) -> str:
    """Pilah soal jalur TIU ke dek Bank Soal menurut jenisnya."""
    pattern = (item.get("pattern") or "").lower()
    options = " | ".join(item["options"]).lower()
    if slug == "figural-simbol":
        return {"series": "figural-serial", "analogy": "figural-analogi", "matrix": "figural-matriks"}[item["figure"]["kind"]]
    if slug == "penalaran-induktif":
        return "penalaran-induktif"
    if slug == "logika":
        return "analitis" if any(k in pattern for k in ("jadwal", "posisi", "urutan", "analitis", "susunan")) else "silogisme"
    if slug == "numerik":
        if pattern.startswith("pola grid"):
            return "tabel-angka"
        return "deret-angka" if any(k in pattern for k in ("deret", "suku ke-n")) else "soal-cerita"
    if slug == "perbandingan-hitung-cepat":
        if "cukup" in options:
            return "kecukupan-data"
        if pattern.startswith("perkiraan"):
            return "perkiraan-terdekat"
        if pattern.startswith("tabel"):
            return "tabel-grafik"
        if pattern.startswith("kombinasi"):
            return "hitung-hasil-sama"
        if pattern.startswith("perbandingan"):
            return "perbandingan-x-y"
        return "soal-cerita"
    raise ValueError(f"topik tidak dikenal: {slug}")



def deck_for(materi: str, slug: str, index: int, item: dict) -> str:
    pattern = item.get("pattern")
    if materi == "tiu":
        return tiu_deck(slug, item)
    if materi == "twk":
        from topik.sejarah_kebangsaan import P_PERUMUSAN
        if slug == "pancasila":
            return "pancasila-toleransi"
        if slug == "uud-nkri":
            return "uud-lembaga-negara"
        if slug == "sejarah-kebangsaan":
            return "bpupki-ppki" if pattern == P_PERUMUSAN else "nasionalisme-sejarah"
        if slug == "integritas-bela-negara":
            return "integritas-antikorupsi" if index in bank_twk.INTEGRITAS["antikorupsi"] else "bela-negara"
        if slug == "bahasa-indonesia":
            for deck, indexes in bank_twk.BAHASA.items():
                if index in indexes:
                    return deck
            return "ide-pokok-simpulan"
    if materi == "tkp":
        from topik.profesionalisme import P_JEJ
        from topik.sosbud_tik import P_KEKERASAN, P_EKSKLUSIF, P_DONASI, P_SIMBOL
        from topik.jejaring_tik import P_JJ, P_KONF, P_MITRA
        if slug == "pelayanan-publik":
            return "pelayanan-publik"
        if slug == "profesionalisme":
            return "jejaring-kerja" if pattern == P_JEJ else "profesionalisme"
        if slug == "sosbud-tik":
            return "anti-radikalisme" if pattern in (P_KEKERASAN, P_EKSKLUSIF, P_DONASI, P_SIMBOL) else "sosial-budaya"
        if slug == "jejaring-tik":
            return "jejaring-kerja" if pattern in (P_JJ, P_KONF, P_MITRA) else "teknologi-informasi"
    raise ValueError(f"topik tidak dikenal: {materi}/{slug}")
