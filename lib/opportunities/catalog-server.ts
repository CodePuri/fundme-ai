import type { Database } from "../db/database.ts";
import { getDatabase } from "../db/database.ts";
import type { OfficialOpportunity } from "./inventory";

export async function readPublishedCatalog(db: Database = getDatabase()): Promise<OfficialOpportunity[]> {
  const { data, error } = await db.read_fundme_opportunity_catalog();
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
