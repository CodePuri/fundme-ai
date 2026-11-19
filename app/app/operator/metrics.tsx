import { readOperationsMetrics } from "@/lib/analytics/operations";
import { OperatorReferralForm } from "./referral-form";

function MetricList({ metrics }: { metrics: Array<[string, string | number]> }) {
  return (
    <dl className="grid gap-2">
      {metrics.map(([label, value]) => (
        <div className="flex items-baseline justify-between gap-3 border-b py-1" key={label}>
          <dt className="text-sm text-[var(--text-secondary)]">{label}</dt>
          <dd className="text-right font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function elapsed(seconds: number | null) {
  if (seconds === null) return "No recorded history";
  if (seconds < 60) return "<1 min";
  if (seconds < 3_600) return `${Math.floor(seconds / 60)} min`;
  if (seconds < 86_400) return `${(seconds / 3_600).toFixed(1)} hr`;
  return `${(seconds / 86_400).toFixed(1)} days`;
}

function sourceDate(value: string | null) {
  return value ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" }).format(new Date(value)) : "No source check";
}

export async function OperationsMetricsPanel() {
  const metrics = await readOperationsMetrics();
  if (!metrics) return (
    <section className="rounded-xl border p-4">
      <h2 className="text-xl font-semibold">Operating metrics</h2>
      <p>Metrics are temporarily unavailable.</p>
    </section>
  );
  const { applications: app, billing, credits, email, inventory, referrals } = metrics;
  return (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold">Operating metrics</h2>
      <p className="text-sm text-[var(--text-secondary)]">
        {metrics.fixtureEnvironment
          ? "Sandbox dataset. Customer totals exclude this environment’s activity. Catalog counts reflect the catalog loaded here."
          : "Lifetime customer activity with configured fixtures excluded. Inventory reflects currently published sources."}
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="grid content-start gap-3 rounded-xl border p-4">
          <h3 className="font-semibold">Published opportunities</h3>
          <MetricList metrics={[
            ["Published cycles", inventory.published],
            ["Fresh open filing destinations", inventory.qualified],
            ["Fresh open cycles first published in the last 30 days", inventory.qualifiedFirstPublishedLast30Days],
            ["Source recheck due", inventory.needsRecheck],
            ["Paused destinations", inventory.paused],
            ["Oldest source check", sourceDate(inventory.oldestSourceCheck)],
            ["Latest source check", sourceDate(inventory.latestSourceCheck)],
          ]} />
        </section>
        <section className="grid content-start gap-3 rounded-xl border p-4">
          <h3 className="font-semibold">Application funnel</h3>
          <MetricList metrics={[
            ["Confirmed startup profiles", app.confirmedProfiles],
            ["Applications created", app.created],
            ["Applications with approved packets", app.approved],
            ["Founder reports received", app.founderReported],
            ["Verified filings", app.verified],
            ["Failed filings", app.failed],
            ["Waiting for review", app.queued],
            ["Oldest founder report awaiting review", elapsed(app.oldestQueueSeconds)],
            ["Average elapsed time from report to verification", elapsed(app.averageVerificationElapsedSeconds)],
            ["Active operator time", "Unmeasured"],
          ]} />
          <p className="text-sm text-[var(--text-secondary)]">Measure active work with per-task work intervals.</p>
        </section>
        <section className="grid content-start gap-3 rounded-xl border p-4">
          <h3 className="font-semibold">Filing credits</h3>
          <MetricList metrics={[
            ["Currently reserved", credits.reserved],
            ["Free credits consumed", credits.freeConsumed],
            ["Granted credits consumed", credits.grantConsumed],
            ["Reservation events", credits.reservationEvents],
            ["Release events", credits.releaseEvents],
            ["Consumption events", credits.consumptionEvents],
          ]} />
        </section>
        <section className="grid content-start gap-3 rounded-xl border p-4">
          <h3 className="font-semibold">Billing and cancellations</h3>
          <MetricList metrics={[
            ["Subscription intents", billing.intents],
            ["Subscriptions with a recorded payment", billing.paidSubscriptions],
            ["Paid renewal cycles after reversals", billing.paidRenewals],
            ["Paid top-up orders", billing.paidTopups],
            ["Processed refunds", billing.refunds],
            ["Cancellation requested", billing.cancellationsRequested],
            ["Cancellation scheduled", billing.cancellationsScheduled],
            ["Cancelled", billing.cancelled],
            ["Cancellation awaiting confirmation", billing.cancellationUnknown],
          ]} />
          {billing.currencies.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="text-left font-medium">Recorded payments and refunds in minor currency units</caption>
                <thead><tr><th scope="col">Currency</th><th scope="col">Gross paid</th><th scope="col">Refunded</th></tr></thead>
                <tbody>{billing.currencies.map(({ currency, grossMinor, refundedMinor }) => (
                  <tr key={currency}><th scope="row">{currency}</th><td>{grossMinor}</td><td>{refundedMinor}</td></tr>
                ))}</tbody>
              </table>
            </div>
          ) : <p>No customer payment or refund history.</p>}
          <p className="text-sm text-[var(--text-secondary)]">Renewal and churn rates need completed billing cohorts. Recurring revenue and margin are unmeasured.</p>
        </section>
        <section className="grid content-start gap-3 rounded-xl border p-4">
          <h3 className="font-semibold">Email operations</h3>
          <MetricList metrics={[
            ["Outbox queued", email.outbox.queued ?? 0],
            ["Outbox leased", email.outbox.leased ?? 0],
            ["Dispatch in progress", email.outbox.dispatching ?? 0],
            ["Outbox accepted by provider", email.outbox.sent ?? 0],
            ["Outbox skipped", email.outbox.skipped ?? 0],
            ["Outbox delivery unknown", email.outbox.unknown ?? 0],
            ["Outbox retries exhausted", email.outbox.dead ?? 0],
            ["Outbox hard bounces", email.deliveryFailures.hard_bounce ?? 0],
            ["Outbox complaints", email.deliveryFailures.spam ?? 0],
            ["Assessment dispatches awaiting provider", email.assessmentDispatches.awaiting_provider ?? 0],
            ["Assessment emails accepted by provider", email.assessmentDispatches.sent ?? 0],
            ["Assessment emails refused", email.assessmentDispatches.refused ?? 0],
            ["Assessment email hard bounces", email.assessmentDispatches.hard_bounce ?? 0],
            ["Assessment email complaints", email.assessmentDispatches.spam ?? 0],
          ]} />
          <p className="text-sm text-[var(--text-secondary)]">Provider cost is unmeasured. Capture actual provider charges and their FundMe allocation to measure it.</p>
        </section>
        <section className="grid content-start gap-3 rounded-xl border p-4">
          <h3 className="font-semibold">Opt-in referrals</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr><th scope="col">Source</th><th scope="col">Opt-ins</th><th scope="col">Verified filing</th><th scope="col">Paid renewal</th></tr></thead>
              <tbody>
                <tr><th scope="row">All partners</th><td>{referrals.partner.optedIn}</td><td>{referrals.partner.verifiedFiling}</td><td>{referrals.partner.paidRenewal}</td></tr>
                <tr><th scope="row">All calendars</th><td>{referrals.calendar.optedIn}</td><td>{referrals.calendar.verifiedFiling}</td><td>{referrals.calendar.paidRenewal}</td></tr>
                {metrics.referralSources.map((source, index) => (
                  <tr key={index}><th scope="row">{source.label} <span className="font-normal">({source.kind})</span></th><td>{source.optedIn}</td><td>{source.verifiedFiling}</td><td>{source.paidRenewal}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">A renewal counts after opt-in and verified filing when a later paid subscription cycle starts after verification.</p>
        </section>
      </div>
      <OperatorReferralForm />
    </section>
  );
}
