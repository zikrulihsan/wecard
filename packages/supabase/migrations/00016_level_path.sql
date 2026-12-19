-- ============================================================
-- JALUR LEVEL (GAMIFIKASI) UNTUK SERI KUIS
--
-- Seri yang `has_path` dimainkan seperti game:
--   materi (volume) → topik (section) → level 1..n → ujian bab,
--   lalu satu tryout akhir untuk seluruh seri.
--
--   cards.path_level   level jalur sebuah kartu di dalam topiknya.
--                      NULL = kartu tidak ikut jalur.
--   path_progress      hasil terbaik tiap pemain per level, ujian bab,
--                      dan tryout. Hanya bisa ditulis lewat
--                      record_path_result().
--
-- Aturan (sama dengan apps/web/src/lib/path/rules.ts):
--   - Lulus = benar minimal 70% (10 soal → 7).
--   - Bintang: 1 = lulus, 2 = benar ≥ 85%, 3 = benar semua.
--   - Level berikutnya terbuka setelah level sebelumnya lulus.
--   - Ujian bab (soal campuran satu topik, maks. 15) terbuka setelah
--     semua level topik itu lulus. Lulus ujian = lencana topik.
--   - Tryout akhir (campuran semua materi, maks. 110 soal) terbuka
--     setelah semua ujian bab lulus.
--   - Akses: Level 1 tiap topik gratis (kartunya `is_free_preview`,
--     diatur sync_path_preview). Level berikutnya, ujian bab, dan
--     tryout butuh volume/seri yang sudah dibeli — RLS kartu yang
--     menjaganya, record_path_result ikut memeriksa.
--
-- Butuh migration 00001–00015. Aman dijalankan ulang.
-- ============================================================

ALTER TABLE series
  ADD COLUMN IF NOT EXISTS has_path BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE cards
  ADD COLUMN IF NOT EXISTS path_level SMALLINT;
ALTER TABLE cards DROP CONSTRAINT IF EXISTS cards_path_level_range;
ALTER TABLE cards
  ADD CONSTRAINT cards_path_level_range CHECK (path_level IS NULL OR path_level BETWEEN 1 AND 10);

CREATE INDEX IF NOT EXISTS idx_cards_section_path ON cards(section_id, path_level);

