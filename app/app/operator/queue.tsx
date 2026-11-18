"use client";

import { type FormEvent, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader, PanelTitle } from "@/components/ui/panel";

const endpoint = "/api/operator/applications";

type Review = {
  id: string;
  startup_id: string;
  opportunity_name: string;
  opportunity_slug: string;
  packet_version: number;
  review_state: string;
  lease_id: string | null;
  lease_until: string | null;
  reported_reference: string | null;
  destination_url: string | null;
};

type ReceiptCursor = { afterAt: string; afterId: string };
type ReceiptPage = { rows: Review[]; next: ReceiptCursor | null };

async function queue(cursor: ReceiptCursor | null = null) {
  const url = cursor ? `${endpoint}?${new URLSearchParams(cursor)}` : endpoint;
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok || !Array.isArray(data.rows)) throw new Error(data.error ?? "Could not load the receipt queue.");
  return data as ReceiptPage;
}

type CancellationException = {
  intent_id: string;
  provider_id: string;
  attempt_id: string;
  review_after: string;
};

async function cancellationQueue() {
  const response = await fetch(`${endpoint}?queue=cancellations`);
  const data = await response.json();
  if (!response.ok || !Array.isArray(data)) throw new Error(data.error ?? "Could not load cancellation exceptions.");
  return data as CancellationException[];
}

