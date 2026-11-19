import Link from "next/link";
import { getMerchantPolicyData } from "@/lib/compliance/policies";

export const metadata = {
  title: "Contact Us | FundMe",
  description: "Contact information and support for FundMe.",
};

export default function ContactPage() {
  const policy = getMerchantPolicyData();

  return (
    <main className="min-h-screen bg-[var(--background)] px-6 py-16 text-[var(--text-primary)]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <Link href="/" className="text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            ← Back to FundMe
          </Link>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">Contact Us</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Official merchant contact and customer support details.</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-[var(--text-muted)]">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-lg font-medium text-[var(--text-primary)]">{policy.merchantEntity}</h2>
            
            <dl className="mt-4 grid gap-4 text-sm">
              <div>
                <dt className="text-[var(--text-faint)]">Support & Billing Email</dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">
                  <a href={`mailto:${policy.supportEmail}`} className="underline">
                    {policy.supportEmail}
                  </a>
                </dd>
              </div>

              <div>
                <dt className="text-[var(--text-faint)]">Operating Location</dt>
                <dd className="mt-1 text-[var(--text-primary)]">{policy.operatingAddress}</dd>
              </div>

              <div>
                <dt className="text-[var(--text-faint)]">Support Response Time</dt>
                <dd className="mt-1 text-[var(--text-primary)]">Within 24 business hours</dd>
              </div>

              <div>
                <dt className="text-[var(--text-faint)]">Refund Inquiries</dt>
                <dd className="mt-1 text-[var(--text-primary)]">
                  Processed within {policy.refundSlaDays} business days through Razorpay
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </main>
  );
}