-- ------------------------------------------------------------
-- Progres pemain
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS path_progress (
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  series_id    UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  -- 'level' | 'exam' | 'tryout'
  kind         TEXT NOT NULL CHECK (kind IN ('level', 'exam', 'tryout')),
  -- NULL untuk tryout.
  section_id   UUID REFERENCES sections(id) ON DELETE CASCADE,
  -- Nomor level untuk 'level'; 0 untuk 'exam' dan 'tryout'.
  stage        SMALLINT NOT NULL DEFAULT 0,
  best_correct INTEGER NOT NULL DEFAULT 0,
  best_total   INTEGER NOT NULL DEFAULT 0,
  stars        SMALLINT NOT NULL DEFAULT 0 CHECK (stars BETWEEN 0 AND 3),
  passed       BOOLEAN NOT NULL DEFAULT false,
  attempts     INTEGER NOT NULL DEFAULT 0,
  first_passed_at TIMESTAMPTZ,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT path_progress_shape CHECK (
    (kind = 'level' AND section_id IS NOT NULL AND stage >= 1)
    OR (kind = 'exam' AND section_id IS NOT NULL AND stage = 0)
    OR (kind = 'tryout' AND section_id IS NULL AND stage = 0)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS path_progress_node
  ON path_progress (user_id, series_id, kind, COALESCE(section_id, '00000000-0000-0000-0000-000000000000'::uuid), stage);

ALTER TABLE path_progress ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Read own path progress" ON path_progress;
CREATE POLICY "Read own path progress" ON path_progress
  FOR SELECT USING (user_id = auth.uid());

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE INSERT, UPDATE, DELETE ON public.path_progress FROM authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON public.path_progress FROM anon;
  END IF;
END $$;

-- ------------------------------------------------------------
-- Aturan nilai
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.path_stars(p_correct INTEGER, p_total INTEGER)
RETURNS SMALLINT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT (CASE
    WHEN p_total <= 0 THEN 0
    WHEN p_correct >= p_total THEN 3
    WHEN p_correct * 100 >= 85 * p_total THEN 2
    WHEN p_correct * 100 >= 70 * p_total THEN 1
    ELSE 0
  END)::SMALLINT;
$$;

-- ------------------------------------------------------------
-- Pembagian level & preview gratis. Hanya untuk service_role / SQL editor.
--
-- Kartu yang path_level-nya masih NULL dibagi rata ke `p_levels` level
-- per topik, urut dari yang termudah (cards.level, lalu sort_order).
-- Kartu yang sudah punya path_level tidak diubah, jadi kartu baru bisa
-- diberi level sendiri saat di-seed. Lalu Level 1 dijadikan preview
-- gratis dan sisanya dikunci. Jalankan ulang setiap kali menambah soal.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_path_preview(p_series UUID, p_levels INTEGER DEFAULT 3)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_assigned INTEGER;
  v_free INTEGER;
BEGIN
  IF p_levels < 1 OR p_levels > 10 THEN
    RAISE EXCEPTION 'p_levels harus 1–10';
  END IF;

  WITH path_cards AS (
    SELECT k.id, k.section_id, k.path_level,
      ROW_NUMBER() OVER (PARTITION BY k.section_id ORDER BY COALESCE(k.level, 3), k.sort_order, k.id) AS rn,
      COUNT(*) OVER (PARTITION BY k.section_id) AS n
    FROM cards k
    JOIN sections s ON s.id = k.section_id
    JOIN categories c ON c.id = s.category_id
    WHERE c.series_id = p_series AND c.created_by IS NULL
      AND k.card_type::text IN ('multiple_choice', 'true_false')
      AND NOT k.is_hidden
      -- Hanya kartu yang belum punya level yang dibagi.
      AND k.path_level IS NULL
  ), ranked AS (
    SELECT id, LEAST(p_levels, CEIL(rn::numeric / CEIL(n::numeric / p_levels)))::SMALLINT AS lvl
    FROM path_cards
  )
  UPDATE cards SET path_level = ranked.lvl
  FROM ranked WHERE cards.id = ranked.id;
  GET DIAGNOSTICS v_assigned = ROW_COUNT;

  UPDATE cards k SET is_free_preview = (k.path_level = 1)
  FROM sections s, categories c
  WHERE s.id = k.section_id AND c.id = s.category_id
    AND c.series_id = p_series AND c.created_by IS NULL
    AND k.path_level IS NOT NULL
    AND k.is_free_preview IS DISTINCT FROM (k.path_level = 1);

  SELECT COUNT(*) INTO v_free FROM cards k
  JOIN sections s ON s.id = k.section_id JOIN categories c ON c.id = s.category_id
  WHERE c.series_id = p_series AND c.created_by IS NULL AND k.path_level = 1;

  UPDATE series SET has_path = true WHERE id = p_series;

  RETURN jsonb_build_object('assigned', v_assigned, 'free_cards', v_free);
END;
$$;

-- ------------------------------------------------------------
-- Peta jalur: materi, topik, jumlah soal per level (termasuk yang
-- terkunci), apakah gratis, dan progres pemanggil.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.path_map(p_slug TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH sr AS (
    SELECT * FROM series WHERE slug = p_slug AND is_active AND has_path
  ), pc AS (
    SELECT k.section_id, k.path_level, k.is_free_preview
    FROM cards k
    JOIN sections s ON s.id = k.section_id
    JOIN categories c ON c.id = s.category_id
    JOIN sr ON sr.id = c.series_id
    WHERE k.path_level IS NOT NULL AND c.is_active AND c.created_by IS NULL
      AND NOT k.is_hidden
  ), prog AS (
    SELECT p.* FROM path_progress p JOIN sr ON sr.id = p.series_id
    WHERE p.user_id = auth.uid()
  )
  SELECT jsonb_build_object(
    'id', sr.id,
    'slug', sr.slug,
    'name', sr.name,
    'theme', sr.theme,
    'language', sr.language,
    'price_idr', sr.price_idr,
    'owned', EXISTS (SELECT 1 FROM series_purchases sp WHERE sp.series_id = sr.id AND sp.user_id = auth.uid()),
    'volumes', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'volume', c.volume,
        'theme', c.theme,
        'price_idr', c.price_idr,
        'owned', c.is_free OR public.owns_deck(c.id),
        'topics', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id', s.id,
            'name', s.name,
            'icon', s.icon,
            'levels', (
              SELECT jsonb_agg(jsonb_build_object(
                'stage', lv.path_level,
                'card_total', lv.total,
                'free', lv.free,
                'stars', COALESCE(p.stars, 0),
                'passed', COALESCE(p.passed, false),
                'best_correct', p.best_correct,
                'best_total', p.best_total
              ) ORDER BY lv.path_level)
              FROM (
                SELECT path_level, COUNT(*) AS total, bool_and(is_free_preview) AS free
                FROM pc WHERE pc.section_id = s.id GROUP BY path_level
              ) lv
              LEFT JOIN prog p ON p.kind = 'level' AND p.section_id = s.id AND p.stage = lv.path_level
            ),
            'exam', (
              SELECT jsonb_build_object(
                'card_total', (SELECT COUNT(*) FROM pc WHERE pc.section_id = s.id),
                'stars', COALESCE(p.stars, 0),
                'passed', COALESCE(p.passed, false),
                'best_correct', p.best_correct,
                'best_total', p.best_total
              )
              FROM (SELECT 1) one
              LEFT JOIN prog p ON p.kind = 'exam' AND p.section_id = s.id
            )
          ) ORDER BY s.sort_order)
          FROM sections s
          WHERE s.category_id = c.id AND EXISTS (SELECT 1 FROM pc WHERE pc.section_id = s.id)
        ), '[]'::jsonb)
      ) ORDER BY c.volume)
      FROM categories c
      WHERE c.series_id = sr.id AND c.is_active AND c.created_by IS NULL
    ), '[]'::jsonb),
    'tryout', (
      SELECT jsonb_build_object(
        'card_total', (SELECT COUNT(*) FROM pc),
        'stars', COALESCE(p.stars, 0),
        'passed', COALESCE(p.passed, false),
        'best_correct', p.best_correct,
        'best_total', p.best_total
      )
      FROM (SELECT 1) one
      LEFT JOIN prog p ON p.kind = 'tryout'
    )
  )
  FROM sr;
