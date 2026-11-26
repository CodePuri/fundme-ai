"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Script from "next/script";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader, PanelTitle } from "@/components/ui/panel";

type SubscriptionOffer = {
  amount: number;
  currency: string;
  allowance: number;
  period: string;
  interval: number;
  cycles: number;
  terms: string;
  expiry: "cycle_end";
  rollover: "none";
  graceDays: 0;
};

type TopupQuote = {
  amount: number;
  currency: string;
  credits: number;
  terms: string;
  expiry: "none";
  quoteId: string;
};

type Billing = {
  checkoutEnabled: boolean;
  topup?: TopupQuote | null;
  topups?: {
    inr: TopupQuote | null;
    usd: TopupQuote | null;
  };
  offer?: (SubscriptionOffer & { quoteId: string }) | null;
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
  const upper = currency.toUpperCase();
  const locale = upper === "INR" ? "en-IN" : "en-US";
  const minorUnits =
    new Intl.NumberFormat(locale, { style: "currency", currency: upper }).resolvedOptions()
      .maximumFractionDigits ?? 2;
  const value = amount / 10 ** minorUnits;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: upper,
    maximumFractionDigits: Number.isInteger(value) ? 0 : minorUnits,
  }).format(value);
}

export function BillingSettings() {
  const searchParams = useSearchParams();
  const isPackCheckoutDeepLink = searchParams.get("checkout") === "pack";
  const queryCurrency = searchParams.get("currency")?.toLowerCase() === "usd" ? "usd" : "inr";

  const [currencyOverride, setCurrencyOverride] = useState<"inr" | "usd" | null>(null);
  const selectedCurrency = currencyOverride ?? queryCurrency;

  const [billing, setBilling] = useState<Billing>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [subscriptionBusy, setSubscriptionBusy] = useState(false);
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
        if (!controller.signal.aborted) {
          setError(failure instanceof Error ? failure.message : "Could not load filing credits.");
        }
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  const activeTopup =
    billing?.topups?.[selectedCurrency] ??
    (billing?.topup?.currency.toLowerCase() === selectedCurrency ? billing.topup : billing?.topup) ??
    null;

  function handleCurrencySwitch(nextCurrency: "inr" | "usd") {
    if (nextCurrency === selectedCurrency) return;
    setCurrencyOverride(nextCurrency);
    setTopupIntent(undefined);
    toast.success(`Checkout currency set to ${nextCurrency === "inr" ? "₹ INR (₹3,000)" : "$ USD ($35)"}`, {
      id: "billing-currency-switch",
    });
  }

  async function buyCredits() {
    if (!activeTopup) return;
    const Checkout = (window as Window & { Razorpay?: OrderCheckout }).Razorpay;
    if (!Checkout) {
      toast.error("Razorpay checkout script is still loading. Please retry in a second.", {
        id: "billing-topup-order",
      });
      return;
    }

    setBusy(true);
    setNotice("");
    setError("");
    const intent = topupIntent ?? crypto.randomUUID();
    setTopupIntent(intent);

    async function request(payload: object) {
      const response = await fetch("/api/billing/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent, ...payload }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not complete credit checkout.");
      return data;
    }

    try {
      const orderPromise = request({
        action: "checkout",
        quoteId: activeTopup.quoteId,
        currency: activeTopup.currency,
      });
      toast.promise(orderPromise, {
        id: "billing-topup-order",
        loading: `Preparing ${activeTopup.currency} Razorpay checkout...`,
        success: "Razorpay checkout ready.",
        error: (failure) => (failure instanceof Error ? failure.message : "Could not start credit checkout."),
      });
      const checkout = await orderPromise;

      new Checkout({
        key: checkout.key,
        order_id: checkout.orderId,
        amount: checkout.amount,
        currency: checkout.currency,
        name: "FundMe",
        modal: { ondismiss: () => setBusy(false) },
        handler: async (response) => {
          setTopupIntent(undefined);
          try {
            const verifyPromise = (async () => {
              await request({
                action: "verify",
                payment: response.razorpay_payment_id,
                signature: response.razorpay_signature,
              });
              const refreshed = await fetch("/api/billing");
              if (!refreshed.ok) {
                throw new Error("Payment verified. Reload to check the latest credit balance.");
              }
              setBilling(await refreshed.json());
            })();

            toast.promise(verifyPromise, {
              id: "billing-topup-verify",
              loading: "Verifying Razorpay payment...",
              success: `Payment verified! ${activeTopup.credits} submission credits have been added to your balance.`,
              error: (failure) => (failure instanceof Error ? failure.message : "Could not verify your payment yet."),
            });

            await verifyPromise;
            setNotice(`Payment verified! ${activeTopup.credits} submission credits have been added to your balance.`);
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

  async function runSubscriptionAction(action: "checkout" | "reconcile" | "cancel") {
    setSubscriptionBusy(true);
    setError("");
    setNotice("");

    const promise = (async () => {
      const response = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "checkout" ? { action, quoteId: billing?.offer?.quoteId } : { action },
        ),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Subscription request failed.");
      if (action === "checkout" && typeof data.checkoutUrl === "string") {
        window.location.assign(data.checkoutUrl);
        return "Redirecting to Razorpay subscription checkout...";
      }
      setBilling(data);
      return action === "cancel"
        ? "Subscription cancellation requested."
        : "Subscription status synchronized.";
    })();

    toast.promise(promise, {
      id: "billing-subscription-action",
      loading:
        action === "checkout"
          ? "Creating Monthly Co-Pilot checkout..."
          : action === "cancel"
            ? "Scheduling cancellation at cycle end..."
            : "Syncing subscription status...",
      success: (message) => message,
      error: (failure) => (failure instanceof Error ? failure.message : "Subscription update failed."),
    });

    try {
      const message = await promise;
      if (action !== "checkout") setNotice(message);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Subscription update failed.");
    } finally {
      setSubscriptionBusy(false);
    }
  }

  const balance = billing?.balance;
  const subscription = balance?.subscription ?? null;
  const hasManageableSub =
    subscription && !["checkout_rejected", "cancelled", "completed", "expired"].includes(subscription.status);

  return (
    <Panel>
      <PanelHeader className="block">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PanelTitle>Submission Credits & Packages</PanelTitle>
          <Badge tone="green">One-Time Pack</Badge>
        </div>
      </PanelHeader>

      <PanelBody className="grid gap-5">
        {isPackCheckoutDeepLink && (
          <div className="rounded-[12px] border border-[#ff6b3d]/40 bg-[#ff6b3d]/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-base sm:text-sm font-semibold text-[var(--text-primary)]">
                  Complete Your 15-Submission Launch Pack
                </p>
                <p className="mt-1 text-base sm:text-sm text-[var(--text-muted)]">
                  Pre-selected currency:{" "}
                  <strong className="text-[var(--text-primary)]">
                    {selectedCurrency === "usd" ? "$ USD ($35)" : "₹ INR (₹3,000)"}
                  </strong>{" "}
                  · Non-expiring credits · 48h 100% money-back SLA.
                </p>
              </div>
              {balance && activeTopup ? (
                <Button
                  className="min-h-11 w-full sm:w-auto text-base sm:text-sm"
                  disabled={busy || !ready}
                  onClick={() => void buyCredits()}
                >
                  {busy
                    ? "Processing..."
                    : `Pay ${displayAmount(activeTopup.amount, activeTopup.currency)} Now`}
                </Button>
              ) : null}
            </div>
          </div>
        )}

        {error && (
          <p className="text-base sm:text-sm text-red-500" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="text-base sm:text-sm text-green-600 font-medium" role="status">
            {notice}
          </p>
        )}
        {!billing && !error && (
          <p className="text-base sm:text-sm text-[var(--text-muted)]" role="status">
            Loading filing credits…
          </p>
        )}
        {billing && !balance && (
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
            <p className="text-base sm:text-sm text-[var(--text-muted)]">
              Save a startup profile to unlock your filing credit balance and checkout.
            </p>
            <Link
              className="mt-3 inline-flex min-h-11 items-center rounded-full bg-[#171513] px-4 text-base sm:text-sm font-medium text-white hover:bg-[#2a2622]"
              href="/app/startup-profile"
            >
              Complete startup profile →
            </Link>
          </div>
        )}

        {balance && (
          <>
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
              <div className="text-xs uppercase tracking-wider text-[var(--text-faint)] font-semibold">
                Current Balance
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-3xl font-bold text-[var(--text-primary)]">{balance.credits}</span>
                <span className="text-base sm:text-sm text-[var(--text-muted)]">credits available</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--text-muted)]">
                <span>{balance.reserved} in progress</span>
                <span>•</span>
                <span>{balance.used} verified submissions</span>
                <span>•</span>
                <span className="text-[var(--text-primary)] font-medium">1st filing {balance.free}</span>
              </div>
            </div>

            {activeTopup && (
              <div className="rounded-[16px] border-2 border-[#ff6b3d]/40 bg-[var(--surface)] p-5 shadow-sm">
                <Script
                  src="https://checkout.razorpay.com/v1/checkout.js"
                  onReady={() => setReady(true)}
                  onError={() => setError("Razorpay checkout could not load.")}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                      Launch Submission Pack
                    </h3>
                    <p className="text-base sm:text-sm text-[var(--text-muted)] mt-0.5">
                      One-time purchase • Credits never expire • 48h 100% money-back SLA
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-bold text-[var(--text-primary)]">
                      {displayAmount(activeTopup.amount, activeTopup.currency)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)] block">
                      for {activeTopup.credits} submissions
                    </span>
                  </div>
                </div>

                <div className="mt-4 inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => handleCurrencySwitch("inr")}
                    className={`min-h-11 rounded-lg px-3.5 text-base sm:text-sm font-semibold transition-colors ${
                      selectedCurrency === "inr"
                        ? "bg-[#171513] text-white"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    ₹ INR (₹3,000)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCurrencySwitch("usd")}
                    className={`min-h-11 rounded-lg px-3.5 text-base sm:text-sm font-semibold transition-colors ${
                      selectedCurrency === "usd"
                        ? "bg-[#171513] text-white"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    $ USD ($35)
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-base sm:text-sm text-[var(--text-muted)]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-green-600 font-bold">✓</span> Startup Directories + Perks
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-green-600 font-bold">✓</span> Top Accelerators (YC, Surge, etc.)
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-green-600 font-bold">✓</span> Pre-Seed / Seed VC Funds
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-green-600 font-bold">✓</span> Public /proof/[docketId] Receipts
                  </div>
                </div>

                <div className="mt-4 rounded-[8px] bg-[var(--surface-subtle)] p-3 text-base sm:text-xs leading-relaxed text-[var(--text-muted)]">
                  <strong className="text-[var(--text-primary)]">Proof & 48h Money-Back Guarantee:</strong>{" "}
                  Every submission includes verifiable delivery proof (portal receipts and public docket logs). If any chosen directory or program is not submitted with proof within 48h, you receive an immediate money-back refund.
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-[var(--text-faint)]">Non-recurring • No lock-in</span>
                  <Button
                    disabled={busy || !ready}
                    onClick={() => void buyCredits()}
                    className="min-h-11 w-full sm:w-auto text-base sm:text-sm"
                  >
                    {busy
                      ? "Processing..."
                      : `Get ${activeTopup.credits} Submissions (${displayAmount(activeTopup.amount, activeTopup.currency)})`}
                  </Button>
                </div>
              </div>
            )}

            {(billing?.offer || subscription) && (
              <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      Monthly Accelerator Co-Pilot
                    </h3>
                    <p className="text-base sm:text-sm text-[var(--text-muted)]">
                      Optional recurring monthly filing allowance alongside your Launch Pack.
                    </p>
                  </div>
                  {subscription?.status ? (
                    <Badge tone={subscription.status === "active" ? "green" : "neutral"}>
                      {subscription.status}
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Optional</Badge>
                  )}
                </div>

                {billing?.offer && !hasManageableSub && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="text-base sm:text-sm text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {displayAmount(billing.offer.amount, billing.offer.currency)}/{billing.offer.period}
                      </span>{" "}
                      for {billing.offer.allowance} filing credits · {billing.offer.terms}
                    </div>
                    <Button
                      className="min-h-11 w-full sm:w-auto text-base sm:text-sm"
                      disabled={subscriptionBusy}
                      onClick={() => void runSubscriptionAction("checkout")}
                      variant="secondary"
                    >
                      {subscriptionBusy
                        ? "Starting..."
                        : `Subscribe (${displayAmount(billing.offer.amount, billing.offer.currency)})`}
                    </Button>
                  </div>
                )}

                {hasManageableSub && subscription && (
                  <div className="mt-4 flex flex-col gap-3">
                    <div className="text-base sm:text-sm text-[var(--text-muted)]">
                      {subscription.allowance} monthly credits ·{" "}
                      {subscription.paidThrough
                        ? `Paid through ${new Date(subscription.paidThrough).toLocaleDateString()}`
                        : "Awaiting confirmation"}
                      {subscription.cancelScheduled ? " · Cancels at cycle end" : ""}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {subscription.checkoutUrl ? (
                        <a
                          className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#171513] px-4 text-base sm:text-sm font-medium text-white hover:bg-[#2a2622]"
                          href={subscription.checkoutUrl}
                        >
                          Resume Checkout
                        </a>
                      ) : null}
                      <Button
                        className="min-h-11 text-base sm:text-sm"
                        disabled={subscriptionBusy}
                        onClick={() => void runSubscriptionAction("reconcile")}
                        variant="secondary"
                      >
                        Sync Status
                      </Button>
                      {subscription.canManage && !subscription.cancelScheduled && !subscription.cancelPending ? (
                        <Button
                          className="min-h-11 text-base sm:text-sm"
                          disabled={subscriptionBusy}
                          onClick={() => void runSubscriptionAction("cancel")}
                          variant="ghost"
                        >
                          Cancel at Cycle End
                        </Button>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {billing && !activeTopup && (
          <p className="text-base sm:text-sm text-[var(--text-muted)]">
            Submission packages are currently being configured.
          </p>
        )}
      </PanelBody>
    </Panel>
  );
}
