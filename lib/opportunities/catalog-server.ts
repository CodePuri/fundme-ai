import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/assessment/database";
import type { OfficialOpportunity } from "./inventory";

export async function readPublishedCatalog(db: SupabaseClient = getSupabaseAdmin()): Promise<OfficialOpportunity[]> {
  const { data, error } = await db.rpc("read_fundme_opportunity_catalog").abortSignal(AbortSignal.timeout(4000));
  if (error || !Array.isArray(data)) throw new Error("Published opportunity catalog unavailable.");
  return data;
}

export async function loadPublicCatalog() {
  try {
    const catalog = await readPublishedCatalog();
    return { catalog, asOf: Date.now() };
  } catch {
    console.error("Published opportunity catalog unavailable.");
    return { catalog: null, asOf: Date.now() };
  }
}
