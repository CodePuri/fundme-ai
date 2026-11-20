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
              FundMe, operated by {policy.merchantEntity}, provides application preparation, submission, and verification services for startup founders. Services cover four primary destinations: <strong>startup directories, top-tier accelerators, venture capital firms, and government grants</strong>.
            </p>
            <p className="mt-2">
              <strong>No Guarantee of Funding:</strong> FundMe guarantees submission execution and verifiable proof of delivery, with a money-back refund on unsubmitted destinations. FundMe cannot guarantee third-party admission, interview selections, grant awards, or venture investment.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">2. Submission Packages & Non-Expiring Credits</h2>
            <p className="mt-2">
              Every verified startup profile receives one (1) free tracked submission. Founders can purchase the <strong>Launch Submission Pack (15 submissions for ₹3,000)</strong> via one-time payment.
            </p>
            <p className="mt-2">
              Purchased credits do not expire. Each credit grants one prepared and submitted application packet verified with timestamped proof (screenshot, portal link, or official confirmation receipt).
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">3. Founder Review & Digital Sign-off</h2>
            <p className="mt-2">
              You retain complete control over your materials. Before any packet is submitted to an accelerator, grant, VC, or directory, you can review and edit all details.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">4. Money-Back Guarantee</h2>
            <p className="mt-2">
              If an application or directory entry does not get submitted, or if verified submission proof cannot be provided, you receive a full money-back refund for those unsubmitted destinations.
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
