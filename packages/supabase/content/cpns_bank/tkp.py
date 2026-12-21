# TKP — Tes Karakteristik Pribadi. Lihat build.py untuk format.
# Soal tiap topik ada di topik/<slug>.py. Poin ditulis per pilihan (1–5);
# build.py mengacak urutan pilihan secara tetap supaya kunci tersebar.
import topik.pelayanan_publik, topik.profesionalisme, topik.sosbud_tik, topik.jejaring_tik  # noqa: E401

TOPICS = {
    "pelayanan-publik": topik.pelayanan_publik.TOPIC,
    "profesionalisme": topik.profesionalisme.TOPIC,
    "sosbud-tik": topik.sosbud_tik.TOPIC,
    "jejaring-tik": topik.jejaring_tik.TOPIC,
}
