"use client";

import Link from "next/link";

import { PageShell } from "@/components/app/page-shell";
import { LoadingError, StartupRequired } from "@/components/application/persisted-application";
import { useApplicationLoad } from "@/components/application/use-application-api";
import { OpportunityEvidence } from "@/components/startup-programs/opportunity-evidence";
import { Panel, PanelDescription, PanelTitle } from "@/components/ui/panel";
import { getOpportunityAvailability, opportunityIdentity, type OfficialOpportunity } from "@/lib/opportunities/inventory";
import { assessOpportunity, fitLabels } from "@/lib/opportunities/matching";
import type { ProfileData } from "./startup-profile-content";

export function MatchesContent() {
  const { state, retry } = useApplicationLoad<ProfileData & { catalog: OfficialOpportunity[] }>("/matches");
  const profile = state?.data?.profile;
  const results = profile && state.data ? state.data.catalog.map((opportunity) => ({
    opportunity,
    fit: assessOpportunity(opportunity, profile),
    open: getOpportunityAvailability(opportunity) === "open",
  })) : [];
  const matches = results.filter(({ fit, open }) => open && fit.status === "potential_fit");
  const other = results.filter((item) => !matches.includes(item));

  return (
    <PageShell>
      <div>
        <h1 className="text-[38px] font-semibold leading-none tracking-[-0.04em]">Your Matches</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">Compare your confirmed startup facts with published program requirements.</p>
        <Link className="mt-3 inline-block text-sm font-medium underline" href="/search">Browse all programs</Link>
      </div>
      {!state ? <p role="status">Checking your startup profile…</p> : null}
      {state?.error ? <LoadingError message={state.error} onRetry={retry} /> : null}
      {state?.data?.hasStartup === false ? <StartupRequired /> : null}
      {state?.data?.hasStartup && !profile ? (
        <Panel>
          <PanelTitle>Confirm your startup facts</PanelTitle>
          <PanelDescription>Confirm your country, stage and sector to see which currently available opportunities may fit.</PanelDescription>
          <Link className="mt-3 inline-block text-sm font-medium underline" href="/app/startup-profile">Confirm startup profile</Link>
        </Panel>
      ) : null}
      {profile ? (
        <>
          <p className="text-sm">Matching for <strong>{profile.name}</strong>. <Link className="underline" href="/app/startup-profile">Update profile</Link></p>
          {matches.length === 0 ? (
            <Panel>
              <PanelTitle>No current matches</PanelTitle>
              <PanelDescription>The audited intake and the facts on your profile do not show a current potential fit. Browse requirements or check back after program updates.</PanelDescription>
            </Panel>
          ) : null}
          {[...matches, ...other].map(({ opportunity, fit }) => (
            <Panel key={opportunity.slug}>
              <PanelTitle>{opportunity.name}</PanelTitle>
              <p className="mb-3 mt-2 text-sm"><strong>{fitLabels[fit.status]}.</strong> {fit.explanation}</p>
              <OpportunityEvidence opportunity={opportunity} />
              <Link className="mt-4 inline-block text-sm font-medium underline" href={`/app/workspace/${opportunityIdentity(opportunity).workflowSlug}`}>Review opportunity</Link>
            </Panel>
          ))}
        </>
      ) : null}
    </PageShell>
  );
}
