import { applicationJson, applicationRequest } from "@/lib/applications/server";
import { readPublishedCatalog } from "@/lib/opportunities/catalog-server";
import { readStartupProfile } from "@/lib/opportunities/server";

export function GET() {
  return applicationRequest(async (owner, db) => {
    const [{ profile, hasStartup }, catalog] = await Promise.all([
      readStartupProfile(db, owner),
      readPublishedCatalog(db),
    ]);
    return applicationJson({ profile, hasStartup, catalog });
  });
}
