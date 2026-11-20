"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader, PanelTitle } from "@/components/ui/panel";

type SubscriptionOffer = {
  amount: number; currency: string; allowance: number; period: string; interval: number; cycles: number; terms: string;
  expiry: "cycle_end"; rollover: "none"; graceDays: 0;
};

type Billing = {
  checkoutEnabled: boolean;
  topup?: { amount: number; currency: string; credits: number; terms: string; expiry: "none"; quoteId: string };
  offer?: SubscriptionOffer & { quoteId: string };
  balance: {
    free: string;
    credits: number;
    reserved: number;
    used: number;
    subscription: {
      status: string;
      allowance: number;
      paidThrough: string | null;
      cancelScheduled: boolean;
      cancelPending: boolean;
      cancelDispatch: "ready" | "leased" | "unknown" | "rejected" | null;
      cancelReference: string | null;
      reconciliationPending: boolean;
      offer: SubscriptionOffer;
      checkoutExpiresAt: string;
      checkoutUrl: string | null;
      canManage: boolean;
    } | null;
  } | null;
};

type OrderCheckout = new (options: {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  handler: (response: { razorpay_payment_id: string; razorpay_signature: string }) => void;
  modal: { ondismiss: () => void };
}) => { open: () => void };

function displayAmount(amount: number, currency: string) {
  const format = new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 });
  return format.format(amount / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2));
}

export function BillingSettings() {
  const [billing, setBilling] = useState<Billing>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [topupIntent, setTopupIntent] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const result = await fetch("/api/billing", { signal: controller.signal });
        const data = await result.json();
        if (!result.ok) throw new Error(data.error ?? "Could not load filing credits.");
        setBilling(data);
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Could not load filing credits.");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function buyCredits() {
    const Checkout = (window as Window & { Razorpay?: OrderCheckout }).Razorpay;
    if (!Checkout) return;
    setBusy(true);
    setNotice("");
    setError("");
    const intent = topupIntent ?? crypto.randomUUID();
    setTopupIntent(intent);
    async function request(payload: object) {
      const response = await fetch("/api/billing/topup", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ intent, ...payload }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not complete credit checkout.");
      return data;
    }
    try {
      const checkout = await request({ action: "checkout", quoteId: billing?.topup?.quoteId });
      new Checkout({
        key: checkout.key, order_id: checkout.orderId, amount: checkout.amount, currency: checkout.currency, name: "FundMe",
        modal: { ondismiss: () => setBusy(false) },
        handler: async (response) => {
          setTopupIntent(undefined);
          try {
            await request({ action: "verify", payment: response.razorpay_payment_id, signature: response.razorpay_signature });
            const refreshed = await fetch("/api/billing");
            if (!refreshed.ok) throw new Error("Payment verified. Reload to check the latest credit balance.");
            setBilling(await refreshed.json());
            setNotice("Payment verified! 15 submission credits have been added to your balance.");
          } catch (failure) {
            setError(failure instanceof Error ? failure.message : "Could not verify your payment yet.");
          } finally {
            setBusy(false);
          }
        },
      }).open();
    } catch (failure) {
      setTopupIntent(undefined);
      setError(failure instanceof Error ? failure.message : "Could not start credit checkout.");
      setBusy(false);
    }
  }

  const balance = billing?.balance;
  return (
    <Panel>
      <PanelHeader className="block">
        <div className="flex items-center justify-between">
          <PanelTitle>Submission Credits & Packages</PanelTitle>
          <Badge tone="green">One-Time Pack</Badge>
        </div>
      </PanelHeader>

      <PanelBody className="grid gap-5">
        {error && <p className="text-sm text-red-500" role="alert">{error}</p>}
        {notice && <p className="text-sm text-green-500 font-medium" role="status">{notice}</p>}
        {!billing && !error && <p className="text-sm text-[var(--text-muted)]" role="status">Loading filing credits…</p>}
        {billing && !balance && <p className="text-sm text-[var(--text-muted)]">Save a startup profile to see your filing credit balance.</p>}

        {balance && (
          <>
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
              <div className="text-xs uppercase tracking-wider text-[var(--text-faint)] font-semibold">Current Balance</div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-3xl font-bold text-[var(--text-primary)]">{balance.credits}</span>
                <span className="text-sm text-[var(--text-muted)]">credits available</span>
              </div>
              <div className="mt-2 flex gap-4 text-xs text-[var(--text-muted)]">
                <span>{balance.reserved} in progress</span>
                <span>•</span>
                <span>{balance.used} verified submissions</span>
                <span>•</span>
                <span className="text-[var(--text-primary)] font-medium">1st filing {balance.free}</span>
              </div>
            </div>

            {billing.topup && (
              <div className="rounded-[16px] border-2 border-[var(--primary, #3b82f6)] bg-[var(--surface)] p-5 shadow-sm">
                <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setReady(true)}
                  onError={() => setError("Razorpay checkout could not load.")} />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-[var(--text-primary)]">Launch Submission Pack</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">One-time purchase • Credits never expire • 100% Money-back guarantee</p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-bold text-[var(--text-primary)]">
                      {displayAmount(billing.topup.amount, billing.topup.currency)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)] block">for {billing.topup.credits} submissions</span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-[var(--text-muted)]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-green-500 font-bold">✓</span> Startup Directories
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-green-500 font-bold">✓</span> Top Accelerators (YC, Antler, etc.)
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-green-500 font-bold">✓</span> Pre-Seed / Seed VC Funds
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-green-500 font-bold">✓</span> Government Grants & Schemes
                  </div>
                </div>

                <div className="mt-4 rounded-[8px] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-[var(--text-muted)]">
                  <strong className="text-[var(--text-primary)]">Proof & Money-Back Guarantee:</strong> Every submission includes verifiable delivery proof (screenshots, portal receipts, confirmation emails). If any chosen directory or program is not submitted to with proof, you receive an immediate money-back refund.
                </div>

                <div className="mt-4 flex items-center justify-between gap-4">
                  <span className="text-xs text-[var(--text-faint)]">Non-recurring • No lock-in</span>
                  <Button
                    disabled={busy || !ready}
                    onClick={() => void buyCredits()}
                    className="w-full sm:w-auto"
                  >
                    {busy ? "Processing..." : `Get ${billing.topup.credits} Submissions (${displayAmount(billing.topup.amount, billing.topup.currency)})`}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {billing && !billing.topup && (
          <p className="text-sm text-[var(--text-muted)]">Submission packages are currently being configured.</p>
        )}
      </PanelBody>
    </Panel>
  );
}
