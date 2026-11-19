import { PublicHomepage } from "@/components/public/homepage/public-homepage";
import { loadPublicCatalog } from "@/lib/opportunities/catalog-server";

export const dynamic = "force-dynamic";

export default async function Home() {
  return <PublicHomepage catalog={(await loadPublicCatalog()).catalog ?? []} />;
}
