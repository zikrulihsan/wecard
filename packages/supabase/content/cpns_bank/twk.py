# TWK — Tes Wawasan Kebangsaan. Lihat build.py untuk format.
# Soal tiap topik ada di topik/<slug>.py (format SKD: kasus, tabel, pernyataan bernomor).
import topik.pancasila, topik.uud_nkri, topik.sejarah_kebangsaan, topik.integritas_bela_negara, topik.bahasa_indonesia  # noqa: E401

TOPICS = {
    "pancasila": topik.pancasila.TOPIC,
    "uud-nkri": topik.uud_nkri.TOPIC,
    "sejarah-kebangsaan": topik.sejarah_kebangsaan.TOPIC,
    "integritas-bela-negara": topik.integritas_bela_negara.TOPIC,
    "bahasa-indonesia": topik.bahasa_indonesia.TOPIC,
}
