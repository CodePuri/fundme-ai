import { HomepageV2 } from "@/components/public/homepage-v2/homepage-v2";
import { loadPublicCatalog } from "@/lib/opportunities/catalog-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "FundMe | Pitch Deck Roast & 15 Verified Submissions for ₹3,000",
  description: "Pitch deck teardown, investor/grant/perk matching, and verified fundraising submission concierge.",
};

export default async function Page() {
  const { catalog } = await loadPublicCatalog();
  return <HomepageV2 initialCatalog={catalog ?? []} />;
}
