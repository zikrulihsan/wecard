-- ============================================================
-- SERI "KENAL DIRI" (3 edisi, 90 kartu)
-- DIBUAT OTOMATIS dari packages/supabase/content/kenal_diri/build.py.
-- Jangan diedit langsung: ubah kartu.py lalu jalankan build.py lagi.
--
-- Seri ini masuk dalam keadaan TERSEMBUNYI (is_active = false), jadi
-- menjalankan berkas ini belum menampilkan apa pun di Toko. Untuk
-- menayangkan, tetapkan harganya lalu nyalakan:
--
--   UPDATE categories SET is_active = true, price_idr = <harga per edisi>
--     WHERE series_id = '0a1d1400-0000-0000-0000-000000000001';
--   UPDATE series SET is_active = true, price_idr = <harga paket>
--     WHERE id = '0a1d1400-0000-0000-0000-000000000001';
--
-- Butuh migration 00001-00019. Aman dijalankan ulang: teks diperbarui, tetapi
-- harga, status gratis, dan status tayang di database tidak diubah.
-- ============================================================
-- 1. Tutup Hari: 30 kartu
-- 2. Siapa Aku: 30 kartu
-- 3. Mau ke Mana: 30 kartu

BEGIN;

INSERT INTO series (id, slug, name, description, theme, language, price_idr, sort_order, is_active) VALUES
  ('0a1d1400-0000-0000-0000-000000000001', 'kenal-diri', 'Kenal Diri', 'Kartu refleksi untuk dimainkan sendirian. Ambil satu, jawab jujur di kepala atau di buku catatan. Tidak ada yang menilai.', 'violet', 'id', 25000, 10, false)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO categories (id, slug, name, description, is_free, price_idr, sort_order, theme, mode, language, series_id, volume, is_active) VALUES
  ('0a1d1400-0000-0000-0000-000000000011', 'kenal-diri-tutup-hari', 'Kenal Diri · Tutup Hari', 'Satu sampai tiga kartu sebelum tidur, untuk melihat lagi hari ini lalu melepaskannya. Cocok sambil menulis jurnal.', false, 15000, 121, 'violet', 'ngobrol', 'id', '0a1d1400-0000-0000-0000-000000000001', 1, false),
  ('0a1d1400-0000-0000-0000-000000000012', 'kenal-diri-siapa-aku', 'Kenal Diri · Siapa Aku', 'Tentang yang kamu pegang, kebiasaan yang membentukmu, dan cerita yang selama ini kamu percaya soal dirimu.', false, 15000, 122, 'emerald', 'ngobrol', 'id', '0a1d1400-0000-0000-0000-000000000001', 2, false),
  ('0a1d1400-0000-0000-0000-000000000013', 'kenal-diri-arah', 'Kenal Diri · Mau ke Mana', 'Untuk saat bingung soal kerja, hubungan, atau langkah berikutnya. Tiap bagian ditutup dengan satu langkah kecil.', false, 15000, 123, 'sky', 'ngobrol', 'id', '0a1d1400-0000-0000-0000-000000000001', 3, false)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, theme = EXCLUDED.theme, volume = EXCLUDED.volume;

