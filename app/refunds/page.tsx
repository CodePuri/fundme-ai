import Link from "next/link";
import { getMerchantPolicyData } from "@/lib/compliance/policies";

export const metadata = {
  title: "Refund & Cancellation Policy | FundMe",
  description: "Policy on refunds, cancellations, and billing disputes for FundMe subscriptions.",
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

        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">Refund & Cancellation Policy</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Last updated: November 20, 2026</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-[var(--text-muted)]">
          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">1. Subscription Cancellation</h2>
            <p className="mt-2">
              You can cancel your FundMe subscription at any time with a single click from your <strong>Account Settings &gt; Billing</strong> page.
            </p>
            <p className="mt-2">
              {policy.cancellationWindow} Once cancelled, your card or UPI auto-debit mandate will not be renewed in subsequent billing cycles.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">2. Refund Eligibility & SLA</h2>
            <p className="mt-2">
              If you experience technical failure preventing the preparation or filing of an approved application packet, or if an erroneous charge was processed, you are entitled to a full refund for that billing cycle.
            </p>
            <p className="mt-2">
              <strong>Turnaround Time:</strong> Approved refund requests are processed within <strong>{policy.refundSlaDays} business days</strong>. Funds will be credited back to your original payment method (bank account, card, or UPI) via Razorpay.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">3. Credit Reversal Policy</h2>
            <p className="mt-2">
              When a refund is processed, the filing credits granted for that payment cycle are deducted from your balance via an append-only reversing ledger transaction. Your balance will never drop below zero. Credits already consumed for verified filings with delivered receipts cannot be refunded.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">4. Dispute Resolution</h2>
            <p className="mt-2">
              To request a refund or resolve billing discrepancies, email us at{" "}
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
