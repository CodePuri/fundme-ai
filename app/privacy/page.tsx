import Link from "next/link";
import { getMerchantPolicyData } from "@/lib/compliance/policies";

export const metadata = {
  title: "Privacy Policy | FundMe",
  description: "Privacy policy detailing data protection and security on FundMe.",
};

export default function PrivacyPage() {
  const policy = getMerchantPolicyData();

  return (
    <main className="min-h-screen bg-[var(--background)] px-6 py-16 text-[var(--text-primary)]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <Link href="/" className="text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            ← Back to FundMe
          </Link>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">Privacy Policy</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Last updated: November 20, 2026</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-[var(--text-muted)]">
          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">1. Information We Collect</h2>
            <p className="mt-2">
              We collect information you explicitly provide: founder profile details (name, email, LinkedIn URL), startup information (pitch decks, traction metrics, website URL), and application filing preferences.
            </p>
            <p className="mt-2">
              Authentication is securely managed through Clerk. We do not store or scrape private email inboxes, passwords, or personal communication data.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">2. How We Use Your Data</h2>
            <p className="mt-2">
              Your startup data is exclusively used to evaluate program eligibility, generate tailored draft application packets, and track filing receipts. We do not sell, rent, or monetize your startup data to third parties, brokers, or advertisers.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">3. Data Storage & Security</h2>
            <p className="mt-2">
              All persistence is managed via isolated, encrypted PostgreSQL databases hosted on Neon with role-based row-level access controls. Payment transactions and sensitive cardholder data are processed directly by Razorpay (PCI-DSS Level 1 certified); FundMe never stores credit card or bank details on our servers.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-[var(--text-primary)]">4. Your Rights & Contact</h2>
            <p className="mt-2">
              You can request deletion or export of your account and startup dossier at any time by writing to{" "}
              <a href={`mailto:${policy.supportEmail}`} className="underline text-[var(--text-primary)]">
                {policy.supportEmail}
              </a>. Operating address: {policy.operatingAddress}.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
