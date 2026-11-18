"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader, PanelTitle } from "@/components/ui/panel";
import type { DigestOpportunity } from "@/lib/email/digest";

type Failure = { id: string; kind: string; state: string; attempts: number; failure: string; created_at: string };

export function EmailOperatorConsole() {
  const [failures, setFailures] = useState<Failure[] | null>(null);
  const [preview, setPreview] = useState<DigestOpportunity[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmQueue, setConfirmQueue] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/operator/email", { signal: controller.signal });
        if (!response.ok) throw new Error("Failure queue unavailable.");
        const result = await response.json();
        setFailures(result.failures);
      } catch {
        if (!controller.signal.aborted) setError("Email failures are temporarily unavailable.");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function run(action: "preview" | "queue" | "retry", jobId?: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/operator/email", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, jobId, requestId: crypto.randomUUID() }),
      });
      if (!response.ok) throw new Error("Request failed.");
      const result = await response.json();
      if (action === "preview") setPreview(result.preview);
      else if (action === "retry") {
        setFailures((rows) => rows?.filter(({ id }) => id !== jobId) ?? null);
        setNotice("Failed job queued for retry.");
      } else {
        setConfirmQueue(false);
        setNotice(`Queued ${result.queued} new weekly digest jobs.`);
      }
    } catch {
      setError("Email operation failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHeader><PanelTitle>Email operations</PanelTitle></PanelHeader>
      <PanelBody className="grid gap-3">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={busy} onClick={() => run("preview")}>Preview using my profile</Button>
          <Button variant="secondary" disabled={busy} onClick={() => setConfirmQueue(true)}>Queue weekly digests</Button>
        </div>
        {confirmQueue && (
          <div className="grid gap-2">
            <p className="text-sm">Queue digests for up to 50 opted-in recipients. The worker checks consent again before sending.</p>
            <div className="flex gap-2">
              <Button disabled={busy} onClick={() => run("queue")}>Confirm queue</Button>
              <Button variant="ghost" disabled={busy} onClick={() => setConfirmQueue(false)}>Cancel</Button>
            </div>
          </div>
        )}
        {preview && (preview.length ? (
          <ul className="list-disc pl-5 text-sm">{preview.map((item) => <li key={item.slug}>{item.name}</li>)}</ul>
        ) : <p className="text-sm">No current opportunities match your confirmed profile and preferences.</p>)}
        <h2 className="font-semibold">Recent delivery exceptions</h2>
        {failures?.length ? (
          <ul className="grid gap-3 text-sm">{failures.map((failure) => (
            <li key={failure.id}>
              <p>{failure.kind.replaceAll("_", " ")} · {failure.state} · {failure.attempts} attempts</p>
              <p>{failure.failure} · {new Date(failure.created_at).toLocaleString()}</p>
              <p className="break-all text-[var(--text-muted)]">{failure.id}</p>
              {failure.state === "dead" && <Button variant="ghost" disabled={busy} onClick={() => run("retry", failure.id)}>Retry delivery</Button>}
            </li>
          ))}</ul>
        ) : <p className="text-sm">{failures ? "No recent exceptions." : error ? "" : "Loading exceptions…"}</p>}
        <p role="status" className="text-sm">{notice}</p>
        {error && <p role="alert" className="text-sm">{error}</p>}
      </PanelBody>
    </Panel>
  );
}
