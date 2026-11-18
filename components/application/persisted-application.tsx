"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { PageShell } from "@/components/app/page-shell";
import { StartupProgramLogo } from "@/components/startup-programs/startup-program-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel, PanelDescription, PanelTitle } from "@/components/ui/panel";
import { Textarea } from "@/components/ui/textarea";
import {
  applicationStatusLabels,
  PACKET_MAX_LENGTH,
  RECEIPT_MAX_LENGTH,
  type Application,
  type ApplicationList,
} from "@/lib/applications/contract";
import type { ApplicationDestination } from "@/lib/applications/destinations";

type LoadState<T> = { data: T; error?: never } | { data?: never; error: string } | null;
type WorkspaceData = { hasStartup: boolean; application: Application | null; destination?: ApplicationDestination | null };
type WorkspaceProps = { destination: ApplicationDestination; applicationId?: never }
  | { destination?: never; applicationId: string };
type ApplicationAction = "approve" | "report" | "release" | "rebind";

async function applicationFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/applications${path}`, {
    ...options,
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "Could not access applications. Try again.");
  return data as T;
}

function postApplication<T>(path: string, body: object) {
  return applicationFetch<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function useApplicationLoad<T>(path: string) {
  const [state, setState] = useState<LoadState<T>>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void applicationFetch<T>(path, { signal: controller.signal }).then(
      (data) => setState({ data }),
      (error: Error) => {
        if (!controller.signal.aborted) setState({ error: error.message });
      },
    );
    return () => controller.abort();
  }, [path, attempt]);

  return {
    state,
    setState,
    retry: () => {
      setState(null);
      setAttempt((previous) => previous + 1);
    },
  };
}

function LoadingError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Panel>
      <p className="text-sm text-[var(--text-muted)]" role="alert">{message}</p>
      <Button className="mt-4" onClick={onRetry} variant="secondary">Try again</Button>
    </Panel>
  );
}

function StartupRequired() {
  return (
    <Panel>
      <PanelTitle>Save your startup to get started</PanelTitle>
      <PanelDescription>Complete and save a funding readiness assessment to create your startup profile.</PanelDescription>
      <Link className="mt-4 inline-block text-sm font-medium underline" href="/assessment">Start an assessment</Link>
    </Panel>
  );
}

export function ApplicationListView({ tracker = false }: { tracker?: boolean }) {
  const { state, retry } = useApplicationLoad<ApplicationList>("");

  return (
    <PageShell>
      <div>
        <h1 className="text-[38px] font-semibold leading-none tracking-[-0.04em]">{tracker ? "Tracker" : "Applications"}</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          {tracker ? "Follow your applications from packet approval to delivery verification." : "Prepare your application packets and file with each program yourself."}
        </p>
      </div>
      {!state ? <p role="status">Loading applications…</p> : null}
      {state?.error ? <LoadingError message={state.error} onRetry={retry} /> : null}
      {state?.data?.hasStartup === false ? <StartupRequired /> : null}
      {state?.data?.hasStartup && state.data.applications.length === 0 ? (
        <Panel>
          <PanelTitle>No applications yet</PanelTitle>
          <PanelDescription>Choose a program and start an application to track it here.</PanelDescription>
          <Link className="mt-4 inline-block text-sm font-medium underline" href="/search">Explore programs</Link>
        </Panel>
      ) : null}
      <ul className="grid gap-3">
        {state?.data?.applications.map((application) => (
          <li key={application.id}>
            <Panel className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <StartupProgramLogo name={application.opportunity_name} size={36} slug={application.opportunity_slug} />
                <div>
                  <PanelTitle>{application.opportunity_name}</PanelTitle>
                  <time className="mt-1 block text-sm text-[var(--text-muted)]" dateTime={application.updated_at}>
                    {new Date(application.updated_at).toLocaleDateString()}
                  </time>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Badge>{applicationStatusLabels[application.status]}</Badge>
                <Link className="text-sm font-medium underline" href={`/app/applications/${application.id}`}>
                  Open application<span className="sr-only"> for {application.opportunity_name}</span>
                </Link>
              </div>
            </Panel>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}

export function PersistedApplication({ destination, applicationId }: WorkspaceProps) {
  const requestPath = destination ? `?workflow=${encodeURIComponent(destination.workflowSlug)}` : `/${applicationId}`;
  const { state, setState, retry } = useApplicationLoad<WorkspaceData>(requestPath);
  const application = state?.data?.application;
  const programName = application?.opportunity_name ?? destination?.name ?? "Application";
  const programSlug = application?.opportunity_slug ?? destination?.slug;
  const currentDestination = state?.data?.destination ?? destination ?? null;
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    if (!destination) return;
    setStarting(true);
    setError("");
    try {
      const application = await postApplication<Application>("", { workflowSlug: destination.workflowSlug });
      setState({ data: { hasStartup: true, application, destination: currentDestination } });
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setStarting(false);
    }
  }

  return (
    <PageShell>
      <div>
        <Link className="text-sm font-medium underline" href="/app/tracker">← Application tracker</Link>
        <div className="mt-4 flex items-center gap-3">
          {programSlug ? <StartupProgramLogo name={programName} size={44} slug={programSlug} /> : null}
          <h1 className="text-[38px] font-semibold leading-none tracking-[-0.04em]">{programName}</h1>
        </div>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          You prepare the packet in FundMe and submit it to the program yourself.
        </p>
      </div>
      {!state ? <p role="status">Loading application…</p> : null}
      {state?.error ? <LoadingError message={state.error} onRetry={retry} /> : null}
      {state?.data?.hasStartup === false ? <StartupRequired /> : null}
      {destination && state?.data?.hasStartup && !application ? (
        <Panel>
          <PanelTitle>Start an application</PanelTitle>
          <PanelDescription>{destination.warning}</PanelDescription>
          {error ? <p className="mt-3 text-sm" role="alert">{error}</p> : null}
          <Button className="mt-4" disabled={starting} onClick={start}>{starting ? "Starting…" : "Start application"}</Button>
        </Panel>
      ) : null}
      {application ? (
        <ApplicationEditor
          application={application}
          destination={currentDestination}
          key={`${application.id}:${application.packet_version}:${application.status}:${application.destination_url}`}
          onUpdate={(application) => setState({ data: { hasStartup: true, application, destination: currentDestination } })}
        />
      ) : null}
    </PageShell>
  );
}

function ApplicationEditor({
  application,
  destination,
  onUpdate,
}: {
  application: Application;
  destination: ApplicationDestination | null;
  onUpdate: (application: Application) => void;
}) {
  const [packet, setPacket] = useState(application.packet_body ?? "");
  const [reference, setReference] = useState("");
  const [approvalRequest, setApprovalRequest] = useState<{ id: string; content: string } | null>(null);
  const [pending, setPending] = useState<ApplicationAction | null>(null);
  const [error, setError] = useState("");
  const needsAction = application.status === "founder_action_required";
  const canApprove = application.status === "draft" || needsAction;
  const filingDestination = destination?.url === application.destination_url ? destination : null;
  const replacementDestination = destination && destination.url !== application.destination_url ? destination : null;

  async function change(action: ApplicationAction) {
    const content = action === "approve" ? packet.trim() : reference.trim();
    let requestId: string | undefined;
    if (action === "approve") {
      requestId = approvalRequest?.content === content ? approvalRequest.id : crypto.randomUUID();
      setApprovalRequest({ id: requestId, content });
    }

    setPending(action);
    setError("");
    try {
      onUpdate(await postApplication<Application>(`/${application.id}`, {
        action,
        content,
        requestId,
        version: application.packet_version,
        destinationUrl: (action === "approve" || action === "rebind") ? destination?.url : undefined,
      }));
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setPending(null);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, action: "approve" | "report") {
    event.preventDefault();
    void change(action);
  }

  return (
    <>
      <Panel>
        <PanelTitle>Application packet</PanelTitle>
        <div className="mt-3"><Badge>{applicationStatusLabels[application.status]}</Badge></div>
        {canApprove && !filingDestination ? (
          <PanelDescription>
            {replacementDestination ? "The program has a new filing destination." : "FundMe has no current filing destination for this program."}
          </PanelDescription>
        ) : null}
        {canApprove && replacementDestination ? (
          <div className="mt-4">
            <p className="break-all text-sm">{replacementDestination.url}</p>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              {needsAction ? "Updating releases this reservation. Approve a new packet before filing at the new destination." : "Update the destination before approving a packet."}
            </p>
            <Button className="mt-3" disabled={pending !== null} onClick={() => void change("rebind")} variant="secondary">
              {pending === "rebind" ? "Updating…" : "Use new filing destination"}
            </Button>
          </div>
        ) : null}
        {error ? <p className="mt-4 text-sm" role="alert">{error}</p> : null}
        {application.packet_body && (!canApprove || !filingDestination) ? (
          <p className="mt-4 whitespace-pre-wrap break-words text-sm">{application.packet_body}</p>
        ) : null}
        {canApprove && filingDestination ? (
          <form className="mt-4 grid gap-4" onSubmit={(event) => submit(event, "approve")}>
            <PanelDescription>
              Paste the application answers you intend to submit. Approval saves a private, numbered version and reserves your startup’s free tracked filing.
            </PanelDescription>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="application-packet">Application answers</label>
              <Textarea id="application-packet" maxLength={PACKET_MAX_LENGTH} onChange={(event) => setPacket(event.target.value)} required rows={9} value={packet} />
            </div>
            <Button className="w-fit" disabled={pending !== null || !packet.trim() || (needsAction && packet.trim() === application.packet_body)} type="submit">
              {pending === "approve" ? "Approving…" : needsAction ? "Approve revised packet" : "Approve packet and reserve filing"}
            </Button>
          </form>
        ) : null}
        {application.packet_destination_url ? (
          <p className="mt-4 break-words text-sm text-[var(--text-muted)]">
            Last approved packet version {application.packet_version} for {application.packet_destination_url}
          </p>
        ) : null}
      </Panel>

      {needsAction ? (
        <Panel>
          <PanelTitle>{filingDestination ? "File with the program" : "Report or release this filing"}</PanelTitle>
          {filingDestination ? (
            <>
              <PanelDescription>{filingDestination.warning} Use the approved answers and complete the submission on the program’s site.</PanelDescription>
              <a className="mt-4 inline-block text-sm font-medium underline" href={filingDestination.url} rel="noreferrer" target="_blank">Open program site (new tab)</a>
            </>
          ) : (
            <PanelDescription>If you already submitted this approved packet to its original destination, you can still record that receipt.</PanelDescription>
          )}
          <form className="mt-5 grid gap-3" onSubmit={(event) => submit(event, "report")}>
            <label className="text-sm font-medium" htmlFor="receipt-reference">Submission confirmation reference</label>
            <Input id="receipt-reference" maxLength={RECEIPT_MAX_LENGTH} onChange={(event) => setReference(event.target.value)} required value={reference} />
            <p className="text-sm text-[var(--text-muted)]">Enter the confirmation ID or a short reference after you submit. Your filing stays reserved while delivery is unverified.</p>
            <Button className="w-fit" disabled={pending !== null || !reference.trim() || packet.trim() !== application.packet_body} type="submit">
              {pending === "report" ? "Recording…" : "Record founder-reported receipt"}
            </Button>
          </form>
          <Button className="mt-4" disabled={pending !== null} onClick={() => void change("release")} variant="secondary">
            {pending === "release" ? "Releasing…" : "Release reserved filing"}
          </Button>
        </Panel>
      ) : null}
      {application.reported_reference ? (
        <Panel>
          <PanelTitle>{applicationStatusLabels[application.status]}</PanelTitle>
          <PanelDescription>
            Founder-reported reference {application.reported_reference}. Delivery verification is separate from admission or funding.
          </PanelDescription>
          {application.verified_reference ? <PanelDescription>Verified delivery reference {application.verified_reference}.</PanelDescription> : null}
        </Panel>
      ) : null}
    </>
  );
}
