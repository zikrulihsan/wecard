-- ============================================================
-- SEED: Kategori "Anak & Orang Tua"
--   Section 1: Orang Tua & Anak  — pertanyaan dua arah antara
--              orang tua dan anak
--   Section 2: Kids & Life       — role play + cerita/studi kasus
--              pengalaman anak di sekolah
-- ============================================================

-- Category
INSERT INTO categories (id, slug, name, description, is_free, sort_order, theme) VALUES
  ('22222222-2222-2222-2222-222222222222', 'anak-orang-tua', 'Anak & Orang Tua', 'Kartu untuk dimainkan orang tua bersama anak — pertanyaan hangat tentang hubungan kalian, plus role play dan studi kasus dari keseharian anak di sekolah.', true, 2, 'sky');

-- Sections
INSERT INTO sections (id, category_id, slug, name, description, icon, sort_order) VALUES
  ('bbbb0001-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'orang-tua-anak', 'Orang Tua & Anak', 'Pertanyaan bolak-balik: anak bertanya ke orang tua, orang tua bertanya ke anak.', '👨‍👩‍👧', 1),
  ('bbbb0002-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'kids-and-life', 'Kids & Life', 'Role play dan studi kasus seputar cerita serta pengalaman anak di sekolah.', '🎒', 2);

-- ============================================================
-- ORANG TUA & ANAK (20 kartu: 12 talk, 8 action)
-- Kartu dibaca oleh siapa pun yang mengambilnya — "orang di
-- depanmu" bisa berarti orang tua atau anak.
-- ============================================================
INSERT INTO cards (section_id, card_type, difficulty, content_text, sort_order, is_free_preview) VALUES
  -- Talk
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'easy', 'Kalau hari Minggu ini cuma boleh satu kegiatan bareng, kamu pilih apa? 💡 Lanjut: Siapa yang biasanya paling lama siap-siap?', 1, true),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'easy', 'Hal apa dari aku yang pengin kamu pamerkan ke temanmu? 💡 Lanjut: Ada yang mau kamu sembunyikan juga nggak?', 2, true),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'easy', 'Kejadian bareng kita yang mana yang kalau diingat bikin kamu ketawa sendiri? 💡 Lanjut: Siapa yang paling malu waktu itu?', 3, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'easy', 'Kalau boleh minta satu hal dari aku minggu ini, kamu minta apa?', 4, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'easy', 'Menurut kamu, apa yang paling bikin aku tersenyum lebar?', 5, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'medium', 'Kejadian sepele apa minggu ini yang belum kamu ceritakan ke aku?', 6, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'medium', 'Kalau kamu lagi sakit, siapa yang paling kamu cari, dan kamu minta dibuatkan apa?', 7, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'medium', 'Pernah nggak aku bilang "iya, iya" padahal nggak dengar? Tirukan gayaku. 💡 Lanjut: Waktu itu kamu lagi cerita apa?', 8, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'medium', 'Aturan rumah mana yang paling sering dilanggar, dan siapa pelakunya? 💡 Lanjut: Yang bikin aturannya pernah melanggar juga nggak?', 9, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'medium', 'Sehari penuh kamu yang mengatur rumah ini. Apa yang pertama kali kamu larang? 💡 Lanjut: Siapa yang bakal protes duluan?', 10, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'medium', 'Kalau malam-malam kamu susah tidur, biasanya lagi mikirin apa? 💡 Lanjut: Aku pernah susah tidur juga. Mau tahu gara-gara apa?', 11, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'talk', 'medium', 'Kalau kita tukar badan sehari, bagian mana dari hidupku yang paling susah buat kamu? 💡 Lanjut: Sekarang aku jawab soal hidupmu.', 12, false),
  -- Action
  ('bbbb0001-0000-0000-0000-000000000001', 'action', 'easy', 'Peluk orang di depanmu selama 10 detik', 13, true),
  ('bbbb0001-0000-0000-0000-000000000001', 'action', 'easy', 'Tunjuk satu barang di ruangan ini yang mengingatkanmu pada orang di depanmu, lalu ceritakan kenapa', 14, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'action', 'easy', 'Tirukan gaya bicara orang di depanmu waktu lagi senang', 15, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'action', 'easy', 'Bergantian sebut satu kelakuan orang di depanmu yang bikin geleng-geleng, lalu satu yang bikin kamu senyum', 16, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'action', 'easy', 'Ceritakan keluarga kita versi kamu dalam 1 menit', 17, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'action', 'easy', 'Bikin yel-yel untuk besok pagi, paling lama 10 detik, lalu teriakkan bareng', 18, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'action', 'medium', 'Akui satu kesalahan kecil yang belum ketahuan. Orang di depanmu cuma boleh menjawab, "Oke, aku maafkan"', 19, false),
  ('bbbb0001-0000-0000-0000-000000000001', 'action', 'medium', 'Suit. Yang kalah menuruti satu permintaan kecil dari yang menang sebelum tidur malam ini', 20, false);

