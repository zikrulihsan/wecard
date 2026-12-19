-- ============================================================
-- JALUR LEVEL untuk seri "Latihan SKD CPNS"
--
-- WAJIB jalankan dulu: migration 00016_level_path.sql, seed_cpns.sql,
-- dan (kalau dipakai) seed_cpns_kisi_2026.sql.
--
-- Membagi soal tiap topik jadi 3 level (urut dari yang termudah),
-- menjadikan Level 1 preview gratis, dan menyalakan jalur level seri.
-- Kartu yang sudah punya path_level tidak diubah. Aman dijalankan ulang;
-- jalankan lagi setiap kali menambah soal.
--
-- Catatan: preview gratis berubah dari 4 kartu per volume menjadi
-- semua kartu Level 1 (sekitar 1/3 soal tiap topik).
-- ============================================================

SELECT public.sync_path_preview('c5000000-0000-0000-0000-000000000001', 3);
