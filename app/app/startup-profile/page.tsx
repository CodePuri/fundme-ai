import { StartupProfileContent } from "@/components/app/startup-profile-content";
import { findOfficialOpportunity, opportunityIdentity } from "@/lib/opportunities/inventory";

export default async function StartupProfilePage({ searchParams }: { searchParams: Promise<{ opportunity?: string }> }) {
  const { opportunity } = await searchParams;
  const destination = opportunity && findOfficialOpportunity(opportunity);
  return <StartupProfileContent returnTo={destination ? `/app/workspace/${opportunityIdentity(destination).workflowSlug}` : "/app/matches"} />;
}