INSERT INTO sections (id, category_id, slug, name, description, icon, sort_order) VALUES
  ('0a1d1400-0000-0000-0001-000000000001', '0a1d1400-0000-0000-0000-000000000011', 'hari-ini', 'Melihat Hari Ini', 'Sebelum besok datang, lihat dulu yang tadi.', '🌆', 1),
  ('0a1d1400-0000-0000-0001-000000000002', '0a1d1400-0000-0000-0000-000000000011', 'isi-hati', 'Isi Hati', 'Memberi nama pada yang sedang terasa.', '🌧️', 2),
  ('0a1d1400-0000-0000-0001-000000000003', '0a1d1400-0000-0000-0000-000000000011', 'lepas-dan-istirahat', 'Lepas & Istirahat', 'Tutup hari tanpa membawa semuanya ke kasur.', '🌌', 3),
  ('0a1d1400-0000-0000-0002-000000000001', '0a1d1400-0000-0000-0000-000000000012', 'yang-kupegang', 'Yang Kupegang', 'Hal yang tidak ingin kamu tukar.', '⚓', 1),
  ('0a1d1400-0000-0000-0002-000000000002', '0a1d1400-0000-0000-0000-000000000012', 'polaku', 'Polaku', 'Kebiasaan yang berjalan tanpa disadari.', '🧶', 2),
  ('0a1d1400-0000-0000-0002-000000000003', '0a1d1400-0000-0000-0000-000000000012', 'ceritaku', 'Ceritaku', 'Dari mana kamu datang, dan apa yang kamu bawa.', '📷', 3),
  ('0a1d1400-0000-0000-0003-000000000001', '0a1d1400-0000-0000-0000-000000000013', 'kerja-dan-karya', 'Kerja & Karya', 'Yang dikerjakan tiap hari, dan alasannya.', '🛠️', 1),
  ('0a1d1400-0000-0000-0003-000000000002', '0a1d1400-0000-0000-0000-000000000013', 'orang-orangku', 'Orang-orangku', 'Siapa yang ingin kamu jaga tetap dekat.', '🫶', 2),
  ('0a1d1400-0000-0000-0003-000000000003', '0a1d1400-0000-0000-0000-000000000013', 'langkah-berikutnya', 'Langkah Berikutnya', 'Dari bingung menjadi satu hal yang bisa dicoba.', '👣', 3)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, icon = EXCLUDED.icon, sort_order = EXCLUDED.sort_order;

