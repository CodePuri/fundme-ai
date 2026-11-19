"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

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
import { OpportunityEvidence } from "@/components/startup-programs/opportunity-evidence";
import { opportunityIdentity, type OfficialOpportunity } from "@/lib/opportunities/inventory";
import { reopenPacketDraft, startPreparedPacket, type PreparedPacket } from "@/lib/applications/packet-editor";
import { fitLabels, type OpportunityFit } from "@/lib/opportunities/matching";
import { postApplication, useApplicationLoad } from "./use-application-api";
import type { ApplicationDestination } from "@/lib/applications/destinations";

type WorkspaceData = {
  hasStartup: boolean;
  application: Application | null;
  opportunity?: OfficialOpportunity | null;
  destination?: ApplicationDestination | null;
  fit?: OpportunityFit;
  preparation?: PreparedPacket | null;
};
type WorkspaceProps = { opportunity: OfficialOpportunity; applicationId?: never }
  | { opportunity?: never; applicationId: string };
type ApplicationAction = "approve" | "report" | "release" | "rebind";

export function LoadingError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Panel>
      <p className="text-sm text-[var(--text-muted)]" role="alert">{message}</p>
      <Button className="mt-4" onClick={onRetry} variant="secondary">Try again</Button>
    </Panel>
  );
}

