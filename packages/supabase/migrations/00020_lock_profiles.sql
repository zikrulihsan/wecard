-- ============================================================
-- 00020 · Kunci tabel profiles
-- ============================================================
--
-- Database live punya dua policy yang tidak berasal dari repo ini: satu
-- membuat semua profil terbaca tanpa login, satu lagi mengizinkan pengguna
-- menghapus lalu membuat ulang profilnya, termasuk kolom ai_unlimited yang
-- hanya boleh diisi server. Policy dari 00001 (baca dan ubah profil sendiri)
-- sudah cukup untuk aplikasi; profil baru dibuat oleh handle_new_user().
--
-- Aman dijalankan ulang.
-- ============================================================

DROP POLICY IF EXISTS "profiles are readable by anyone" ON public.profiles;
DROP POLICY IF EXISTS "users manage their own profile" ON public.profiles;
REVOKE INSERT, DELETE, TRUNCATE ON public.profiles FROM anon, authenticated;