INSERT INTO cards (id, section_id, card_type, difficulty, level, content_text, details, sort_order, is_free_preview) VALUES
  ('0a1d1400-0001-0001-0000-000000000001', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Momen mana hari ini yang ingin kamu simpan? 💡 Lanjut: Apa yang membuatnya berarti?', NULL, 1, true),
  ('0a1d1400-0001-0001-0000-000000000002', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Apa yang paling banyak menghabiskan tenagamu hari ini? 💡 Lanjut: Sepadan atau tidak?', NULL, 2, true),
  ('0a1d1400-0001-0001-0000-000000000003', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Kapan hari ini kamu merasa paling jadi diri sendiri? 💡 Lanjut: Sedang bersama siapa, atau sendirian?', NULL, 3, false),
  ('0a1d1400-0001-0001-0000-000000000004', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Apa yang hari ini berjalan lebih baik daripada yang kamu kira?', NULL, 4, false),
  ('0a1d1400-0001-0001-0000-000000000005', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Percakapan mana hari ini yang masih terngiang? 💡 Lanjut: Apa yang sebenarnya ingin kamu katakan waktu itu?', NULL, 5, false),
  ('0a1d1400-0001-0001-0000-000000000006', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Apa satu hal yang kamu tunda hari ini? 💡 Lanjut: Apa yang membuatnya terasa berat?', NULL, 6, false),
  ('0a1d1400-0001-0001-0000-000000000007', '0a1d1400-0000-0000-0001-000000000001', 'action', 'easy', NULL, 'Beri judul untuk hari ini, seperti judul bab di buku. Tulis di catatan HP-mu.', NULL, 7, false),
  ('0a1d1400-0001-0001-0000-000000000008', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Siapa yang membuat harimu sedikit lebih ringan? 💡 Lanjut: Sudah tahukah ia?', NULL, 8, false),
  ('0a1d1400-0001-0001-0000-000000000009', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Kalau hari ini bisa diulang dari pukul 12 siang, apa yang kamu ubah? 💡 Lanjut: Apa yang tetap kamu biarkan?', NULL, 9, false),
  ('0a1d1400-0001-0001-0000-000000000010', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Hal kecil apa yang kamu lakukan dengan baik hari ini, walaupun tidak ada yang melihat?', NULL, 10, false),
  ('0a1d1400-0001-0002-0000-000000000001', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Satu kata untuk perasaanmu sekarang. Apa? 💡 Lanjut: Di bagian tubuh mana kamu merasakannya?', NULL, 1, true),
  ('0a1d1400-0001-0002-0000-000000000002', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Apa yang sedang kamu khawatirkan? 💡 Lanjut: Bagian mana yang bisa kamu atur, dan bagian mana yang tidak?', NULL, 2, false),
  ('0a1d1400-0001-0002-0000-000000000003', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu bilang "tidak apa-apa" padahal tidak? 💡 Lanjut: Apa yang sebenarnya terjadi?', NULL, 3, false),
  ('0a1d1400-0001-0002-0000-000000000004', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Apa yang bikin kamu kesal minggu ini? 💡 Lanjut: Batas apa yang sepertinya dilanggar?', NULL, 4, false),
  ('0a1d1400-0001-0002-0000-000000000005', '0a1d1400-0000-0000-0001-000000000002', 'action', 'easy', NULL, 'Tulis tiga kalimat yang diawali "Aku capek karena..." Tidak perlu diperbaiki, cukup ditulis.', NULL, 5, false),
  ('0a1d1400-0001-0002-0000-000000000006', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Apa yang sedang kamu rindukan? 💡 Lanjut: Bentuk kecilnya apa yang bisa kamu dapat minggu ini?', NULL, 6, false),
  ('0a1d1400-0001-0002-0000-000000000007', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Kalau sahabatmu merasakan yang kamu rasakan sekarang, apa yang akan kamu katakan kepadanya? 💡 Lanjut: Coba katakan itu ke dirimu.', NULL, 7, false),
  ('0a1d1400-0001-0002-0000-000000000008', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Apa yang belakangan membuatmu iri? 💡 Lanjut: Keinginan apa yang ada di baliknya?', NULL, 8, false),
  ('0a1d1400-0001-0002-0000-000000000009', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu tertawa sampai sakit perut? 💡 Lanjut: Apa yang lucu waktu itu?', NULL, 9, false),
  ('0a1d1400-0001-0002-0000-000000000010', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Kalau hari terasa terlalu berat, siapa yang bisa kamu hubungi? 💡 Lanjut: Simpan namanya. Minta bantuan psikolog juga langkah yang baik.', NULL, 10, false),
  ('0a1d1400-0001-0003-0000-000000000001', '0a1d1400-0000-0000-0001-000000000003', 'action', 'easy', NULL, 'Tulis semua yang harus kamu ingat besok. Setelah tertulis, kepalamu boleh berhenti mengingatnya.', NULL, 1, true),
  ('0a1d1400-0001-0003-0000-000000000002', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Apa tiga hal yang kamu syukuri hari ini? 💡 Lanjut: Yang ketiga harus sangat kecil.', NULL, 2, false),
  ('0a1d1400-0001-0003-0000-000000000003', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Apa yang boleh kamu maafkan dari dirimu hari ini?', NULL, 3, false),
  ('0a1d1400-0001-0003-0000-000000000004', '0a1d1400-0000-0000-0001-000000000003', 'action', 'easy', NULL, 'Tarik napas empat hitungan, embuskan enam hitungan. Ulangi lima kali, pelan-pelan saja.', NULL, 4, false),
  ('0a1d1400-0001-0003-0000-000000000005', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Apa yang sebenarnya sudah cukup, tetapi masih kamu anggap kurang?', NULL, 5, false),
  ('0a1d1400-0001-0003-0000-000000000006', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Apa satu hal yang bisa kamu lepaskan malam ini? 💡 Lanjut: Apa yang terjadi kalau kamu benar-benar melepaskannya?', NULL, 6, false),
  ('0a1d1400-0001-0003-0000-000000000007', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Istirahat seperti apa yang paling kamu butuhkan sekarang: tidur, sepi, bergerak, atau ditemani?', NULL, 7, false),
  ('0a1d1400-0001-0003-0000-000000000008', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Apa yang kamu tunggu dari besok, sekecil apa pun?', NULL, 8, false),
  ('0a1d1400-0001-0003-0000-000000000009', '0a1d1400-0000-0000-0001-000000000003', 'action', 'easy', NULL, 'Taruh HP di tempat yang tidak terjangkau dari kasur malam ini. Besok pagi, ingat apa bedanya.', NULL, 9, false),
  ('0a1d1400-0001-0003-0000-000000000010', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Kalau hari ini punya satu pelajaran, apa bunyinya? 💡 Lanjut: Tulis dalam satu kalimat, lalu tutup harinya.', NULL, 10, false),
  ('0a1d1400-0002-0001-0000-000000000001', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Hal apa yang tetap kamu lakukan walaupun tidak ada yang memuji? 💡 Lanjut: Apa yang membuatmu terus melakukannya?', NULL, 1, true),
  ('0a1d1400-0002-0001-0000-000000000002', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu bangga pada pilihanmu sendiri? 💡 Lanjut: Nilai apa yang kamu bela waktu itu?', NULL, 2, true),
  ('0a1d1400-0002-0001-0000-000000000003', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Sifat apa yang paling kamu hargai pada orang lain? 💡 Lanjut: Seberapa sering kamu menunjukkannya sendiri?', NULL, 3, false),
  ('0a1d1400-0002-0001-0000-000000000004', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Apa yang bikin kamu marah saat melihatnya terjadi pada orang lain?', NULL, 4, false),
  ('0a1d1400-0002-0001-0000-000000000005', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Kalau uang bukan masalah selama setahun, apa yang tetap akan kamu kerjakan?', NULL, 5, false),
  ('0a1d1400-0002-0001-0000-000000000006', '0a1d1400-0000-0000-0002-000000000001', 'action', 'easy', NULL, 'Tulis lima hal yang penting buatmu, lalu coret dua. Tiga yang tersisa apa?', NULL, 6, false),
  ('0a1d1400-0002-0001-0000-000000000007', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Janji apa kepada diri sendiri yang selalu kamu tepati? 💡 Lanjut: Janji mana yang paling sering kamu ingkari?', NULL, 7, false),
  ('0a1d1400-0002-0001-0000-000000000008', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Pendapat apa yang kamu pegang, padahal orang di sekitarmu tidak setuju? 💡 Lanjut: Dari mana asalnya?', NULL, 8, false),
  ('0a1d1400-0002-0001-0000-000000000009', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Kapan kamu merasa hidupmu sejalan dengan yang kamu percaya? 💡 Lanjut: Kapan terasa jauh?', NULL, 9, false),
  ('0a1d1400-0002-0001-0000-000000000010', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Kalau orang mengingatmu lewat satu hal saja, kamu ingin itu apa?', NULL, 10, false),
  ('0a1d1400-0002-0002-0000-000000000001', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Apa yang biasanya kamu lakukan saat sedang menghindari sesuatu? 💡 Lanjut: Sekarang sedang menghindari apa?', NULL, 1, true),
  ('0a1d1400-0002-0002-0000-000000000002', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Pada jam berapa kamu paling jernih berpikir? 💡 Lanjut: Dipakai untuk apa jam itu selama ini?', NULL, 2, false),
  ('0a1d1400-0002-0002-0000-000000000003', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Kebiasaan apa yang dulu menolongmu, tetapi sekarang malah menghambat?', NULL, 3, false),
  ('0a1d1400-0002-0002-0000-000000000004', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Pujian seperti apa yang susah kamu terima? 💡 Lanjut: Kira-kira kenapa?', NULL, 4, false),
  ('0a1d1400-0002-0002-0000-000000000005', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Kapan kamu cenderung bilang "ya" padahal ingin bilang "tidak"? 💡 Lanjut: Kalimat menolak yang enak kamu ucapkan seperti apa?', NULL, 5, false),
  ('0a1d1400-0002-0002-0000-000000000006', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Apa tanda pertama bahwa kamu mulai kelelahan? 💡 Lanjut: Siapa yang biasanya lebih dulu menyadarinya?', NULL, 6, false),
  ('0a1d1400-0002-0002-0000-000000000007', '0a1d1400-0000-0000-0002-000000000002', 'action', 'easy', NULL, 'Buka catatan waktu layar di HP-mu. Apa yang mengejutkanmu, dan apa yang ingin kamu tukar?', NULL, 7, false),
  ('0a1d1400-0002-0002-0000-000000000008', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Saat ada masalah dengan orang, kamu cenderung bicara, diam, atau pergi? 💡 Lanjut: Kapan cara itu berhasil?', NULL, 8, false),
  ('0a1d1400-0002-0002-0000-000000000009', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Hal apa yang selalu kamu mulai, tetapi jarang selesai? 💡 Lanjut: Mau dilanjutkan, atau boleh dihentikan dengan sadar?', NULL, 9, false),
  ('0a1d1400-0002-0002-0000-000000000010', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Apa satu kebiasaan kecil yang membuat harimu hampir selalu lebih baik?', NULL, 10, false),
  ('0a1d1400-0002-0003-0000-000000000001', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Waktu kecil, kamu paling betah melakukan apa? 💡 Lanjut: Di mana jejaknya dalam hidupmu sekarang?', NULL, 1, true),
  ('0a1d1400-0002-0003-0000-000000000002', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Siapa yang paling memengaruhi cara berpikirmu? 💡 Lanjut: Apa yang kamu ambil darinya, dan apa yang tidak?', NULL, 2, false),
  ('0a1d1400-0002-0003-0000-000000000003', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Keputusan apa yang mengubah arah hidupmu? 💡 Lanjut: Waktu itu kamu tahu atau tidak?', NULL, 3, false),
  ('0a1d1400-0002-0003-0000-000000000004', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Sebutan apa tentang dirimu yang sejak lama kamu percaya, misalnya "si pemalu"? 💡 Lanjut: Masih benarkah sekarang?', NULL, 4, false),
  ('0a1d1400-0002-0003-0000-000000000005', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Hal sulit apa yang pernah kamu lewati, dan sekarang bisa kamu ceritakan dengan tenang? 💡 Lanjut: Apa yang menolongmu waktu itu?', NULL, 5, false),
  ('0a1d1400-0002-0003-0000-000000000006', '0a1d1400-0000-0000-0002-000000000003', 'action', 'easy', NULL, 'Cari satu foto lamamu di HP. Tulis satu kalimat untuk orang di foto itu.', NULL, 6, false),
  ('0a1d1400-0002-0003-0000-000000000007', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Kegagalan mana yang belakangan kamu syukuri? 💡 Lanjut: Apa yang terbuka karenanya?', NULL, 7, false),
  ('0a1d1400-0002-0003-0000-000000000008', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Apa yang dulu sangat penting buatmu, tetapi sekarang tidak lagi?', NULL, 8, false),
  ('0a1d1400-0002-0003-0000-000000000009', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Bagian mana dari dirimu yang ingin lebih dikenal orang? 💡 Lanjut: Siapa yang aman untuk mulai tahu?', NULL, 9, false),
  ('0a1d1400-0002-0003-0000-000000000010', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Kalau hidupmu sampai hari ini adalah buku, bab ini judulnya apa? 💡 Lanjut: Bab berikutnya?', NULL, 10, false),
  ('0a1d1400-0003-0001-0000-000000000001', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Bagian mana dari pekerjaan atau kuliahmu yang membuatmu lupa waktu? 💡 Lanjut: Bisakah porsinya ditambah sedikit?', NULL, 1, true),
  ('0a1d1400-0003-0001-0000-000000000002', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Apa yang orang lain sering minta bantuanmu? 💡 Lanjut: Kamu menikmatinya atau tidak?', NULL, 2, true),
  ('0a1d1400-0003-0001-0000-000000000003', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Apa arti "berhasil" menurutmu, bukan menurut orang tua atau teman?', NULL, 3, false),
  ('0a1d1400-0003-0001-0000-000000000004', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Kemampuan apa yang ingin kamu punya setahun lagi? 💡 Lanjut: Apa latihan paling kecilnya minggu ini?', NULL, 4, false),
  ('0a1d1400-0003-0001-0000-000000000005', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu merasa pekerjaanmu berguna? 💡 Lanjut: Untuk siapa?', NULL, 5, false),
  ('0a1d1400-0003-0001-0000-000000000006', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Kalau kamu tidak takut terlihat bodoh, apa yang akan kamu coba?', NULL, 6, false),
  ('0a1d1400-0003-0001-0000-000000000007', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Apa yang kamu bandingkan dengan orang lain belakangan ini? 💡 Lanjut: Apa yang tidak kamu lihat dari hidup mereka?', NULL, 7, false),
  ('0a1d1400-0003-0001-0000-000000000008', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Pekerjaan seperti apa yang tidak ingin kamu jalani sepuluh tahun lagi?', NULL, 8, false),
  ('0a1d1400-0003-0001-0000-000000000009', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Apa yang sudah kamu capai, tetapi belum sempat kamu rayakan? 💡 Lanjut: Rayakan dengan apa?', NULL, 9, false),
  ('0a1d1400-0003-0001-0000-000000000010', '0a1d1400-0000-0000-0003-000000000001', 'action', 'easy', NULL, 'Pilih satu tugas yang sudah lama tertunda. Kerjakan lima menit pertama sekarang.', NULL, 10, false),
  ('0a1d1400-0003-0002-0000-000000000001', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Bersama siapa kamu tidak perlu berpura-pura? 💡 Lanjut: Kapan terakhir kali kalian bertemu?', NULL, 1, true),
  ('0a1d1400-0003-0002-0000-000000000002', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Hubungan mana yang ingin kamu rawat lebih baik tahun ini? 💡 Lanjut: Mulai dari hal kecil apa?', NULL, 2, false),
  ('0a1d1400-0003-0002-0000-000000000003', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Apa yang orang terdekatmu perlu tahu, tetapi belum kamu katakan? 💡 Lanjut: Apa yang menahanmu?', NULL, 3, false),
  ('0a1d1400-0003-0002-0000-000000000004', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Bagaimana biasanya kamu menunjukkan sayang? 💡 Lanjut: Apakah mereka menangkapnya?', NULL, 4, false),
  ('0a1d1400-0003-0002-0000-000000000005', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Kepada siapa kamu ingin berterima kasih, tetapi belum sempat?', NULL, 5, false),
  ('0a1d1400-0003-0002-0000-000000000006', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Hubungan mana yang membuatmu lebih sering lelah daripada senang? 💡 Lanjut: Batas kecil apa yang bisa kamu buat?', NULL, 6, false),
  ('0a1d1400-0003-0002-0000-000000000007', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu meminta bantuan? 💡 Lanjut: Bagaimana rasanya?', NULL, 7, false),
  ('0a1d1400-0003-0002-0000-000000000008', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Teman seperti apa kamu setahun belakangan? 💡 Lanjut: Teman seperti apa yang ingin kamu jadi?', NULL, 8, false),
  ('0a1d1400-0003-0002-0000-000000000009', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Adakah maaf yang ingin kamu ucapkan? 💡 Lanjut: Kalau belum siap, tulis dulu tanpa dikirim.', NULL, 9, false),
  ('0a1d1400-0003-0002-0000-000000000010', '0a1d1400-0000-0000-0003-000000000002', 'action', 'easy', NULL, 'Kirim satu pesan pendek ke orang yang tadi terlintas. Tidak perlu alasan khusus.', NULL, 10, false),
  ('0a1d1400-0003-0003-0000-000000000001', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Keputusan apa yang sedang kamu tunda? 💡 Lanjut: Informasi apa yang sebenarnya masih kurang?', NULL, 1, true),
  ('0a1d1400-0003-0003-0000-000000000002', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Hari biasa yang kamu inginkan tiga tahun lagi seperti apa, dari bangun sampai tidur?', NULL, 2, false),
  ('0a1d1400-0003-0003-0000-000000000003', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Apa yang harus kamu kurangi supaya hal penting punya tempat?', NULL, 3, false),
  ('0a1d1400-0003-0003-0000-000000000004', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Apa hal terburuk yang masuk akal kalau kamu mencoba? 💡 Lanjut: Kalau itu terjadi, apa yang akan kamu lakukan?', NULL, 4, false),
  ('0a1d1400-0003-0003-0000-000000000005', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Apa hal terbaik yang masuk akal kalau kamu mencoba?', NULL, 5, false),
  ('0a1d1400-0003-0003-0000-000000000006', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Nasihat apa yang sering kamu berikan ke orang lain, tetapi jarang kamu jalani?', NULL, 6, false),
  ('0a1d1400-0003-0003-0000-000000000007', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Apa yang akan disyukuri dirimu setahun lagi kalau kamu mulai sekarang?', NULL, 7, false),
  ('0a1d1400-0003-0003-0000-000000000008', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Kalau hanya boleh punya satu tujuan sampai akhir bulan, kamu pilih apa? 💡 Lanjut: Apa yang boleh menunggu?', NULL, 8, false),
  ('0a1d1400-0003-0003-0000-000000000009', '0a1d1400-0000-0000-0003-000000000003', 'action', 'easy', NULL, 'Tulis surat tiga kalimat untuk dirimu enam bulan lagi. Pasang pengingat untuk membacanya.', NULL, 9, false),
  ('0a1d1400-0003-0003-0000-000000000010', '0a1d1400-0000-0000-0003-000000000003', 'action', 'easy', NULL, 'Dari semua kartu yang sudah kamu jawab, pilih satu hal kecil untuk dilakukan besok. Tulis jamnya.', NULL, 10, false)
ON CONFLICT (id) DO UPDATE SET section_id = EXCLUDED.section_id, card_type = EXCLUDED.card_type, difficulty = EXCLUDED.difficulty,
  level = EXCLUDED.level, content_text = EXCLUDED.content_text, details = EXCLUDED.details, sort_order = EXCLUDED.sort_order, is_free_preview = EXCLUDED.is_free_preview;

COMMIT;