export function StartupRequired() {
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
          <Link className="mt-4 inline-block text-sm font-medium underline" href="/app/matches">Find opportunities</Link>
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

export function PersistedApplication({ opportunity: requested, applicationId }: WorkspaceProps) {
  const workflowSlug = requested ? opportunityIdentity(requested).workflowSlug : null;
  const requestPath = workflowSlug ? `?workflow=${workflowSlug}` : `/${applicationId}`;
  const { state, setState, retry } = useApplicationLoad<WorkspaceData>(requestPath);
  const application = state?.data?.application;
  const opportunity = state?.data ? state.data.opportunity : requested;
  const programName = application?.opportunity_name ?? opportunity?.name ?? "Application";
  const programSlug = application?.opportunity_slug ?? (opportunity ? opportunityIdentity(opportunity).slug : null);
  const currentDestination = state?.data?.destination ?? null;
  const fit = state?.data?.fit;
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    if (!workflowSlug || !state?.data) return;
    setStarting(true);
    setError("");
    try {
      const application = await postApplication<Application>("", { workflowSlug });
      setState({ data: { ...state.data, application } });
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
      {opportunity ? (
        <Panel>
          <OpportunityEvidence opportunity={opportunity} />
          {fit ? (
            <div className="mt-4 text-sm">
              <p className="font-semibold">{fitLabels[fit.status]}</p>
              <p className="mt-1 text-[var(--text-muted)]">{fit.explanation}</p>
              {fit.status === "confirm_profile" && state?.data?.hasStartup ? (
                <Link className="mt-3 inline-block font-medium underline" href={`/app/startup-profile?opportunity=${opportunityIdentity(opportunity).workflowSlug}`}>Confirm startup profile</Link>
              ) : null}
            </div>
          ) : null}
        </Panel>
      ) : null}
      {currentDestination && state?.data?.hasStartup && !application ? (
        <Panel>
          <PanelTitle>Start an application</PanelTitle>
          <PanelDescription>{currentDestination.warning}</PanelDescription>
          {error ? <p className="mt-3 text-sm" role="alert">{error}</p> : null}
          <Button className="mt-4" disabled={starting} onClick={start}>{starting ? "Preparing…" : "Prepare application packet"}</Button>
        </Panel>
      ) : null}
      {state?.data?.hasStartup && !currentDestination && !application ? (
        <p className="text-sm text-[var(--text-muted)]">Packet preparation is available for audited routes with a current window and a confirmed profile.</p>
      ) : null}
      {application && state?.data ? (
        <ApplicationEditor
          application={application}
          destination={currentDestination}
          preparation={state.data.preparation ?? null}
          key={`${application.id}:${application.packet_version}:${application.status}:${application.destination_url}:${state.data.preparation?.profileRevision ?? ""}:${currentDestination?.catalogVersion ?? ""}`}
          onUpdate={(application, action) => {
            if (action === "release" || action === "rebind") retry();
            else setState({ data: { ...state.data, application } });
          }}
        />
      ) : null}
    </PageShell>
  );
}

function ApplicationEditor({
  application,
  destination,
  preparation,
  onUpdate,
}: {
  application: Application;
  destination: ApplicationDestination | null;
  preparation: PreparedPacket | null;
  onUpdate: (application: Application, action: ApplicationAction) => void;
}) {
  const [draft, setDraft] = useState(() => reopenPacketDraft(application, preparation));
  const [eligibilityReviewed, setEligibilityReviewed] = useState(false);
  const [reference, setReference] = useState("");
  const [approvalRequest, setApprovalRequest] = useState<{ id: string; content: string } | null>(null);
  const [pending, setPending] = useState<ApplicationAction | null>(null);
  const [error, setError] = useState("");
  const needsAction = application.status === "founder_action_required";
  const canApprove = application.status === "draft" || needsAction;
  const filingDestination = destination?.url === application.destination_url ? destination : null;
  const replacementDestination = destination && destination.url !== application.destination_url ? destination : null;

  async function change(action: ApplicationAction) {
    if (action === "approve" && (!draft || !eligibilityReviewed)) return;
    const content = action === "approve" ? draft?.body.trim() : reference.trim();
    let requestId: string | undefined;
    if (action === "approve" && content) {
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
        eligibilityReviewed: action === "approve" ? eligibilityReviewed : undefined,
        profileRevision: action === "approve" ? draft?.profileRevision : undefined,
        version: application.packet_version,
        catalogVersion: (action === "approve" || action === "rebind") ? destination?.catalogVersion : undefined,
        destinationUrl: (action === "approve" || action === "rebind") ? destination?.url : undefined,
      }), action);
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
        {application.packet_body ? (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-semibold underline">View approved packet version {application.packet_version}</summary>
            <p className="mt-2 text-[var(--text-muted)]">
              {application.packet_profile_confirmed_at
                ? `Approved using the profile confirmed at ${application.packet_profile_confirmed_at.slice(0, 19).replace("T", " ")} UTC${application.packet_has_assessment ? " and the assessment linked at approval" : " with profile-only evidence"}.`
                : "Startup profile and assessment attribution are unavailable for this older packet."}
            </p>
            <p className="mt-2 break-all text-[var(--text-muted)]">{application.packet_destination_url}</p>
            <p className="mt-3 whitespace-pre-wrap break-words">{application.packet_body}</p>
          </details>
        ) : null}
        {canApprove && filingDestination && !draft && preparation ? (
          <div className="mt-4">
            <PanelDescription>Prepare a new draft from your current startup profile and selected evidence before approving another version. Your previous packet stays available above.</PanelDescription>
            <Button className="mt-3" disabled={pending !== null} onClick={() => {
              setDraft(startPreparedPacket(preparation));
              setEligibilityReviewed(false);
              setApprovalRequest(null);
            }} variant="secondary">Prepare using current evidence</Button>
          </div>
        ) : null}
        {canApprove && filingDestination && draft ? (
          <form className="mt-4 grid gap-4" onSubmit={(event) => submit(event, "approve")}>
            <PanelDescription>
              Edit these answers to match the official form. Approval saves the exact text below as a private, numbered version and reserves your startup’s free tracked filing.
            </PanelDescription>
            <a className="w-fit break-all text-sm font-medium underline" href={filingDestination.url} rel="noreferrer" target="_blank">
              Review the official form (new tab)
            </a>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="application-packet">Application answers</label>
              <Textarea id="application-packet" maxLength={PACKET_MAX_LENGTH} onChange={(event) => { setDraft({ ...draft, body: event.target.value }); setEligibilityReviewed(false); }} required rows={9} value={draft.body} />
            </div>
            {preparation?.review.length ? (
              <div className="text-sm text-[var(--text-muted)]">
                <p className="font-semibold">Add or verify before approval</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">{preparation.review.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            ) : null}
            <label className="flex items-start gap-2 text-sm">
              <input checked={eligibilityReviewed} className="mt-1" onChange={(event) => setEligibilityReviewed(event.target.checked)} required type="checkbox" />
              I checked the official requirements, confirmed my eligibility and reviewed this exact packet.
            </label>
            <Button className="w-fit" disabled={pending !== null || !eligibilityReviewed || !draft.body.trim() || (needsAction && draft.profileRevision === application.packet_profile_revision && draft.body.trim() === application.packet_body)} type="submit">
              {pending === "approve" ? "Approving…" : needsAction ? "Approve revised packet" : "Approve packet and reserve filing"}
            </Button>
          </form>
        ) : null}
      </Panel>

      {needsAction ? (
        <Panel>
          <PanelTitle>{filingDestination ? "File with the program" : "Report or release this filing"}</PanelTitle>
          {filingDestination ? (
            <>
              <PanelDescription>{filingDestination.warning} Use approved packet version {application.packet_version} to complete the submission on the program’s site.</PanelDescription>
              <a className="mt-4 inline-block text-sm font-medium underline" href={filingDestination.url} rel="noreferrer" target="_blank">Open program site (new tab)</a>
            </>
          ) : (
            <PanelDescription>If you already submitted this approved packet to its original destination, you can still record that receipt.</PanelDescription>
          )}
          <form className="mt-5 grid gap-3" onSubmit={(event) => submit(event, "report")}>
            <label className="text-sm font-medium" htmlFor="receipt-reference">Submission confirmation reference</label>
            <Input id="receipt-reference" maxLength={RECEIPT_MAX_LENGTH} onChange={(event) => setReference(event.target.value)} required value={reference} />
            <p className="text-sm text-[var(--text-muted)]">Enter the confirmation ID or reference for approved packet version {application.packet_version}. Your filing stays reserved while delivery is unverified.</p>
            <Button className="w-fit" disabled={pending !== null || !reference.trim()} type="submit">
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
          {application.review_state === "needs_action" && (
            <PanelDescription>FundMe needs more information to verify this receipt. Contact support with your confirmation reference.</PanelDescription>
          )}
          {application.status === "delivery_failed" && (
            <PanelDescription>Receipt review is closed. Your reservation was released.</PanelDescription>
          )}
          <PanelDescription>
            Founder-reported reference {application.reported_reference}. Delivery verification is separate from admission or funding.
          </PanelDescription>
          {application.verified_reference ? <PanelDescription>Verified delivery reference {application.verified_reference}.</PanelDescription> : null}
        </Panel>
      ) : null}
    </>
  );
}
