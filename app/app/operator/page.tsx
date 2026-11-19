import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { PageShell } from "@/components/app/page-shell";
import { isFundmeOperator } from "@/lib/applications/operator";

import { CatalogOperatorConsole } from "./catalog";
import { ApplicationOperatorConsole } from "./queue";
import { EmailOperatorConsole } from "./email";
import { OperationsMetricsPanel } from "./metrics";

export default async function OperatorPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) notFound();
  const { userId } = await auth();
  if (!isFundmeOperator(userId)) notFound();
  return (
    <PageShell>
      <h1 className="text-3xl font-semibold">Application operations</h1>
      <Suspense fallback={<p role="status">Loading operating metrics…</p>}>
        <OperationsMetricsPanel />
      </Suspense>
      <ApplicationOperatorConsole />
      <EmailOperatorConsole />
      <CatalogOperatorConsole />
    </PageShell>
  );
}
