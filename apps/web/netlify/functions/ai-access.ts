import type { Config } from "@netlify/functions";
import { authenticatedClient } from "../auth";
import { getAiAccess } from "../../src/lib/ai/access";
import { reportError } from "../../src/lib/observability";

export const config: Config = { path: "/api/ai-access" };

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== "GET") {
    return Response.json({ error: "Metode tidak diizinkan" }, { status: 405 });
  }
  try {
    const auth = await authenticatedClient(request, { strict: true });
    if (!auth) return Response.json({ error: "Belum login" }, { status: 401 });
    const access = await getAiAccess(auth.supabase, auth.user.id);
    return Response.json(
      access,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    reportError("ai-access.gagal", { message: error instanceof Error ? error.message : String(error) });
    return Response.json({ error: "Gagal membaca saldo kredit" }, { status: 500 });
  }
}
