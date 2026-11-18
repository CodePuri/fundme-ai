"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { PageShell } from "@/components/app/page-shell";
import { LoadingError, StartupRequired } from "@/components/application/persisted-application";
import { postApplication, useApplicationLoad } from "@/components/application/use-application-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Textarea } from "@/components/ui/textarea";
import { fieldLimits, sectors, stages, type ConfirmedStartupRevision } from "@/lib/opportunities/profile";

export type ProfileData = {
  hasStartup: boolean;
  profile: ConfirmedStartupRevision | null;
  defaults: { name: string; description: string };
  assessments?: { id: string; startup_name: string | null; created_at: string }[];
};

export function StartupProfileContent({ returnTo }: { returnTo: string }) {
  const { state, retry } = useApplicationLoad<ProfileData>("/profile?defaults=true");

  return (
    <PageShell>
      <div>
        <h1 className="text-[38px] font-semibold leading-none tracking-[-0.04em]">Your Startup</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">Confirm the facts FundMe uses to explain eligibility and prepare your application packets.</p>
      </div>
      {!state ? <p role="status">Loading your startup…</p> : null}
      {state?.error ? <LoadingError message={state.error} onRetry={retry} /> : null}
      {state?.data?.hasStartup === false ? <StartupRequired /> : null}
      {state?.data?.hasStartup ? <ProfileForm data={state.data} returnTo={returnTo} /> : null}
    </PageShell>
  );
}

function ProfileForm({ data, returnTo }: { data: ProfileData; returnTo: string }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const fields = new FormData(event.currentTarget);
      const assessment = fields.get("assessmentId");
      await postApplication("/profile", {
        ...Object.fromEntries(fields),
        assessmentId: assessment === "profile-only" ? null : assessment,
        revision: data.profile?.revision ?? null,
        sameVenture: fields.get("sameVenture") === "on",
      });
      router.push(returnTo);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const selectClass = "mt-2 block w-full rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5 text-sm";
  const returnLabel = returnTo === "/app/matches" ? "matches" : "the opportunity";

  return (
    <Panel>
      {data.profile ? (
        <p className="mb-4 text-sm text-[var(--text-muted)]">
          Last confirmed <time dateTime={data.profile.confirmedAt}>{data.profile.confirmedAt.slice(0, 10)} UTC</time>
        </p>
      ) : (
        <p className="mb-4 text-sm text-[var(--text-muted)]">Review your startup details and choose whether your saved assessment should supply evidence.</p>
      )}
      <form className="grid gap-4" onSubmit={save}>
        <label className="grid gap-2 text-sm font-medium">
          Startup name
          <Input defaultValue={data.profile?.name ?? data.defaults.name} maxLength={fieldLimits.name} name="name" required />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Startup description
          <Textarea defaultValue={data.profile?.description ?? data.defaults.description} maxLength={fieldLimits.description} name="description" required rows={4} />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Country where the startup or founding team is based
          <Input defaultValue={data.profile?.country} maxLength={fieldLimits.country} name="country" placeholder="India" required />
        </label>
        <label className="text-sm font-medium">
          Current stage
          <select className={selectClass} defaultValue={data.profile?.stage ?? ""} name="stage" required>
            <option value="">Select your stage</option>
            {Object.entries(stages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          Primary sector
          <select className={selectClass} defaultValue={data.profile?.sector ?? ""} name="sector" required>
            <option value="">Select your sector</option>
            {Object.entries(sectors).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          Assessment evidence for this venture
          <select className={selectClass} defaultValue={data.profile ? data.profile.assessmentId ?? "profile-only" : ""} name="assessmentId" required>
            <option value="">Choose an evidence source</option>
            <option value="profile-only">Profile only</option>
            {data.assessments?.map((assessment) => (
              <option key={assessment.id} value={assessment.id}>
                {assessment.startup_name || "Saved assessment"} · {new Date(assessment.created_at).toISOString().slice(0, 16).replace("T", " ")} UTC
                {assessment.id === data.profile?.assessmentId ? " · currently linked" : ""}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-[var(--text-muted)]">This account tracks one venture. Use this form to update that venture’s details and keep its applications and filing credit. Leave assessments for other ventures unlinked.</p>
        <label className="flex items-start gap-2 text-sm">
          <input className="mt-1" name="sameVenture" required type="checkbox" />
          These details and any selected assessment describe the venture I track in this account.
        </label>
        {error ? <p className="text-sm" role="alert">{error}</p> : null}
        <div className="flex flex-wrap items-center gap-4">
          <Button disabled={saving} type="submit">{saving ? "Saving…" : `Confirm and continue to ${returnLabel}`}</Button>
          <Link className="text-sm underline" href={returnTo}>Go to {returnLabel}</Link>
        </div>
      </form>
    </Panel>
  );
}
