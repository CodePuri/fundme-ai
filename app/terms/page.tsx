import Link from "next/link";
import { getMerchantPolicyData } from "@/lib/compliance/policies";

export const metadata = {
  title: "Terms of Service | FundMe",
  description: "Terms and conditions governing the use of FundMe fundraising concierge services.",
};

export default function TermsPage() {
  const policy = getMerchantPolicyData();

  return (
    <main className="min-h-screen bg-[var(--background)] px-6 py-16 text-[var(--text-primary)]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <Link href="/" className="text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            ← Back to FundMe
          </Link>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">Terms of Service</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Last updated: November 20, 2026</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-[var(--text-muted)]">
          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">1. Services & Scope</h2>
            <p className="mt-2">
              FundMe, operated by {policy.merchantEntity}, provides a fundraising application preparation and tracking concierge service for startups. We assist founders in discovering eligible accelerator and grant programs, preparing destination-specific draft packets, and tracking filing progress.
            </p>
            <p className="mt-2">
              <strong>No Guarantee of Funding:</strong> FundMe is a filing and preparation assistance tool. We do not guarantee admission, interview invitations, grant awards, or investment from any third-party program.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">2. Filing Credits & Free Entitlement</h2>
            <p className="mt-2">
              Every verified startup profile receives one (1) free tracked application filing to a supported program. Additional filings require an active monthly subscription or pre-purchased top-up credit pack.
            </p>
            <p className="mt-2">
              One credit corresponds to one approved application filing delivered and tracked to an independently verified receipt. Unused monthly subscription credits expire at the end of each billing cycle unless otherwise agreed in writing.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">3. Founder Review & Authorization</h2>
            <p className="mt-2">
              You retain 100% control over all submissions. FundMe will never submit an application without your explicit written or digital review and approval of the exact frozen packet. You are responsible for ensuring that all data submitted is truthful and accurate.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">4. Cancellation & Termination</h2>
            <p className="mt-2">
              {policy.cancellationWindow} You may cancel your subscription at any time through your Account Settings. Upon cancellation, your service remains active through the end of your current paid billing period.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">5. Governing Law & Contact</h2>
            <p className="mt-2">
              These terms are governed by the laws of India. For questions or support, contact us at{" "}
              <a href={`mailto:${policy.supportEmail}`} className="underline text-[var(--text-primary)]">
                {policy.supportEmail}
              </a>.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