$$;

-- ------------------------------------------------------------
-- Simpan hasil satu level / ujian bab / tryout. Skor dihitung di
-- perangkat pemain (soal pilihan ganda dinilai di sana), jadi fungsi
-- ini memeriksa bentuknya: jumlah soal harus pas, urutan buka level
-- harus dipatuhi, dan level berbayar hanya untuk pemiliknya.
-- Hasil terbaik yang disimpan; percobaan selalu dihitung.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_path_result(
  p_series  UUID,
  p_kind    TEXT,
  p_section UUID,
  p_stage   INTEGER,
  p_correct INTEGER,
  p_total   INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user     UUID := auth.uid();
  v_category UUID;
  v_expected INTEGER;
  v_free     BOOLEAN;
  v_stage    SMALLINT := 0;
  v_section  UUID := NULL;
  v_stars    SMALLINT;
  v_passed   BOOLEAN;
  v_row      path_progress%ROWTYPE;
  v_was_passed BOOLEAN := false;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'not_signed_in');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM series WHERE id = p_series AND is_active AND has_path) THEN
    RETURN jsonb_build_object('ok', false, 'code', 'not_found');
  END IF;
  IF p_total IS NULL OR p_correct IS NULL OR p_total < 1 OR p_correct < 0 OR p_correct > p_total THEN
    RETURN jsonb_build_object('ok', false, 'code', 'invalid_score');
  END IF;

  IF p_kind IN ('level', 'exam') THEN
    SELECT c.id INTO v_category
    FROM sections s JOIN categories c ON c.id = s.category_id
    WHERE s.id = p_section AND c.series_id = p_series AND c.is_active AND c.created_by IS NULL;
    IF v_category IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'code', 'not_found');
    END IF;
    v_section := p_section;
  END IF;

  IF p_kind = 'level' THEN
    IF p_stage IS NULL OR p_stage < 1 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'not_found');
    END IF;
    v_stage := p_stage;
    SELECT COUNT(*), COALESCE(bool_and(is_free_preview), false) INTO v_expected, v_free
    FROM cards WHERE section_id = p_section AND path_level = p_stage AND NOT is_hidden;
    IF v_expected = 0 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'not_found');
    END IF;
    IF p_total <> v_expected THEN
      RETURN jsonb_build_object('ok', false, 'code', 'invalid_score');
    END IF;
    IF NOT v_free AND NOT public.owns_deck(v_category)
       AND NOT EXISTS (SELECT 1 FROM categories WHERE id = v_category AND is_free) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'not_owned');
    END IF;
    -- Level sebelumnya (yang punya soal) harus sudah lulus.
    IF EXISTS (
      SELECT 1 FROM (
        SELECT DISTINCT path_level FROM cards
        WHERE section_id = p_section AND path_level < p_stage AND NOT is_hidden
      ) prev
      WHERE NOT EXISTS (
        SELECT 1 FROM path_progress p
        WHERE p.user_id = v_user AND p.series_id = p_series AND p.kind = 'level'
          AND p.section_id = p_section AND p.stage = prev.path_level AND p.passed
      )
    ) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'locked');
    END IF;

  ELSIF p_kind = 'exam' THEN
    SELECT COUNT(*) INTO v_expected
    FROM cards WHERE section_id = p_section AND path_level IS NOT NULL AND NOT is_hidden;
    IF v_expected = 0 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'not_found');
    END IF;
    IF p_total <> LEAST(v_expected, 15) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'invalid_score');
    END IF;
    IF NOT public.owns_deck(v_category)
       AND NOT EXISTS (SELECT 1 FROM categories WHERE id = v_category AND is_free) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'not_owned');
    END IF;
    IF EXISTS (
      SELECT 1 FROM (
        SELECT DISTINCT path_level FROM cards
        WHERE section_id = p_section AND path_level IS NOT NULL AND NOT is_hidden
      ) lv
      WHERE NOT EXISTS (
        SELECT 1 FROM path_progress p
        WHERE p.user_id = v_user AND p.series_id = p_series AND p.kind = 'level'
          AND p.section_id = p_section AND p.stage = lv.path_level AND p.passed
      )
    ) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'locked');
    END IF;

  ELSIF p_kind = 'tryout' THEN
    SELECT COUNT(*) INTO v_expected
    FROM cards k JOIN sections s ON s.id = k.section_id JOIN categories c ON c.id = s.category_id
    WHERE c.series_id = p_series AND c.is_active AND c.created_by IS NULL
      AND k.path_level IS NOT NULL AND NOT k.is_hidden;
    IF v_expected = 0 OR p_total <> LEAST(v_expected, 110) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'invalid_score');
    END IF;
    IF EXISTS (
      SELECT 1 FROM categories c
      WHERE c.series_id = p_series AND c.is_active AND c.created_by IS NULL
        AND NOT c.is_free AND NOT public.owns_deck(c.id)
    ) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'not_owned');
    END IF;
    -- Semua ujian bab harus sudah lulus.
    IF EXISTS (
      SELECT 1 FROM sections s JOIN categories c ON c.id = s.category_id
      WHERE c.series_id = p_series AND c.is_active AND c.created_by IS NULL
        AND EXISTS (SELECT 1 FROM cards k WHERE k.section_id = s.id AND k.path_level IS NOT NULL AND NOT k.is_hidden)
        AND NOT EXISTS (
          SELECT 1 FROM path_progress p
          WHERE p.user_id = v_user AND p.series_id = p_series AND p.kind = 'exam'
            AND p.section_id = s.id AND p.passed
        )
    ) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'locked');
    END IF;

  ELSE
    RETURN jsonb_build_object('ok', false, 'code', 'not_found');
  END IF;

  v_stars := public.path_stars(p_correct, p_total);
  v_passed := v_stars >= 1;

  SELECT * INTO v_row FROM path_progress
  WHERE user_id = v_user AND series_id = p_series AND kind = p_kind
    AND COALESCE(section_id, '00000000-0000-0000-0000-000000000000'::uuid) = COALESCE(v_section, '00000000-0000-0000-0000-000000000000'::uuid)
    AND stage = v_stage
  FOR UPDATE;

  IF FOUND THEN v_was_passed := v_row.passed; END IF;

  IF NOT FOUND THEN
    INSERT INTO path_progress (user_id, series_id, kind, section_id, stage, best_correct, best_total,
      stars, passed, attempts, first_passed_at)
    VALUES (v_user, p_series, p_kind, v_section, v_stage, p_correct, p_total,
      v_stars, v_passed, 1, CASE WHEN v_passed THEN now() END)
    RETURNING * INTO v_row;
  ELSE
    UPDATE path_progress SET
      -- Skor terbaik dibandingkan sebagai persentase, karena jumlah soal
      -- bisa bertambah saat soal baru ditambahkan.
      best_correct = CASE WHEN p_correct::numeric / p_total > best_correct::numeric / GREATEST(best_total, 1)
        THEN p_correct ELSE best_correct END,
      best_total = CASE WHEN p_correct::numeric / p_total > best_correct::numeric / GREATEST(best_total, 1)
        THEN p_total ELSE best_total END,
      stars = GREATEST(stars, v_stars),
      passed = passed OR v_passed,
      first_passed_at = COALESCE(first_passed_at, CASE WHEN v_passed THEN now() END),
      attempts = attempts + 1,
      updated_at = now()
    WHERE user_id = v_row.user_id AND series_id = v_row.series_id AND kind = v_row.kind
      AND COALESCE(section_id, '00000000-0000-0000-0000-000000000000'::uuid) = COALESCE(v_section, '00000000-0000-0000-0000-000000000000'::uuid)
      AND stage = v_row.stage
    RETURNING * INTO v_row;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'stars', v_stars,
    'passed', v_passed,
    'best_stars', v_row.stars,
    'first_pass', v_passed AND NOT v_was_passed
  );
