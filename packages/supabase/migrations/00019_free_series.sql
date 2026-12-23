-- ============================================================
-- 00019 · Seri gratis di katalog premium
-- ============================================================
--
-- Volume seri yang `categories.is_free` sudah terbuka penuh lewat RLS
-- kartu (00011), tapi `premium_catalog()` belum mengatakannya, jadi
-- halaman seri tetap menawarkan tombol beli. Sekarang:
--   - volume: `is_free`, dan `owned` ikut benar kalau volumenya gratis
--     (sama seperti path_map di 00016);
--   - seri: `is_free` kalau semua volume aktifnya gratis, dan `owned`
--     ikut benar.
-- `owned` sengaja ikut diisi supaya versi web yang belum mengenal
-- `is_free` pun tidak menawarkan pembelian deck gratis.
--
-- Harga tetap tersimpan (series.price_idr wajib > 0) tapi tidak dipakai.
-- Menggratiskan seri: UPDATE categories SET is_free = true untuk semua
-- volumenya. Mengembalikannya: is_free = false.
--
-- Butuh migration 00001–00018. Aman dijalankan ulang.
-- ============================================================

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
    'is_free', f.is_free,
    'owned', f.is_free OR EXISTS (SELECT 1 FROM series_purchases sp WHERE sp.series_id = s.id AND sp.user_id = auth.uid()),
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
        'is_free', c.is_free,
        'owned', c.is_free OR public.owns_deck(c.id)
      ) ORDER BY c.volume)
      FROM categories c
      WHERE c.series_id = s.id AND c.is_active AND c.created_by IS NULL
    ), '[]'::jsonb)
  ) ORDER BY s.sort_order), '[]'::jsonb)
  FROM series s
  CROSS JOIN LATERAL (
    SELECT COALESCE(bool_and(c.is_free), false) AS is_free
    FROM categories c
    WHERE c.series_id = s.id AND c.is_active AND c.created_by IS NULL
  ) f
  WHERE s.is_active;
$$;
