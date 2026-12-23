-- ============================================================
-- 00018 · Catat penyedia pembayaran yang sebenarnya
-- ============================================================
--
-- `grant_product` (00011) selalu menulis 'midtrans' di
-- `purchases.payment_method`. Sejak ada DOKU, nilainya diambil dari
-- pesanannya. Aksesnya sendiri tidak berubah: tanpa migration ini
-- pembelian lewat DOKU tetap jalan, hanya labelnya yang keliru.
--
-- Butuh migration 00001–00017. Aman dijalankan ulang.
-- ============================================================

CREATE OR REPLACE FUNCTION public.grant_product(
  p_user UUID, p_type TEXT, p_category UUID, p_series UUID, p_order UUID, p_amount INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_type = 'volume' THEN
    INSERT INTO purchases (user_id, category_id, payment_method, payment_ref, amount_idr, status)
    VALUES (p_user, p_category,
      COALESCE((SELECT provider FROM credit_orders WHERE id = p_order), 'midtrans'),
      p_order::text, COALESCE(p_amount, 0), 'completed')
    ON CONFLICT (user_id, category_id) DO UPDATE SET status = 'completed';
  ELSIF p_type = 'series' THEN
    INSERT INTO series_purchases (user_id, series_id, order_id)
    VALUES (p_user, p_series, p_order)
    ON CONFLICT (user_id, series_id) DO NOTHING;
  END IF;
END;
$$;
