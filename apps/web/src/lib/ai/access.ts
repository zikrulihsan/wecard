import type { SupabaseClient } from "@supabase/supabase-js";
import { AI_GENERATION_LIMIT } from "./quota";
import { activePaymentProvider } from "../payment-provider";

export interface AiAccess {
  /** `profiles.ai_enabled` — sakelar pemutus untuk akun yang menyalahgunakan. */
  enabled: boolean;
  unlimited: boolean;
  /** Saldo kredit. 1 kredit = 1 deck jadi. */
  balance: number;
  /** Bisa membuat draf baru: akses aktif dan (tanpa batas atau saldo ≥ 1). */
  canGenerate: boolean;
  /** Draf yang belum disimpan — hanya boleh ada satu. */
  openDraftId: string | null;
  /** Paket kredit bisa dibeli (kunci pembayaran sudah diset di server). */
  paymentsEnabled: boolean;
}

/** Kode PostgREST/Postgres untuk fungsi atau kolom yang belum ada. */
const MISSING = new Set(["PGRST202", "42883", "42703"]);

/**
 * The Supabase client carries the verified user's JWT so RLS applies.
 *
 * Melempar kalau datanya tidak terbaca: "belum tahu" tidak boleh tampil ke
 * pengguna sebagai "akses AI-mu dimatikan" atau "kreditmu habis".
 */
export async function getAiAccess(supabase: SupabaseClient, userId: string): Promise<AiAccess> {
  const paymentsEnabled = activePaymentProvider() !== null;
  const [profile, balance, draft] = await Promise.all([
    supabase.from("profiles").select("ai_enabled, ai_unlimited").eq("id", userId).maybeSingle(),
    supabase.rpc("credit_balance"),
    supabase.from("categories").select("id").eq("created_by", userId).eq("status", "draft")
      .order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  if (profile.error) {
    throw new Error(`profiles tidak terbaca: ${profile.error.message}`, { cause: profile.error });
  }
  if (!profile.data) console.warn("[ai-access] profil tidak terlihat", { userId });

  if (draft.error && !MISSING.has(draft.error.code ?? "")) {
    throw new Error(`draf terbuka tidak terbaca: ${draft.error.message}`, { cause: draft.error });
  }

  const enabled = profile.data ? profile.data.ai_enabled === true : true;
  const unlimited = profile.data?.ai_unlimited === true;

  let credits: number;
  if (balance.error && MISSING.has(balance.error.code ?? "")) {
    // Web sudah dideploy tapi migration 00010 belum jalan: pakai hitungan
    // jatah lama supaya pengguna tidak tiba-tiba kehilangan aksesnya.
    credits = await legacyRemaining(supabase, userId);
  } else if (balance.error) {
    throw new Error(`saldo kredit tidak terbaca: ${balance.error.message}`, { cause: balance.error });
  } else {
    credits = Number(balance.data ?? 0);
  }

  return {
    enabled,
    unlimited,
    balance: credits,
    canGenerate: enabled && (unlimited || credits > 0),
    openDraftId: draft.error ? null : draft.data?.id ?? null,
    paymentsEnabled,
  };
}

async function legacyRemaining(supabase: SupabaseClient, userId: string): Promise<number> {
  const { count, error } = await supabase.from("ai_generations").select("id", { count: "exact", head: true })
    .eq("user_id", userId).eq("status", "success");
  if (error) throw new Error(`jatah lama tidak terbaca: ${error.message}`, { cause: error });
  return Math.max(AI_GENERATION_LIMIT - (count ?? 0), 0);
}