-- ============================================================
-- KIDS & LIFE (23 kartu: 14 talk, 9 action/role play)
-- ============================================================
INSERT INTO cards (section_id, card_type, difficulty, content_text, sort_order, is_free_preview) VALUES
  -- Talk — cerita & pengalaman
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'easy', 'Kejadian apa di sekolah hari ini yang sudah kamu ceritakan ke teman, tapi belum ke aku?', 1, true),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'easy', 'Siapa temanmu yang kalau nggak masuk, kelas jadi sepi? 💡 Lanjut: Dia biasanya ngapain?', 2, true),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'easy', 'Kalau satu pelajaran boleh dihapus sebulan, kamu hapus yang mana? 💡 Lanjut: Gurunya bakal bilang apa?', 3, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'easy', 'Kapan terakhir kali kamu pulang sekolah dan nggak sabar mau cerita? 💡 Lanjut: Ceritakan lagi, aku mau dengar.', 4, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Kalau ada tombol ulang di sekolah, kejadian mana minggu ini yang kamu ulang? 💡 Lanjut: Apa yang kamu ganti?', 5, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Kalau sahabatmu nggak masuk, waktu istirahat kamu sama siapa? 💡 Lanjut: Pernah nggak, nggak ada siapa-siapa?', 6, false),
  -- Talk — studi kasus
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'easy', 'Studi kasus: Kamu mengajak anak baru main, tapi sahabatmu cemberut. Kamu gimana?', 7, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Studi kasus: Temanmu diejek dan semua tertawa. Kamu juga sempat ikut tertawa. Habis itu kamu ngapain?', 8, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Studi kasus: PR-mu ketinggalan di rumah, tapi Bu Guru mengira kamu belum mengerjakan. Kamu bilang apa?', 9, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Studi kasus: Sahabatmu minta jawaban ulangan. Katanya, kalau nilainya jelek lagi dia dihukum. Kamu gimana?', 10, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Studi kasus: Kamu nggak sengaja merusak pensil teman, dan dia mengira orang lain pelakunya. Kamu gimana?', 11, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Studi kasus: Bekalmu hilang, ternyata dimakan teman yang nggak punya uang jajan. Kamu marah nggak?', 12, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Studi kasus: Kelompokmu menolak idemu. Ide yang mirip dipakai kelompok lain dan menang. Kamu bilang apa ke kelompokmu?', 13, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Studi kasus: Tetangga yang kamu kenal menjemputmu, katanya disuruh orang tuamu, tapi kamu nggak diberi kabar. Kamu gimana?', 14, false),
  -- Action — role play
  ('bbbb0002-0000-0000-0000-000000000002', 'action', 'easy', 'Role play: Kamu jadi guru, aku jadi murid yang telat masuk kelas. Mulai!', 15, true),
  ('bbbb0002-0000-0000-0000-000000000002', 'action', 'easy', 'Role play: Kamu murid baru yang pura-pura nggak gugup, aku teman sebangku yang banyak tanya. Mulai!', 16, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'action', 'easy', 'Role play: Kamu jadi orang tua, aku jadi anak yang susah bangun pagi', 17, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'action', 'easy', 'Role play: Kamu punya 30 detik untuk membujuk satu kelas supaya suka makanan favoritmu', 18, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'action', 'medium', 'Role play: Kita berdua rebutan giliran. Selesaikan tanpa berantem', 19, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'action', 'medium', 'Role play: Kamu mau minta maaf, tapi aku masih ngambek dan pura-pura nggak dengar. Coba terus!', 20, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'action', 'medium', 'Role play: Aku teman yang menangis, tapi nggak mau bilang kenapa. Kamu punya satu menit buat menemani', 21, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'action', 'medium', 'Role play: Aku membujukmu tiga kali supaya bolos les. Tolak tiga kali dengan kalimat yang berbeda', 22, false),
  ('bbbb0002-0000-0000-0000-000000000002', 'action', 'medium', 'Role play: Minta tolong ke guru saat kamu merasa tidak aman. Peragakan', 23, false);

-- ============================================================
-- SPECIAL CARDS (3 kartu)
-- ============================================================
INSERT INTO cards (section_id, card_type, difficulty, content_text, special_kind, sort_order) VALUES
  ('bbbb0001-0000-0000-0000-000000000001', 'special', 'easy', 'Free Pass — Kamu boleh skip 1 pertanyaan', 'free_pass', 100),
  ('bbbb0001-0000-0000-0000-000000000001', 'special', 'easy', 'Switch — Tukar pertanyaan dengan lawan mainmu', 'switch', 101),
  ('bbbb0001-0000-0000-0000-000000000001', 'special', 'easy', 'Double — Jawab + lakukan 1 action tambahan', 'double', 102);
