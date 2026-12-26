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
  ('0a1d1400-0001-0001-0000-000000000001', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Kalau hari ini cuma boleh menyisakan satu foto, foto apa? 💡 Lanjut: Apa yang kelihatan di pinggir fotonya?', NULL, 1, true),
  ('0a1d1400-0001-0001-0000-000000000002', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Apa yang paling banyak menghabiskan tenagamu hari ini? 💡 Lanjut: Sepadan atau tidak?', NULL, 2, true),
  ('0a1d1400-0001-0001-0000-000000000003', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Kapan hari ini kamu berhenti memikirkan pendapat orang? 💡 Lanjut: Sedang apa kamu waktu itu?', NULL, 3, false),
  ('0a1d1400-0001-0001-0000-000000000004', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Tadi pagi kamu menduga hari ini bakal seperti apa? 💡 Lanjut: Bagian mana yang meleset?', NULL, 4, false),
  ('0a1d1400-0001-0001-0000-000000000005', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Percakapan mana hari ini yang masih terngiang? 💡 Lanjut: Apa yang sebenarnya ingin kamu katakan waktu itu?', NULL, 5, false),
  ('0a1d1400-0001-0001-0000-000000000006', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Apa satu hal yang kamu tunda hari ini? 💡 Lanjut: Apa yang membuatnya terasa berat?', NULL, 6, false),
  ('0a1d1400-0001-0001-0000-000000000007', '0a1d1400-0000-0000-0001-000000000001', 'action', 'easy', NULL, 'Beri judul untuk hari ini, seperti judul bab di buku. Tulis di catatan HP-mu.', NULL, 7, false),
  ('0a1d1400-0001-0001-0000-000000000008', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Siapa yang membuat harimu sedikit lebih ringan? 💡 Lanjut: Sudah tahukah ia?', NULL, 8, false),
  ('0a1d1400-0001-0001-0000-000000000009', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Kalau hari ini bisa diulang dari pukul 12 siang, apa yang kamu ubah? 💡 Lanjut: Apa yang tetap kamu biarkan?', NULL, 9, false),
  ('0a1d1400-0001-0001-0000-000000000010', '0a1d1400-0000-0000-0001-000000000001', 'talk', 'easy', NULL, 'Hal kecil apa yang kamu lakukan dengan baik hari ini, walaupun tidak ada yang melihat?', NULL, 10, false),
  ('0a1d1400-0001-0002-0000-000000000001', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Satu kata untuk perasaanmu sekarang. Apa? 💡 Lanjut: Di bagian tubuh mana kamu merasakannya?', NULL, 1, true),
  ('0a1d1400-0001-0002-0000-000000000002', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Kekhawatiran apa yang paling suka muncul saat lampu sudah mati? 💡 Lanjut: Kira-kira besok siang masih sebesar itu?', NULL, 2, false),
  ('0a1d1400-0001-0002-0000-000000000003', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu bilang "tidak apa-apa" padahal tidak? 💡 Lanjut: Apa yang sebenarnya terjadi?', NULL, 3, false),
  ('0a1d1400-0001-0002-0000-000000000004', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Apa yang bikin kamu kesal minggu ini? 💡 Lanjut: Batas apa yang sepertinya dilanggar?', NULL, 4, false),
  ('0a1d1400-0001-0002-0000-000000000005', '0a1d1400-0000-0000-0001-000000000002', 'action', 'easy', NULL, 'Tulis tiga kalimat yang diawali "Aku capek karena..." Tidak perlu diperbaiki, cukup ditulis.', NULL, 5, false),
  ('0a1d1400-0001-0002-0000-000000000006', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Apa yang sedang kamu rindukan? 💡 Lanjut: Bentuk kecilnya apa yang bisa kamu dapat minggu ini?', NULL, 6, false),
  ('0a1d1400-0001-0002-0000-000000000007', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Kalau sahabatmu merasakan yang kamu rasakan sekarang, apa yang akan kamu katakan kepadanya? 💡 Lanjut: Coba katakan itu ke dirimu.', NULL, 7, false),
  ('0a1d1400-0001-0002-0000-000000000008', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Apa yang belakangan membuatmu iri? 💡 Lanjut: Keinginan apa yang ada di baliknya?', NULL, 8, false),
  ('0a1d1400-0001-0002-0000-000000000009', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Pesan, video, atau kejadian apa yang terakhir membuatmu tertawa sendirian? 💡 Lanjut: Ceritakan ke satu orang besok.', NULL, 9, false),
  ('0a1d1400-0001-0002-0000-000000000010', '0a1d1400-0000-0000-0001-000000000002', 'talk', 'easy', NULL, 'Kalau hari terasa terlalu berat, siapa yang bisa kamu hubungi? 💡 Lanjut: Simpan namanya. Minta bantuan psikolog juga langkah yang baik.', NULL, 10, false),
  ('0a1d1400-0001-0003-0000-000000000001', '0a1d1400-0000-0000-0001-000000000003', 'action', 'easy', NULL, 'Tulis semua yang harus kamu ingat besok. Setelah tertulis, kepalamu boleh berhenti mengingatnya.', NULL, 1, true),
  ('0a1d1400-0001-0003-0000-000000000002', '0a1d1400-0000-0000-0001-000000000003', 'action', 'easy', NULL, 'Sebutkan tiga hal yang hari ini berjalan biasa saja: tidak rusak, tidak hilang, tidak terlambat.', NULL, 2, false),
  ('0a1d1400-0001-0003-0000-000000000003', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Kalau temanmu melakukan kesalahan yang kamu buat hari ini, berapa menit kamu akan kesal kepadanya? 💡 Lanjut: Beri dirimu waktu yang sama, lalu selesai.', NULL, 3, false),
  ('0a1d1400-0001-0003-0000-000000000004', '0a1d1400-0000-0000-0001-000000000003', 'action', 'easy', NULL, 'Tarik napas empat hitungan, embuskan enam hitungan. Ulangi lima kali, pelan-pelan saja.', NULL, 4, false),
  ('0a1d1400-0001-0003-0000-000000000005', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Barang apa di kamarmu yang dulu sangat kamu idamkan, dan sekarang terasa biasa? 💡 Lanjut: Dulu berapa lama kamu menunggunya?', NULL, 5, false),
  ('0a1d1400-0001-0003-0000-000000000006', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Kalau kepalamu punya tab seperti di HP, tab apa yang masih terbuka malam ini? 💡 Lanjut: Pilih satu yang boleh ditutup sampai besok.', NULL, 6, false),
  ('0a1d1400-0001-0003-0000-000000000007', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Istirahat seperti apa yang paling kamu butuhkan sekarang: tidur, sepi, bergerak, atau ditemani?', NULL, 7, false),
  ('0a1d1400-0001-0003-0000-000000000008', '0a1d1400-0000-0000-0001-000000000003', 'action', 'easy', NULL, 'Siapkan satu hal kecil yang akan menyenangkan dirimu besok pagi: baju, gelas, atau catatan. Lakukan sekarang.', NULL, 8, false),
  ('0a1d1400-0001-0003-0000-000000000009', '0a1d1400-0000-0000-0001-000000000003', 'action', 'easy', NULL, 'Taruh HP di tempat yang tidak terjangkau dari kasur malam ini. Besok pagi, ingat apa bedanya.', NULL, 9, false),
  ('0a1d1400-0001-0003-0000-000000000010', '0a1d1400-0000-0000-0001-000000000003', 'talk', 'easy', NULL, 'Kalau bisa mengirim satu kalimat ke dirimu tadi pagi, apa isinya? 💡 Lanjut: Setelah itu, tutup harinya.', NULL, 10, false),
  ('0a1d1400-0002-0001-0000-000000000001', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Hal apa yang tetap kamu lakukan walaupun tidak ada yang memuji? 💡 Lanjut: Apa yang membuatmu terus melakukannya?', NULL, 1, true),
  ('0a1d1400-0002-0001-0000-000000000002', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Pilihanmu yang mana yang dulu dipertanyakan orang, tetapi tetap kamu ambil? 💡 Lanjut: Kalau diulang, masih sama?', NULL, 2, true),
  ('0a1d1400-0002-0001-0000-000000000003', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Sifat apa yang paling kamu hargai pada orang lain? 💡 Lanjut: Seberapa sering kamu menunjukkannya sendiri?', NULL, 3, false),
  ('0a1d1400-0002-0001-0000-000000000004', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Apa yang bikin kamu marah saat melihatnya terjadi pada orang lain?', NULL, 4, false),
  ('0a1d1400-0002-0001-0000-000000000005', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Tabunganmu cukup untuk setahun tanpa bekerja. Selasa pukul sepuluh pagi, kamu sedang apa?', NULL, 5, false),
  ('0a1d1400-0002-0001-0000-000000000006', '0a1d1400-0000-0000-0002-000000000001', 'action', 'easy', NULL, 'Tulis lima hal yang penting buatmu, lalu coret dua. Tiga yang tersisa apa?', NULL, 6, false),
  ('0a1d1400-0002-0001-0000-000000000007', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Janji apa kepada diri sendiri yang selalu kamu tepati? 💡 Lanjut: Janji mana yang paling sering kamu ingkari?', NULL, 7, false),
  ('0a1d1400-0002-0001-0000-000000000008', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Pendapat apa yang kamu pegang, padahal orang di sekitarmu tidak setuju? 💡 Lanjut: Dari mana asalnya?', NULL, 8, false),
  ('0a1d1400-0002-0001-0000-000000000009', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Uang terakhir yang kamu keluarkan tanpa menyesal dipakai untuk apa? 💡 Lanjut: Apa yang penting buatmu di balik itu?', NULL, 9, false),
  ('0a1d1400-0002-0001-0000-000000000010', '0a1d1400-0000-0000-0002-000000000001', 'talk', 'easy', NULL, 'Kalau teman-temanmu membicarakanmu saat kamu tidak ada, cerita apa yang kamu harap keluar? 💡 Lanjut: Cerita apa yang mungkin benar-benar keluar?', NULL, 10, false),
  ('0a1d1400-0002-0002-0000-000000000001', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Apa yang biasanya kamu lakukan saat sedang menghindari sesuatu? 💡 Lanjut: Sekarang sedang menghindari apa?', NULL, 1, true),
  ('0a1d1400-0002-0002-0000-000000000002', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Pada jam berapa kamu paling jernih berpikir? 💡 Lanjut: Dipakai untuk apa jam itu selama ini?', NULL, 2, false),
  ('0a1d1400-0002-0002-0000-000000000003', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Kebiasaan apa yang masih kamu lakukan, padahal alasannya sudah tidak ada? 💡 Lanjut: Dulu gunanya apa?', NULL, 3, false),
  ('0a1d1400-0002-0002-0000-000000000004', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Pujian seperti apa yang susah kamu terima? 💡 Lanjut: Kira-kira kenapa?', NULL, 4, false),
  ('0a1d1400-0002-0002-0000-000000000005', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Kapan kamu cenderung bilang "ya" padahal ingin bilang "tidak"? 💡 Lanjut: Kalimat menolak yang enak kamu ucapkan seperti apa?', NULL, 5, false),
  ('0a1d1400-0002-0002-0000-000000000006', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Apa tanda pertama bahwa kamu mulai kelelahan? 💡 Lanjut: Siapa yang biasanya lebih dulu menyadarinya?', NULL, 6, false),
  ('0a1d1400-0002-0002-0000-000000000007', '0a1d1400-0000-0000-0002-000000000002', 'action', 'easy', NULL, 'Buka catatan waktu layar di HP-mu. Apa yang mengejutkanmu, dan apa yang ingin kamu tukar?', NULL, 7, false),
  ('0a1d1400-0002-0002-0000-000000000008', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Saat ada masalah dengan orang, kamu cenderung bicara, diam, atau pergi? 💡 Lanjut: Kapan cara itu berhasil?', NULL, 8, false),
  ('0a1d1400-0002-0002-0000-000000000009', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Hal apa yang selalu kamu mulai, tetapi jarang selesai? 💡 Lanjut: Mau dilanjutkan, atau boleh dihentikan dengan sadar?', NULL, 9, false),
  ('0a1d1400-0002-0002-0000-000000000010', '0a1d1400-0000-0000-0002-000000000002', 'talk', 'easy', NULL, 'Kalau pagimu berantakan, apa yang biasanya terlewat? 💡 Lanjut: Berapa menit sebenarnya yang dibutuhkan untuk itu?', NULL, 10, false),
  ('0a1d1400-0002-0003-0000-000000000001', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Waktu kecil, kamu paling betah melakukan apa? 💡 Lanjut: Di mana jejaknya dalam hidupmu sekarang?', NULL, 1, true),
  ('0a1d1400-0002-0003-0000-000000000002', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Kalimat siapa yang tanpa sadar sering kamu ulangi ke orang lain? 💡 Lanjut: Kamu masih setuju dengan isinya?', NULL, 2, false),
  ('0a1d1400-0002-0003-0000-000000000003', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Kebetulan kecil apa yang ternyata membelokkan hidupmu, misalnya ikut teman ke suatu acara? 💡 Lanjut: Kalau hari itu kamu di rumah saja, sekarang kamu di mana?', NULL, 3, false),
  ('0a1d1400-0002-0003-0000-000000000004', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Sebutan apa tentang dirimu yang sejak lama kamu percaya, misalnya "si pemalu"? 💡 Lanjut: Masih benarkah sekarang?', NULL, 4, false),
  ('0a1d1400-0002-0003-0000-000000000005', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Masalah apa yang dulu membuatmu susah tidur, dan sekarang jarang kamu ingat? 💡 Lanjut: Kapan kira-kira ia mulai mengecil?', NULL, 5, false),
  ('0a1d1400-0002-0003-0000-000000000006', '0a1d1400-0000-0000-0002-000000000003', 'action', 'easy', NULL, 'Cari satu foto lamamu di HP. Tulis satu kalimat untuk orang di foto itu.', NULL, 6, false),
  ('0a1d1400-0002-0003-0000-000000000007', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Penolakan mana yang dulu membuatmu sedih, tetapi sekarang malah membuatmu lega? 💡 Lanjut: Kalau waktu itu diterima, kamu sedang apa sekarang?', NULL, 7, false),
  ('0a1d1400-0002-0003-0000-000000000008', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Barang apa yang dulu kamu jaga mati-matian, dan sekarang entah di mana? 💡 Lanjut: Apa yang sekarang menggantikan tempatnya?', NULL, 8, false),
  ('0a1d1400-0002-0003-0000-000000000009', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Apa yang sering salah ditebak orang tentang kamu? 💡 Lanjut: Siapa yang pernah menebak dengan benar?', NULL, 9, false),
  ('0a1d1400-0002-0003-0000-000000000010', '0a1d1400-0000-0000-0002-000000000003', 'talk', 'easy', NULL, 'Kalau hidupmu film dan dijeda tepat sekarang, penonton sedang tegang, tertawa, atau mengantuk? 💡 Lanjut: Adegan berikutnya apa?', NULL, 10, false),
  ('0a1d1400-0003-0001-0000-000000000001', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu lupa makan karena asyik mengerjakan sesuatu? 💡 Lanjut: Apa yang kamu kerjakan waktu itu?', NULL, 1, true),
  ('0a1d1400-0003-0001-0000-000000000002', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Apa yang orang lain sering minta bantuanmu? 💡 Lanjut: Kamu menikmatinya atau tidak?', NULL, 2, true),
  ('0a1d1400-0003-0001-0000-000000000003', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Kalau tidak boleh diceritakan ke siapa pun, pencapaian apa yang masih kamu inginkan?', NULL, 3, false),
  ('0a1d1400-0003-0001-0000-000000000004', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Kemampuan siapa yang membuatmu berpikir, "Enak, ya, bisa begitu"? 💡 Lanjut: Bagian mana yang bisa kamu coba 15 menit minggu ini?', NULL, 4, false),
  ('0a1d1400-0003-0001-0000-000000000005', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu merasa pekerjaanmu berguna? 💡 Lanjut: Untuk siapa?', NULL, 5, false),
  ('0a1d1400-0003-0001-0000-000000000006', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Apa yang sudah lama tersimpan di draf, keranjang, atau catatanmu, tetapi belum berani kamu mulai? 💡 Lanjut: Apa hal paling memalukan yang mungkin terjadi?', NULL, 6, false),
  ('0a1d1400-0003-0001-0000-000000000007', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Apa yang kamu bandingkan dengan orang lain belakangan ini? 💡 Lanjut: Apa yang tidak kamu lihat dari hidup mereka?', NULL, 7, false),
  ('0a1d1400-0003-0001-0000-000000000008', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Pekerjaan seperti apa yang tidak ingin kamu jalani sepuluh tahun lagi?', NULL, 8, false),
  ('0a1d1400-0003-0001-0000-000000000009', '0a1d1400-0000-0000-0003-000000000001', 'talk', 'easy', NULL, 'Apa yang sudah kamu capai, tetapi belum sempat kamu rayakan? 💡 Lanjut: Rayakan dengan apa?', NULL, 9, false),
  ('0a1d1400-0003-0001-0000-000000000010', '0a1d1400-0000-0000-0003-000000000001', 'action', 'easy', NULL, 'Pilih satu tugas yang sudah lama tertunda. Kerjakan lima menit pertama sekarang.', NULL, 10, false),
  ('0a1d1400-0003-0002-0000-000000000001', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Bersama siapa kamu tidak perlu berpura-pura? 💡 Lanjut: Kapan terakhir kali kalian bertemu?', NULL, 1, true),
  ('0a1d1400-0003-0002-0000-000000000002', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Chat siapa yang makin turun di daftarmu, padahal kamu tidak mau kehilangan orangnya? 💡 Lanjut: Cari satu foto lama kalian, lalu kirimkan.', NULL, 2, false),
  ('0a1d1400-0003-0002-0000-000000000003', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Apa yang orang terdekatmu perlu tahu, tetapi belum kamu katakan? 💡 Lanjut: Apa yang menahanmu?', NULL, 3, false),
  ('0a1d1400-0003-0002-0000-000000000004', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu menunjukkan sayang tanpa bilang apa-apa? 💡 Lanjut: Kira-kira ia sadar atau tidak?', NULL, 4, false),
  ('0a1d1400-0003-0002-0000-000000000005', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Siapa yang pernah menolongmu dan mungkin sudah lupa, tetapi kamu belum? 💡 Lanjut: Tulis satu kalimat untuknya.', NULL, 5, false),
  ('0a1d1400-0003-0002-0000-000000000006', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Hubungan mana yang membuatmu lebih sering lelah daripada senang? 💡 Lanjut: Batas kecil apa yang bisa kamu buat?', NULL, 6, false),
  ('0a1d1400-0003-0002-0000-000000000007', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Kapan terakhir kali kamu meminta bantuan? 💡 Lanjut: Bagaimana rasanya?', NULL, 7, false),
  ('0a1d1400-0003-0002-0000-000000000008', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Teman seperti apa kamu setahun belakangan? 💡 Lanjut: Teman seperti apa yang ingin kamu jadi?', NULL, 8, false),
  ('0a1d1400-0003-0002-0000-000000000009', '0a1d1400-0000-0000-0003-000000000002', 'talk', 'easy', NULL, 'Adakah maaf yang ingin kamu ucapkan? 💡 Lanjut: Kalau belum siap, tulis dulu tanpa dikirim.', NULL, 9, false),
  ('0a1d1400-0003-0002-0000-000000000010', '0a1d1400-0000-0000-0003-000000000002', 'action', 'easy', NULL, 'Kirim satu pesan pendek ke orang yang tadi terlintas. Tidak perlu alasan khusus.', NULL, 10, false),
  ('0a1d1400-0003-0003-0000-000000000001', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Keputusan apa yang sedang kamu tunda? 💡 Lanjut: Informasi apa yang sebenarnya masih kurang?', NULL, 1, true),
  ('0a1d1400-0003-0003-0000-000000000002', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Hari biasa yang kamu inginkan tiga tahun lagi seperti apa, dari bangun sampai tidur?', NULL, 2, false),
  ('0a1d1400-0003-0003-0000-000000000003', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Buka kalendermu minggu ini. Acara mana yang kalau batal malah membuatmu lega? 💡 Lanjut: Bisakah yang seperti itu dikurangi?', NULL, 3, false),
  ('0a1d1400-0003-0003-0000-000000000004', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Apa hal terburuk yang masuk akal kalau kamu mencoba? 💡 Lanjut: Kalau itu terjadi, apa yang akan kamu lakukan?', NULL, 4, false),
  ('0a1d1400-0003-0003-0000-000000000005', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Kamu mencoba, dan ternyata berhasil. Siapa orang pertama yang kamu telepon? 💡 Lanjut: Kalimat pertamamu apa?', NULL, 5, false),
  ('0a1d1400-0003-0003-0000-000000000006', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Nasihat apa yang sering kamu berikan ke orang lain, tetapi jarang kamu jalani?', NULL, 6, false),
  ('0a1d1400-0003-0003-0000-000000000007', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Setahun lagi kamu membuka galeri HP. Foto apa yang kamu harap ada di sana? 💡 Lanjut: Apa yang perlu terjadi bulan ini supaya foto itu ada?', NULL, 7, false),
  ('0a1d1400-0003-0003-0000-000000000008', '0a1d1400-0000-0000-0003-000000000003', 'talk', 'easy', NULL, 'Kalau sampai akhir bulan cuma satu urusan yang boleh selesai, mana yang paling melegakan? 💡 Lanjut: Mana yang ternyata boleh menunggu?', NULL, 8, false),
  ('0a1d1400-0003-0003-0000-000000000009', '0a1d1400-0000-0000-0003-000000000003', 'action', 'easy', NULL, 'Tulis surat tiga kalimat untuk dirimu enam bulan lagi. Pasang pengingat untuk membacanya.', NULL, 9, false),
  ('0a1d1400-0003-0003-0000-000000000010', '0a1d1400-0000-0000-0003-000000000003', 'action', 'easy', NULL, 'Dari semua kartu yang sudah kamu jawab, pilih satu hal kecil untuk dilakukan besok. Tulis jamnya.', NULL, 10, false)
ON CONFLICT (id) DO UPDATE SET section_id = EXCLUDED.section_id, card_type = EXCLUDED.card_type, difficulty = EXCLUDED.difficulty,
  level = EXCLUDED.level, content_text = EXCLUDED.content_text, details = EXCLUDED.details, sort_order = EXCLUDED.sort_order, is_free_preview = EXCLUDED.is_free_preview;

COMMIT;
