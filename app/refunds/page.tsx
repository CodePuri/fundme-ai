import Link from "next/link";
import { getMerchantPolicyData } from "@/lib/compliance/policies";

export const metadata = {
  title: "Refund & Money-Back Policy | FundMe",
  description: "Verified submission proof and money-back guarantee for FundMe credit packages.",
};

export default function RefundsPage() {
  const policy = getMerchantPolicyData();

  return (
    <main className="min-h-screen bg-[var(--background)] px-6 py-16 text-[var(--text-primary)]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <Link href="/" className="text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            ← Back to FundMe
          </Link>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">Refund & Money-Back Guarantee</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Last updated: November 20, 2026</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-[var(--text-muted)]">
          <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">1. Submission Proof & 100% Money-Back Guarantee</h2>
            <p className="mt-2">
              For every submission in your package across <strong>startup directories, top accelerators, venture capital firms, and government grants</strong>, FundMe delivers verifiable proof (submission screenshot, official receipt, or portal tracking reference).
            </p>
            <p className="mt-2 font-medium text-[var(--text-primary)]">
              <strong>The Money-Back Promise:</strong> If an application or directory entry does not get submitted, or if verified submission proof cannot be produced, you receive an immediate money-back refund for those unsubmitted entries (pro-rata ₹200 per unsubmitted entry, or full refund).
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">2. Refund Eligibility & Turnaround Time</h2>
            <p className="mt-2">
              Refund requests can be initiated at any time through your dashboard or by emailing support.
            </p>
            <p className="mt-2">
              <strong>Turnaround Time:</strong> Approved refund requests are processed within <strong>{policy.refundSlaDays} business days</strong>. Funds will be credited directly back to your original payment method (bank account, card, or UPI) via Razorpay.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">3. Non-Expiring Credits</h2>
            <p className="mt-2">
              Purchased submission credits do not expire. You can utilize your credits at your own pace across funding rounds and application cycles.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">4. Dispute Resolution & Contact</h2>
            <p className="mt-2">
              To request a refund or inquire about submission proof, email us at{" "}
              <a href={`mailto:${policy.supportEmail}`} className="underline text-[var(--text-primary)]">
                {policy.supportEmail}
              </a>{" "}
              with your registered email and payment ID.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
