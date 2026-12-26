-- ============================================================
-- SEED: Kategori "Pasangan" dengan 50 kartu
-- ============================================================

-- Category
INSERT INTO categories (id, slug, name, description, is_free, sort_order, theme) VALUES
  ('11111111-1111-1111-1111-111111111111', 'pasangan', 'Pasangan', 'Kartu untuk pasangan — pertanyaan mendalam dan tantangan seru untuk mempererat hubungan kalian.', true, 1, 'pink');

-- Sections
INSERT INTO sections (id, category_id, slug, name, icon, sort_order) VALUES
  ('aaaa0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'warm-up', 'Warm Up', '🌱', 1),
  ('aaaa0002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'appreciation', 'Appreciation', '❤️', 2),
  ('aaaa0003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'deep-talk', 'Deep Talk', '💬', 3),
  ('aaaa0004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'intimate', 'Intimate', '🔥', 4),
  ('aaaa0005-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'future-dreams', 'Future & Dreams', '🎯', 5);

-- ============================================================
-- WARM UP (8 cards: 4 talk, 4 action)
-- ============================================================
INSERT INTO cards (section_id, card_type, difficulty, content_text, sort_order, is_free_preview) VALUES
  -- Talk
  ('aaaa0001-0000-0000-0000-000000000001', 'talk', 'easy', 'Tebak: apa yang hari ini bikin aku paling kesal? 💡 Lanjut: Kalau salah, kamu dengarkan ceritanya.', 1, true),
  ('aaaa0001-0000-0000-0000-000000000001', 'talk', 'easy', 'Kebiasaanku yang mana yang bikin kamu gemas, tapi jangan sampai aku berhenti?', 2, true),
  ('aaaa0001-0000-0000-0000-000000000001', 'talk', 'easy', 'Kita pergi sekarang juga, pakai baju yang ini dan uang Rp 50 ribu. Ke mana?', 3, false),
  ('aaaa0001-0000-0000-0000-000000000001', 'talk', 'easy', 'Makanan apa yang selalu kita rebutkan suapan terakhirnya? 💡 Lanjut: Siapa yang biasanya menang?', 4, false),
  -- Action
  ('aaaa0001-0000-0000-0000-000000000001', 'action', 'easy', 'Ceritakan 1 hal lucu hari ini dengan gaya lebay', 5, true),
  ('aaaa0001-0000-0000-0000-000000000001', 'action', 'easy', 'Tatap pasanganmu 10 detik tanpa bicara', 6, false),
  ('aaaa0001-0000-0000-0000-000000000001', 'action', 'easy', 'Tiru gaya pasanganmu saat lagi marah', 7, false),
  ('aaaa0001-0000-0000-0000-000000000001', 'action', 'easy', 'Peluk pasanganmu selama 20 detik', 8, false);

-- ============================================================
-- APPRECIATION (8 cards: 4 talk, 4 action)
-- ============================================================
INSERT INTO cards (section_id, card_type, difficulty, content_text, sort_order) VALUES
  -- Talk
  ('aaaa0002-0000-0000-0000-000000000002', 'talk', 'easy', 'Hal apa yang diam-diam aku kerjakan dan kamu tahu, tapi belum pernah kamu bilang?', 1),
  ('aaaa0002-0000-0000-0000-000000000002', 'talk', 'easy', 'Kalau kamu memamerkan aku ke teman-temanmu, ceritanya soal apa?', 2),
  ('aaaa0002-0000-0000-0000-000000000002', 'talk', 'medium', 'Waktu kamu lagi capek, apa yang aku lakukan dan langsung bikin lega? 💡 Lanjut: Apa yang malah bikin tambah capek?', 3),
  ('aaaa0002-0000-0000-0000-000000000002', 'talk', 'easy', 'Aku jago apa menurutmu, padahal aku sendiri nggak percaya? 💡 Lanjut: Buktinya apa?', 4),
  -- Action
  ('aaaa0002-0000-0000-0000-000000000002', 'action', 'easy', 'Ucapkan terima kasih untuk satu kejadian minggu ini, dengan gaya pidato menerima piala', 5),
  ('aaaa0002-0000-0000-0000-000000000002', 'action', 'medium', 'Bisikkan 1 kalimat manis ke telinga pasanganmu', 6),
  ('aaaa0002-0000-0000-0000-000000000002', 'action', 'easy', 'Kirim chat gombal paling receh ke pasanganmu sekarang. Kalau dia ketawa, kamu menang', 7),
  ('aaaa0002-0000-0000-0000-000000000002', 'action', 'easy', 'Pegang tangan pasanganmu selama 1 menit', 8);

-- ============================================================
-- DEEP TALK (11 cards: 7 talk, 4 action)
-- ============================================================
INSERT INTO cards (section_id, card_type, difficulty, content_text, sort_order) VALUES
  -- Talk
  ('aaaa0003-0000-0000-0000-000000000003', 'talk', 'hard', 'Kalau aku nggak membalas chat seharian, pikiran pertamamu apa? 💡 Lanjut: Pikiran paling ngawurnya?', 1),
  ('aaaa0003-0000-0000-0000-000000000003', 'talk', 'medium', 'Kapan terakhir kali kita nggak ngapa-ngapain, tapi kamu mikir, "Begini saja sudah enak"?', 2),
  ('aaaa0003-0000-0000-0000-000000000003', 'talk', 'medium', 'Kita paling sering ribut soal hal yang itu-itu lagi. Apa? 💡 Lanjut: Kalau cuma boleh mengubah satu hal kecil, apa?', 3),
  ('aaaa0003-0000-0000-0000-000000000003', 'talk', 'hard', 'Kalimatku yang mana yang sering bikin kamu pengin bilang, "Bukan itu maksudku"?', 4),
  ('aaaa0003-0000-0000-0000-000000000003', 'talk', 'medium', 'Kamu pulang dengan muka kusut. Aku harus diam, memeluk, atau membelikan makanan? 💡 Lanjut: Yang paling salah yang mana?', 5),
  ('aaaa0003-0000-0000-0000-000000000003', 'talk', 'medium', 'Kalau lagi jauh dan kangen pulang, yang kamu bayangkan duluan kasur, masakan, atau aku? 💡 Lanjut: Jawab jujur.', 6),
  ('aaaa0003-0000-0000-0000-000000000003', 'talk', 'medium', 'Kejadian kita yang mana yang bakal masih kita tertawakan waktu rambut sudah putih?', 7),
  -- Action
  ('aaaa0003-0000-0000-0000-000000000003', 'action', 'hard', 'Ceritakan satu hal yang kamu sembunyikan karena takut diketawain. Pasanganmu dilarang ketawa', 8),
  ('aaaa0003-0000-0000-0000-000000000003', 'action', 'medium', 'Dengarkan pasanganmu tanpa menyela selama 2 menit', 9),
  ('aaaa0003-0000-0000-0000-000000000003', 'action', 'medium', 'Pegang tangan pasanganmu sambil saling menatap dan diam 30 detik', 10),
  ('aaaa0003-0000-0000-0000-000000000003', 'action', 'medium', 'Tanyakan "tadi capeknya di mana?", lalu pijat tangan pasanganmu sampai dia selesai cerita', 11);

-- ============================================================
-- INTIMATE (10 cards: 6 talk, 5 action — note: originally listed as such)
-- ============================================================
INSERT INTO cards (section_id, card_type, difficulty, content_text, sort_order) VALUES
  -- Talk
  ('aaaa0004-0000-0000-0000-000000000004', 'talk', 'medium', 'Momen kita yang mana yang nggak ada fotonya, tapi masih kamu ingat jelas?', 1),
  ('aaaa0004-0000-0000-0000-000000000004', 'talk', 'medium', 'Kita paling nyambung waktu makan, di jalan, atau sebelum tidur? 💡 Lanjut: Obrolan terakhir yang bikin lupa waktu soal apa?', 2),
  ('aaaa0004-0000-0000-0000-000000000004', 'talk', 'hard', 'Waktu masih PDKT, usaha apa yang dulu kamu lakukan dan sekarang sudah nggak pernah? 💡 Lanjut: Mau kita hidupkan lagi malam ini?', 3),
  ('aaaa0004-0000-0000-0000-000000000004', 'talk', 'medium', 'Kapan terakhir kali kamu melirik aku dan mikir, "Untung dia"? 💡 Lanjut: Aku lagi ngapain waktu itu?', 4),
  ('aaaa0004-0000-0000-0000-000000000004', 'talk', 'medium', 'Tebak: aku lebih luluh karena kata-kata, pelukan, atau dibantu cuci piring? 💡 Lanjut: Sekarang aku tebak kamu.', 5),
  ('aaaa0004-0000-0000-0000-000000000004', 'talk', 'hard', 'Kalau kita baru ketemu hari ini, siapa yang menyapa duluan? 💡 Lanjut: Kalimat pembukanya apa?', 6),
  -- Action
  ('aaaa0004-0000-0000-0000-000000000004', 'action', 'hard', 'Peluk pasanganmu dari belakang', 7),
  ('aaaa0004-0000-0000-0000-000000000004', 'action', 'medium', 'Berikan 1 pujian yang sangat spesifik', 8),
  ('aaaa0004-0000-0000-0000-000000000004', 'action', 'hard', 'Cium kening pasanganmu', 9),
  ('aaaa0004-0000-0000-0000-000000000004', 'action', 'hard', 'Tatap mata pasanganmu dan bilang "aku sayang kamu"', 10),
  ('aaaa0004-0000-0000-0000-000000000004', 'action', 'medium', 'Buat pasanganmu tersenyum dalam 10 detik', 11);

-- ============================================================
-- FUTURE & DREAMS (10 cards: 5 talk, 4 action)
-- ============================================================
INSERT INTO cards (section_id, card_type, difficulty, content_text, sort_order) VALUES
  -- Talk
  ('aaaa0005-0000-0000-0000-000000000005', 'talk', 'medium', 'Lima tahun lagi, Sabtu jam tujuh pagi. Siapa yang masih tidur, dan siapa yang bikin sarapan?', 1),
  ('aaaa0005-0000-0000-0000-000000000005', 'talk', 'easy', 'Kita dapat dua tiket gratis, tapi berangkatnya besok pagi. Kamu berharap tujuannya ke mana? 💡 Lanjut: Siapa yang panik berkemas?', 2),
  ('aaaa0005-0000-0000-0000-000000000005', 'talk', 'medium', 'Kalau kita punya celengan berdua, tulisan di depannya apa? 💡 Lanjut: Kira-kira sudah terisi berapa persen?', 3),
  ('aaaa0005-0000-0000-0000-000000000005', 'talk', 'easy', 'Apa yang sudah sering kita bilang "kapan-kapan, yuk", tapi nggak pernah jadi? 💡 Lanjut: Tentukan tanggalnya sekarang.', 4),
  ('aaaa0005-0000-0000-0000-000000000005', 'talk', 'medium', 'Kalau kita dapat rapor sebagai pasangan, nilai paling bagusnya di pelajaran apa? 💡 Lanjut: Yang harus remedial?', 5),
  -- Action
  ('aaaa0005-0000-0000-0000-000000000005', 'action', 'easy', 'Rencanakan 1 kencan sederhana bersama sekarang', 6),
  ('aaaa0005-0000-0000-0000-000000000005', 'action', 'easy', 'Sebutkan satu mimpimu. Pasanganmu harus menjawab dengan satu bantuan nyata, bukan cuma "semangat, ya"', 7),
  ('aaaa0005-0000-0000-0000-000000000005', 'action', 'easy', 'Suit. Yang kalah mengabulkan satu permintaan kecil dari yang menang minggu ini', 8),
  ('aaaa0005-0000-0000-0000-000000000005', 'action', 'medium', 'Perankan kita umur 70 tahun yang lagi berebut remote TV', 9);

-- ============================================================
-- SPECIAL CARDS (3 cards)
-- ============================================================
INSERT INTO cards (section_id, card_type, difficulty, content_text, special_kind, sort_order) VALUES
  ('aaaa0001-0000-0000-0000-000000000001', 'special', 'easy', 'Free Pass — Kamu boleh skip 1 pertanyaan', 'free_pass', 100),
  ('aaaa0001-0000-0000-0000-000000000001', 'special', 'easy', 'Switch — Tukar pertanyaan dengan pasanganmu', 'switch', 101),
  ('aaaa0001-0000-0000-0000-000000000001', 'special', 'easy', 'Double — Jawab + lakukan 1 action tambahan', 'double', 102);
