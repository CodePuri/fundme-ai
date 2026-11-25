import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/app/page-shell";
import { isApplicationUuid } from "@/lib/applications/contract";
import { ReferralConsentForm } from "../referral-form";

export default async function ReferralPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { userId } = await auth().catch(() => ({ userId: null }));
  if (!userId || !isApplicationUuid(code)) notFound();

  return (
    <PageShell>
      <section className="grid max-w-xl gap-5">
        <h1 className="text-3xl font-semibold">FundMe referral</h1>
        <p>Opt in to let FundMe count verified filings and paid renewals from this referral source. Your application documents and receipts stay private.</p>
        <ReferralConsentForm code={code} />
        <Link className="inline-flex min-h-11 w-fit items-center underline" href="/app/matches">
          Continue to your workspace
        </Link>
      </section>
    </PageShell>
  );
}
