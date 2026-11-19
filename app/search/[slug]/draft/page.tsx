import { loadPublicCatalog } from "@/lib/opportunities/catalog-server";
import { notFound, redirect } from "next/navigation";

import { findOfficialOpportunity, opportunityIdentity } from "@/lib/opportunities/inventory";

export default async function SearchDraftCompatibilityRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const opportunity = findOfficialOpportunity(slug, (await loadPublicCatalog()).catalog ?? []);
  if (!opportunity) notFound();

  redirect(`/app/workspace/${opportunityIdentity(opportunity).workflowSlug}`);
}