END;
$$;

-- ------------------------------------------------------------
-- Katalog (00011) + penanda has_path, supaya halaman seri bisa
-- menampilkan tombol jalur level.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.premium_catalog()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', s.id,
    'slug', s.slug,
    'name', s.name,
    'description', s.description,
    'theme', s.theme,
    'language', s.language,
    'price_idr', s.price_idr,
    'has_path', s.has_path,
    'owned', EXISTS (SELECT 1 FROM series_purchases sp WHERE sp.series_id = s.id AND sp.user_id = auth.uid()),
    'volumes', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'description', c.description,
        'volume', c.volume,
        'theme', c.theme,
        'price_idr', c.price_idr,
        'card_total', (SELECT COUNT(*) FROM cards k JOIN sections x ON x.id = k.section_id WHERE x.category_id = c.id),
        'preview_count', (SELECT COUNT(*) FROM cards k JOIN sections x ON x.id = k.section_id WHERE x.category_id = c.id AND k.is_free_preview),
        'owned', public.owns_deck(c.id)
      ) ORDER BY c.volume)
      FROM categories c
      WHERE c.series_id = s.id AND c.is_active AND c.created_by IS NULL
    ), '[]'::jsonb)
  ) ORDER BY s.sort_order), '[]'::jsonb)
  FROM series s
  WHERE s.is_active;
$$;

-- ------------------------------------------------------------
-- Hak eksekusi
-- ------------------------------------------------------------
REVOKE ALL ON FUNCTION public.sync_path_preview(UUID, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.path_map(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_path_result(UUID, TEXT, UUID, INTEGER, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.premium_catalog() FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE EXECUTE ON FUNCTION public.sync_path_preview(UUID, INTEGER) FROM anon;
    REVOKE EXECUTE ON FUNCTION public.record_path_result(UUID, TEXT, UUID, INTEGER, INTEGER, INTEGER) FROM anon;
    GRANT EXECUTE ON FUNCTION public.path_map(TEXT) TO anon;
    GRANT EXECUTE ON FUNCTION public.premium_catalog() TO anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE EXECUTE ON FUNCTION public.sync_path_preview(UUID, INTEGER) FROM authenticated;
    GRANT EXECUTE ON FUNCTION public.path_map(TEXT) TO authenticated;
    GRANT EXECUTE ON FUNCTION public.record_path_result(UUID, TEXT, UUID, INTEGER, INTEGER, INTEGER) TO authenticated;
    GRANT EXECUTE ON FUNCTION public.premium_catalog() TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION public.sync_path_preview(UUID, INTEGER) TO service_role;
  END IF;
END $$;
