import { loadPublicCatalog } from "@/lib/opportunities/catalog-server";
import { redirect } from "next/navigation";

import { isWorkflowSlug } from "@/lib/applications/contract";
import { findOfficialOpportunity, opportunityIdentity } from "@/lib/opportunities/inventory";

export default async function ProgramPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const opportunity = isWorkflowSlug(slug) ? findOfficialOpportunity(slug, (await loadPublicCatalog()).catalog ?? []) : null;

  redirect(opportunity ? `/app/workspace/${opportunityIdentity(opportunity).workflowSlug}` : "/search");
}
