import { HomepageV2 } from "@/components/public/homepage-v2/homepage-v2";
import { loadPublicCatalog } from "@/lib/opportunities/catalog-server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { catalog } = await loadPublicCatalog();
  return <HomepageV2 initialCatalog={catalog ?? []} />;
}
