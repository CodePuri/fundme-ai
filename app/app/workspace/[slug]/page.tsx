import { loadPublicCatalog } from "@/lib/opportunities/catalog-server";
import Link from "next/link";

import { PageShell } from "@/components/app/page-shell";
import { PersistedApplication } from "@/components/application/persisted-application";
import { Panel, PanelDescription, PanelTitle } from "@/components/ui/panel";
import { findOfficialOpportunity } from "@/lib/opportunities/inventory";

export default async function WorkspacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const opportunity = findOfficialOpportunity(slug, (await loadPublicCatalog()).catalog ?? []);

  if (!opportunity) {
    return (
      <PageShell>
        <Panel>
          <PanelTitle>Application tracking is unavailable for this program</PanelTitle>
          <PanelDescription>Find a program with an audited filing route in the directory.</PanelDescription>
          <Link className="mt-4 inline-block text-sm font-medium underline" href="/search">Explore programs</Link>
        </Panel>
      </PageShell>
    );
  }

  return <PersistedApplication key={opportunity.slug} opportunity={opportunity} />;
}