export function ApplicationOperatorConsole() {
  const [page, setPage] = useState<ReceiptPage | null>(null);
  const [cursors, setCursors] = useState<(ReceiptCursor | null)[]>([null]);
  const rows = page?.rows;
  const [cancellations, setCancellations] = useState<CancellationException[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState<{ requestId: string; operation: string; details: object } | null>(null);

  useEffect(() => {
    let active = true;
    queue().then((items) => { if (active) setPage(items); })
      .catch((failure: Error) => { if (active) setError(failure.message); });
    cancellationQueue().then((items) => { if (active) setCancellations(items); })
      .catch((failure: Error) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  async function run(operation: string, details: object) {
    setBusy(true);
    setError("");
    setNotice("");
    const request = retry && retry.operation === operation && JSON.stringify(retry.details) === JSON.stringify(details)
      ? retry : { requestId: crypto.randomUUID(), operation, details };
    setRetry(request);
    try {
      const result = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request),
      });
      if (!result.ok) throw new Error((await result.json()).error ?? "Could not complete the operator action.");
      setNotice(operation === "adjust" ? `Adjustment recorded. Credit grant for an addition is ${request.requestId}.` : "Action recorded.");
      setRetry(null);
      if (operation === "retry_cancellation") setCancellations(await cancellationQueue());
      else setPage(await queue(cursors.at(-1)));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not complete the operator action.");
    } finally {
      setBusy(false);
    }
  }

  async function loadPage(history: (ReceiptCursor | null)[]) {
    setBusy(true);
    setError("");
    try {
      setPage(await queue(history.at(-1)));
      setCursors(history);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not load the receipt queue.");
    } finally {
      setBusy(false);
    }
  }

  function resolve(event: FormEvent<HTMLFormElement>, row: Review) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const operation = String(fields.get("operation"));
    void run(operation, { applicationId: row.id, version: row.packet_version, leaseId: row.lease_id,
      reason: fields.get("reason"), reference: fields.get("reference") });
  }

  return (
    <div className="grid gap-5">
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <Panel>
        <PanelHeader><PanelTitle>Founder-reported receipts</PanelTitle></PanelHeader>
        <PanelBody className="grid gap-4">
          <p>Review independent delivery evidence before verifying a receipt.</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy || (!page && !error)} variant="secondary" onClick={() => void loadPage([null])}>Refresh queue</Button>
            {cursors.length > 1 && (
              <Button disabled={busy} variant="secondary" onClick={() => void loadPage(cursors.slice(0, -1))}>Previous page</Button>
            )}
            {page?.next && (
              <Button disabled={busy} variant="secondary" onClick={() => void loadPage([...cursors, page.next])}>Next page</Button>
            )}
          </div>
          {!page && !error && <p role="status">Loading receipts…</p>}
          {rows?.length === 0 && <p>{cursors.length === 1 ? "No receipts need review." : "No receipts on this page."}</p>}
          {rows?.map((row) => (
            <article className="grid gap-2 rounded-lg border border-[var(--border)] p-4" key={row.id}>
              <h2 className="font-semibold">{row.opportunity_name}</h2>
              <p>{row.review_state === "needs_action" ? "Needs action" : "Waiting for review"} · Packet {row.packet_version}</p>
              <p className="break-all text-sm">Startup ID {row.startup_id}</p>
              {row.lease_id ? (
                <form className="grid gap-3" onSubmit={(event) => resolve(event, row)}>
                  <p className="break-all">Founder reference {row.reported_reference}</p>
                  {row.destination_url && <a href={row.destination_url} target="_blank" rel="noreferrer">Open the reviewed destination</a>}
                  <label className="grid gap-1">Outcome
                    <select className="rounded border bg-[var(--surface)] p-2" name="operation">
                      <option value="verify">Verify delivery</option>
                      <option value="needs_action">Mark needs action</option>
                      <option value="requeue">Return to queue</option>
                      <option value="failed">Close as failed and release credit</option>
                    </select>
                  </label>
                  <label className="grid gap-1">Independent receipt reference for verification
                    <input className="rounded border bg-[var(--surface)] p-2" name="reference" maxLength={500} />
                  </label>
                  <label className="grid gap-1">Reason
                    <textarea className="rounded border bg-[var(--surface)] p-2" name="reason" maxLength={500} required />
                  </label>
                  <Button disabled={busy} type="submit">Record outcome</Button>
                </form>
              ) : (
                <Button disabled={busy || Boolean(row.lease_until && Date.parse(row.lease_until) > Date.now())}
                  onClick={() => void run("claim", { applicationId: row.id, version: row.packet_version, reason: "Review founder receipt" })}>
                  {row.lease_until && Date.parse(row.lease_until) > Date.now() ? "In review" : "Claim review"}
                </Button>
              )}
            </article>
          ))}
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader><PanelTitle>Unconfirmed cancellations</PanelTitle></PanelHeader>
        <PanelBody className="grid gap-4">
          <Button variant="secondary" disabled={busy} onClick={() => {
            cancellationQueue().then(setCancellations).catch((failure: Error) => setError(failure.message));
          }}>Refresh cancellations</Button>
          {cancellations === null && !error && <p role="status">Loading cancellations…</p>}
          {cancellations?.length === 0 && <p>No cancellations need review.</p>}
          {cancellations?.map((item) => (
            <form className="grid gap-3 rounded-lg border border-[var(--border)] p-4" key={item.intent_id} onSubmit={(event) => {
              event.preventDefault();
              const fields = new FormData(event.currentTarget);
              void run("retry_cancellation", { intentId: item.intent_id, attemptId: item.attempt_id, reason: fields.get("reason"), confirmedNotAccepted: fields.get("confirmed") === "on" });
            }}>
              <p className="break-all">FundMe reference {item.intent_id} · Razorpay subscription {item.provider_id}</p>
              <label className="grid gap-1">Provider evidence and reason
                <textarea className="rounded border bg-[var(--surface)] p-2" name="reason" maxLength={500} required />
              </label>
              <label className="flex items-start gap-2">
                <input type="checkbox" name="confirmed" required />
                I confirmed in Razorpay that this request was never accepted and no cancellation is scheduled.
              </label>
              <Button type="submit" disabled={busy || Date.parse(item.review_after) > Date.now()}>Allow cancellation retry</Button>
              <p className="text-sm">Once cleared, the founder can retry or check payment and subscription status to send the request.</p>
            </form>
          ))}
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader><PanelTitle>Destination availability</PanelTitle></PanelHeader>
        <PanelBody>
          <form className="grid gap-3" onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            void run("pause", { slug: fields.get("slug"), paused: fields.get("paused") === "true", reason: fields.get("reason") });
          }}>
            <label className="grid gap-1">Opportunity slug<input className="rounded border bg-[var(--surface)] p-2" name="slug" required /></label>
            <label className="grid gap-1">New filings<select className="rounded border bg-[var(--surface)] p-2" name="paused"><option value="true">Pause</option><option value="false">Resume</option></select></label>
            <label className="grid gap-1">Reason<textarea className="rounded border bg-[var(--surface)] p-2" name="reason" maxLength={500} required /></label>
            <Button disabled={busy} type="submit">Update destination</Button>
          </form>
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader><PanelTitle>Credit adjustments</PanelTitle></PanelHeader>
        <PanelBody>
          <form className="grid gap-3" onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            void run("adjust", { startupId: fields.get("startupId"), delta: Number(fields.get("delta")),
              grantId: fields.get("grantId") || undefined, reason: fields.get("reason") });
          }}>
            <label className="grid gap-1">Startup ID<input className="rounded border bg-[var(--surface)] p-2" name="startupId" required /></label>
            <label className="grid gap-1">Credits to add or remove<input className="rounded border bg-[var(--surface)] p-2" name="delta" type="number" min={-1000} max={1000} required /></label>
            <label className="grid gap-1">Grant ID for removals<input className="rounded border bg-[var(--surface)] p-2" name="grantId" /></label>
            <label className="grid gap-1">Reason<textarea className="rounded border bg-[var(--surface)] p-2" name="reason" maxLength={500} required /></label>
            <Button disabled={busy} type="submit">Record adjustment</Button>
          </form>
        </PanelBody>
      </Panel>
    </div>
  );
}
