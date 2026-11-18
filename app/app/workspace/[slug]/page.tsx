import Link from "next/link";

import { PageShell } from "@/components/app/page-shell";
import { PersistedApplication } from "@/components/application/persisted-application";
import { Panel, PanelDescription, PanelTitle } from "@/components/ui/panel";
import { getApplicationDestination } from "@/lib/applications/destinations";

export default async function WorkspacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const destination = getApplicationDestination(slug);

  if (!destination) {
    return (
      <PageShell>
        <Panel>
          <PanelTitle>Application tracking is unavailable for this program</PanelTitle>
          <PanelDescription>Explore the program directory for other application routes.</PanelDescription>
          <Link className="mt-4 inline-block text-sm font-medium underline" href="/search">Explore programs</Link>
        </Panel>
      </PageShell>
    );
  }

  return <PersistedApplication destination={destination} key={destination.workflowSlug} />;
}
