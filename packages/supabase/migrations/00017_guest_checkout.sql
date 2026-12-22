-- ============================================================
-- 00017 · Beli tanpa akun (tamu)
-- ============================================================
--
-- Tamu bisa membeli volume atau seri premium cukup dengan email. Pesanannya
-- dicatat tanpa `user_id`, dengan `buyer_email`. Saat lunas, `fulfill_order`
-- hanya menandai pesanan lunas; aksesnya diberikan begitu pemilik email itu
-- masuk (link masuk di email, Google, atau daftar) lewat
-- `claim_guest_orders()`. Email harus sudah terverifikasi, jadi orang lain
-- yang mengetik email pembeli tidak bisa mengambil pesanannya.
--
-- Kredit AI dan hadiah tetap wajib login (lihat constraint di bawah).
-- ============================================================

ALTER TABLE credit_orders ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE credit_orders ADD COLUMN IF NOT EXISTS buyer_email TEXT;

ALTER TABLE credit_orders DROP CONSTRAINT IF EXISTS credit_orders_buyer;
ALTER TABLE credit_orders ADD CONSTRAINT credit_orders_buyer CHECK (
  user_id IS NOT NULL
  OR (
    buyer_email IS NOT NULL
    AND product_type IN ('volume', 'series')
    AND is_gift = false
  )
);

CREATE INDEX IF NOT EXISTS idx_credit_orders_guest_email
  ON credit_orders (lower(buyer_email))
  WHERE user_id IS NULL;

-- Lunasi pesanan, sekali saja. Sama seperti 00011, ditambah pesanan tamu:
-- cukup ditandai lunas, aksesnya menunggu `claim_guest_orders`.
CREATE OR REPLACE FUNCTION public.fulfill_order(
  p_order        UUID,
  p_provider_ref TEXT,
  p_payment_type TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order credit_orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM credit_orders WHERE id = p_order FOR UPDATE;
  IF NOT FOUND OR v_order.status = 'paid' THEN RETURN false; END IF;

  UPDATE credit_orders
  SET status = 'paid', provider_ref = p_provider_ref, payment_type = p_payment_type,
      paid_at = now(), updated_at = now()
  WHERE id = p_order;

  IF v_order.user_id IS NULL THEN
    RETURN true;
  ELSIF v_order.product_type = 'credits' THEN
    INSERT INTO credit_ledger (user_id, delta, reason, order_id)
    VALUES (v_order.user_id, v_order.credits, 'purchase', p_order);
  ELSIF v_order.is_gift THEN
    INSERT INTO gift_codes (product_type, category_id, series_id, buyer_id, order_id)
    VALUES (v_order.product_type, v_order.category_id, v_order.series_id, v_order.user_id, p_order);
  ELSE
    PERFORM public.grant_product(v_order.user_id, v_order.product_type,
      v_order.category_id, v_order.series_id, p_order, v_order.amount_idr);
  END IF;
  RETURN true;
END;
$$;

-- Pesanan tamu yang sudah lunas dengan email akun yang sedang masuk
-- dipindahkan ke akun ini, lalu aksesnya diberikan. Mengembalikan jumlah
-- pesanan yang diambil. Aman dipanggil berulang.
CREATE OR REPLACE FUNCTION public.claim_guest_orders()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user  UUID := auth.uid();
  v_email TEXT;
  v_order credit_orders%ROWTYPE;
  v_count INTEGER := 0;
BEGIN
  IF v_user IS NULL THEN RETURN 0; END IF;

  SELECT lower(email) INTO v_email
  FROM auth.users
  WHERE id = v_user AND email_confirmed_at IS NOT NULL;
  IF v_email IS NULL THEN RETURN 0; END IF;

  FOR v_order IN
    SELECT * FROM credit_orders
    WHERE user_id IS NULL AND status = 'paid' AND lower(buyer_email) = v_email
    FOR UPDATE
  LOOP
    UPDATE credit_orders SET user_id = v_user, updated_at = now() WHERE id = v_order.id;
    PERFORM public.grant_product(v_user, v_order.product_type,
      v_order.category_id, v_order.series_id, v_order.id, v_order.amount_idr);
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- Status satu pesanan untuk halaman kembali dari Midtrans. Tamu tidak bisa
-- membaca `credit_orders` (RLS), jadi cukup id pesanan (UUID acak dari
-- halaman bayarnya sendiri). Email dan data pembayaran tidak ikut.
CREATE OR REPLACE FUNCTION public.order_status(p_order UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'status', status,
    'product_type', product_type,
    'credits', credits,
    'is_gift', is_gift,
    'guest', user_id IS NULL
  )
  FROM credit_orders
  WHERE id = p_order;
$$;

REVOKE ALL ON FUNCTION public.claim_guest_orders() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.order_status(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fulfill_order(UUID, TEXT, TEXT) FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE EXECUTE ON FUNCTION public.fulfill_order(UUID, TEXT, TEXT) FROM anon;
    GRANT EXECUTE ON FUNCTION public.order_status(UUID) TO anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE EXECUTE ON FUNCTION public.fulfill_order(UUID, TEXT, TEXT) FROM authenticated;
    GRANT EXECUTE ON FUNCTION public.claim_guest_orders() TO authenticated;
    GRANT EXECUTE ON FUNCTION public.order_status(UUID) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION public.fulfill_order(UUID, TEXT, TEXT) TO service_role;
  END IF;
END $$;
