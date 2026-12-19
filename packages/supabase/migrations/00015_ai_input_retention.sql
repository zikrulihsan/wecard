-- ============================================================
-- RETENSI ISIAN FORMULIR AI
--
-- ai_generations.input menyimpan seluruh isian formulir generate. Isian
-- bebasnya (konteks tambahan, topik yang dihindari, nama deck) bisa berisi
-- data pribadi, dan hanya dibutuhkan untuk revisi deck. Kebijakan Privasi
-- (/privasi) menjanjikan:
--
--   * isian bebas dikosongkan 30 hari setelah dibuat,
--   * isian untuk deck yang sudah dihapus (category_id NULL) atau generate
--     yang gagal dikosongkan pada pembersihan berikutnya,
--   * pilihan umum (audience, tone, depth, jumlah kartu, topic), provider,
--     model, dan jumlah token tetap disimpan untuk menghitung biaya.
--
-- `topic` sengaja dipertahankan: isinya topik pengetahuan deck kuis
-- (mis. "AI Engineering"), bukan data pribadi, dan tanpanya generate ulang
-- deck kuis kehilangan arah. Revisi setelah 30 hari tetap jalan karena
-- context/avoid/deckName opsional di generateDeckInputSchema.
--
-- Angka 30 harus sama dengan AI_INPUT_RETENTION_DAYS di
-- apps/web/src/lib/business.ts (dipakai teks halaman Privasi).
--
-- Penjadwalan memakai pg_cron. Kalau ekstensinya tidak tersedia, fungsi
-- tetap dibuat dan bisa dijalankan manual:
--   select public.purge_ai_inputs();
-- ============================================================

CREATE OR REPLACE FUNCTION public.purge_ai_inputs(p_retention_days INTEGER DEFAULT 30)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE ai_generations
  SET input = input - 'context' - 'avoid' - 'deckName'
  WHERE input ?| ARRAY['context', 'avoid', 'deckName']
    AND (
      created_at < now() - make_interval(days => p_retention_days)
      OR category_id IS NULL
    );
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- Hanya untuk penjadwal dan admin, bukan untuk pengguna aplikasi.
REVOKE ALL ON FUNCTION public.purge_ai_inputs(INTEGER) FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON FUNCTION public.purge_ai_inputs(INTEGER) FROM authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON FUNCTION public.purge_ai_inputs(INTEGER) FROM anon;
  END IF;
END $$;

-- Bersihkan sekali sekarang: isian lama dan isian deck yang sudah dihapus.
SELECT public.purge_ai_inputs();

-- Jadwal harian pukul 03.17 UTC (11.17 WITA). cron.schedule dengan nama
-- yang sama memperbarui jadwal lama, jadi file ini aman dijalankan ulang.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
    EXECUTE $cron$
      SELECT cron.schedule('purge-ai-inputs', '17 3 * * *', 'SELECT public.purge_ai_inputs()')
    $cron$;
  ELSE
    RAISE NOTICE 'pg_cron tidak tersedia: jalankan public.purge_ai_inputs() secara berkala dari tempat lain.';
  END IF;
END $$;
