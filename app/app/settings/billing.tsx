"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader, PanelTitle } from "@/components/ui/panel";

type Billing = {
  checkoutEnabled: boolean;
  topup?: { amount: number; currency: string; credits: number; terms: string; quoteId: string };
  offer?: { amount: number; currency: string; allowance: number; period: string; interval: number; cycles: number; terms: string; quoteId: string };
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

const subscriptionStatuses: Record<string, string> = {
  checkout_pending: "Checkout pending",
  created: "Awaiting checkout",
  authenticated: "Payment method authenticated",
  active: "Active",
  pending: "Payment pending",
  halted: "Payment retries exhausted",
  paused: "Paused",
  resumed: "Resumed",
  cancelled: "Cancelled",
  completed: "Completed",
  expired: "Expired",
};

const periodNames: Record<string, string> = { daily: "day", weekly: "week", monthly: "month", yearly: "year" };

function displayAmount(amount: number, currency: string) {
  const format = new Intl.NumberFormat("en-IN", { style: "currency", currency });
  return format.format(amount / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2));
}

export function BillingSettings() {
  const [billing, setBilling] = useState<Billing>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [topupIntent, setTopupIntent] = useState<string>();
  const [confirmCancel, setConfirmCancel] = useState(false);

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

  async function run(action: "checkout" | "reconcile" | "cancel") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/billing", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, quoteId: billing?.offer?.quoteId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not update your subscription.");
      if (action === "checkout") window.location.assign(data.checkoutUrl);
      else {
        setBilling(data);
        setConfirmCancel(false);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not update your subscription.");
    } finally {
      setBusy(false);
    }
  }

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
            setNotice("Payment verified. Your filing balance is up to date.");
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
  const subscription = balance?.subscription;
  const terminal = subscription && ["cancelled", "completed", "expired"].includes(subscription.status);
  return (
    <Panel>
      <PanelHeader><PanelTitle>Filing credits and subscription</PanelTitle></PanelHeader>
      <PanelBody className="grid gap-3">
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {!billing && !error && <p role="status">Loading filing credits…</p>}
        {billing && !balance && <p>Save a startup profile to see your filing credit balance.</p>}
        {balance && (
          <>
            <p>Lifetime free filing {balance.free}.</p>
            <p>{balance.credits} additional credits available · {balance.reserved} reserved · {balance.used} used</p>
            {subscription && (
              <>
                <p>Subscription {subscriptionStatuses[subscription.status] ?? subscription.status}. {subscription.allowance} credits per paid cycle.</p>
                {subscription.paidThrough && <p>Paid coverage through {new Date(subscription.paidThrough).toLocaleDateString()}.</p>}
                {subscription.cancelScheduled && <p>Cancellation scheduled for the end of the billing cycle.</p>}
                {subscription.checkoutUrl && billing.checkoutEnabled && (
                  <a className="underline" href={subscription.checkoutUrl}>Resume Razorpay checkout</a>
                )}
                <Button variant="secondary" disabled={busy} onClick={() => void run("reconcile")}>Check payment and subscription status</Button>
                {subscription.canManage && !terminal && !subscription.cancelScheduled && (
                  confirmCancel
                    ? <div className="flex flex-wrap gap-2">
                        <Button disabled={busy} onClick={() => void run("cancel")}>Confirm cancellation at cycle end</Button>
                        <Button variant="ghost" onClick={() => setConfirmCancel(false)}>Keep subscription</Button>
                      </div>
                    : <Button variant="secondary" disabled={busy} onClick={() => setConfirmCancel(true)}>Cancel at cycle end</Button>
                )}
              </>
            )}
            {billing.checkoutEnabled && (!subscription || terminal) && billing.offer && (
              <>
                <p>{displayAmount(billing.offer.amount, billing.offer.currency)} every {billing.offer.interval} {periodNames[billing.offer.period] ?? billing.offer.period}{billing.offer.interval === 1 ? "" : "s"} for up to {billing.offer.cycles} billing cycles, with {billing.offer.allowance} filing credits per paid cycle.</p>
                <p>{billing.offer.terms}</p>
                <Button disabled={busy} onClick={() => void run("checkout")}>Continue to Razorpay</Button>
              </>
            )}
            {billing.topup && (
              <>
                <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setReady(true)}
                  onError={() => setError("Razorpay checkout could not load.")} />
                <p>{billing.topup.credits} filing credits for {displayAmount(billing.topup.amount, billing.topup.currency)}.</p>
                <p>{billing.topup.terms}</p>
                <Button variant="secondary" disabled={busy || !ready} onClick={() => void buyCredits()}>Buy filing credits</Button>
              </>
            )}
          </>
        )}
        {billing && !billing.checkoutEnabled && <p>New subscription checkout is currently unavailable.</p>}
      </PanelBody>
    </Panel>
  );
}
