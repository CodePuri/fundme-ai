import { notFound } from "next/navigation";

import { PersistedApplication } from "@/components/application/persisted-application";
import { isApplicationUuid } from "@/lib/applications/contract";

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isApplicationUuid(id)) notFound();
  return <PersistedApplication applicationId={id} key={id} />;
}
