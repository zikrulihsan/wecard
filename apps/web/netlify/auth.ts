import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

/**
 * `strict`: lempar kalau layanan login sedang tidak bisa dihubungi, supaya
 * pengguna yang sudah masuk tidak diberi tahu "belum login".
 */
export async function authenticatedClient(
  request: Request,
  { strict = false }: { strict?: boolean } = {},
): Promise<{ supabase: SupabaseClient; user: User } | null> {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL dan SUPABASE_ANON_KEY belum diset");

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (strict && error && (!error.status || error.status >= 500)) {
    throw new Error(`layanan login tidak terjangkau: ${error.message}`, { cause: error });
  }
  if (error || !user) return null;
  return { supabase, user };
}
