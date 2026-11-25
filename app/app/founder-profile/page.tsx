"use client";

import { useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { ExternalLink, Pencil } from "lucide-react";
import { toast } from "sonner";

import { PageShell } from "@/components/app/page-shell";
import { LoadingError, StartupRequired } from "@/components/application/persisted-application";
import { postApplication, useApplicationLoad } from "@/components/application/use-application-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Panel, PanelBody } from "@/components/ui/panel";
import { Textarea } from "@/components/ui/textarea";

type FounderRecord = {
  name: string;
  role: string;
  bio: string;
  linkedInUrl: string;
  location: string;
  domainExpertise: string;
  experience: string;
  credibility: string;
  skills: string[];
  email: string | null;
};

type ProfileApiResponse = {
  hasStartup: boolean;
  founder: FounderRecord;
  founderRevision: string | null;
};

type FounderDraft = {
  name: string;
  role: string;
  location: string;
  linkedInUrl: string;
  bio: string;
  domainExpertise: string;
  experience: string;
  credibility: string;
  skillsText: string;
};

function toDraft(founder: FounderRecord): FounderDraft {
  return {
    name: founder.name,
    role: founder.role,
    location: founder.location,
    linkedInUrl: founder.linkedInUrl,
    bio: founder.bio,
    domainExpertise: founder.domainExpertise,
    experience: founder.experience,
    credibility: founder.credibility,
    skillsText: founder.skills.join(", "),
  };
}

export default function FounderProfilePage() {
  const { user } = useUser();
  const { state, setState, retry } = useApplicationLoad<ProfileApiResponse>("/profile");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<FounderDraft | null>(null);

  const serverFounder = state?.data?.founder;
  const fallbackName =
    user?.fullName ||
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "Founder";

  const activeProfile: FounderRecord = serverFounder ?? {
    name: fallbackName,
    role: "",
    bio: "",
    linkedInUrl: "",
    location: "",
    domainExpertise: "",
    experience: "",
    credibility: "",
    skills: [],
    email: user?.primaryEmailAddress?.emailAddress ?? null,
  };

  const displayName = (editing && draft ? draft.name : activeProfile.name) || fallbackName;
  const displayRole = (editing && draft ? draft.role : activeProfile.role) || "Founder";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "F";

  const missingInfo: string[] = [];
  if (!activeProfile.name.trim()) missingInfo.push("Founder name");
  if (!activeProfile.role.trim()) missingInfo.push("Founder role");
  if (!activeProfile.bio.trim()) missingInfo.push("Founder bio");
  if (!activeProfile.linkedInUrl.trim()) missingInfo.push("LinkedIn profile");

  function beginEditing() {
    setDraft(toDraft(activeProfile));
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setDraft(null);
  }

  async function handleSave() {
    if (!draft || saving) return;
    setSaving(true);

    const skills = draft.skillsText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const savePromise = postApplication<{
      ok: boolean;
      founder: Omit<FounderRecord, "email">;
      revision: string | null;
    }>("/profile", {
      kind: "founder",
      revision: state?.data?.founderRevision ?? null,
      name: draft.name,
      role: draft.role,
      location: draft.location,
      linkedInUrl: draft.linkedInUrl,
      bio: draft.bio,
      domainExpertise: draft.domainExpertise,
      experience: draft.experience,
      credibility: draft.credibility,
      skills,
    }).then((result) => {
      if (state?.data) {
        setState({
          data: {
            ...state.data,
            founder: {
              ...state.data.founder,
              ...result.founder,
            },
            founderRevision: result.revision,
          },
        });
      }
      setEditing(false);
      setDraft(null);
      window.dispatchEvent(new CustomEvent("fundme:profile-updated"));
      return result;
    });

    toast.promise(savePromise, {
      id: "founder-profile-save",
      loading: "Saving founder profile…",
      success: "Founder profile saved.",
      error: (err: unknown) =>
        err instanceof Error ? err.message : "Could not save founder profile.",
    });

    try {
      await savePromise;
    } catch {
      // Handled by toast.promise
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageShell>
      <div>
        <div className="eyebrow">Your Profile</div>
        <h1 className="mt-3 text-[34px] font-semibold leading-none tracking-[-0.04em] text-[var(--text-primary)] sm:text-[38px]">
          Your Profile
        </h1>
        <p className="mt-4 max-w-[760px] text-[14px] leading-7 text-[var(--text-muted)]">
          Programs do not just read the startup. They evaluate the founder behind it. Keep your dossier verified and current.
        </p>
      </div>

      {!state ? <p className="text-sm text-[var(--text-muted)]" role="status">Loading founder profile…</p> : null}
      {state?.error ? <LoadingError message={state.error} onRetry={retry} /> : null}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[22px] font-semibold tracking-[-0.04em] text-[var(--text-primary)]">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[26px] font-semibold leading-tight tracking-[-0.03em] text-[var(--text-primary)] sm:text-[32px]">
              {displayName}
            </div>
            <div className="mt-1 truncate text-[15px] text-[var(--text-muted)]">
              {displayRole}
              {activeProfile.email ? ` · ${activeProfile.email}` : ""}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {state?.data?.hasStartup ? (
            editing ? (
              <>
                <Button className="min-h-11" disabled={saving} onClick={cancelEditing} size="lg" variant="ghost">
                  Cancel
                </Button>
                <Button className="min-h-11" disabled={saving} onClick={() => void handleSave()} size="lg" variant="secondary">
                  {saving ? "Saving…" : "Save"}
                </Button>
              </>
            ) : (
              <Button className="min-h-11" onClick={beginEditing} size="lg" variant="secondary">
                Edit Profile
              </Button>
            )
          ) : null}
          <Link className="inline-flex min-h-11 items-center" href="/app/matches">
            <Button className="min-h-11" size="lg">See Matches</Button>
          </Link>
        </div>
      </div>

      {state?.data?.hasStartup === false ? <StartupRequired /> : null}

      {state?.data?.hasStartup && missingInfo.length > 0 ? (
        <div className="rounded-[12px] border border-amber-500/25 bg-amber-500/10 p-4">
          <div className="text-[13px] font-medium text-[var(--status-warning)]">Recommended fields to complete</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {missingInfo.map((item) => (
              <Badge key={item} size="sm" tone="amber">
                {item}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}

      {state?.data?.hasStartup ? (
        <div className="grid gap-6 xl:grid-cols-2">
          <Panel>
            <PanelBody className="mt-0 grid gap-5">
              <Field>
                <FieldLabel htmlFor="founder-name">Name</FieldLabel>
                {editing && draft ? (
                  <Input
                    className="min-h-11 text-base sm:text-sm"
                    id="founder-name"
                    maxLength={160}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    placeholder="Full name"
                    required
                    value={draft.name}
                  />
                ) : (
                  <button
                    className="group flex min-h-11 w-full items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-left text-[14px] text-[var(--text-primary)]"
                    onClick={beginEditing}
                    type="button"
                  >
                    <span className="truncate">{activeProfile.name || "Not provided"}</span>
                    <Pencil className="size-3.5 shrink-0 text-[var(--text-faint)] opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="founder-role">Role</FieldLabel>
                {editing && draft ? (
                  <Input
                    className="min-h-11 text-base sm:text-sm"
                    id="founder-role"
                    maxLength={160}
                    onChange={(event) => setDraft({ ...draft, role: event.target.value })}
                    placeholder="e.g. Co-Founder & CEO"
                    value={draft.role}
                  />
                ) : (
                  <button
                    className="group flex min-h-11 w-full items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-left text-[14px] text-[var(--text-primary)]"
                    onClick={beginEditing}
                    type="button"
                  >
                    <span className="truncate">{activeProfile.role || "Add your role"}</span>
                    <Pencil className="size-3.5 shrink-0 text-[var(--text-faint)] opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="founder-location">Location</FieldLabel>
                {editing && draft ? (
                  <Input
                    className="min-h-11 text-base sm:text-sm"
                    id="founder-location"
                    maxLength={160}
                    onChange={(event) => setDraft({ ...draft, location: event.target.value })}
                    placeholder="e.g. Bengaluru, India"
                    value={draft.location}
                  />
                ) : (
                  <button
                    className="group flex min-h-11 w-full items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-left text-[14px] text-[var(--text-primary)]"
                    onClick={beginEditing}
                    type="button"
                  >
                    <span className="truncate">{activeProfile.location || "Add city & country"}</span>
                    <Pencil className="size-3.5 shrink-0 text-[var(--text-faint)] opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="founder-linkedin">LinkedIn URL</FieldLabel>
                {editing && draft ? (
                  <Input
                    className="min-h-11 text-base sm:text-sm"
                    id="founder-linkedin"
                    maxLength={500}
                    onChange={(event) => setDraft({ ...draft, linkedInUrl: event.target.value })}
                    placeholder="https://www.linkedin.com/in/your-profile"
                    type="url"
                    value={draft.linkedInUrl}
                  />
                ) : (
                  <div className="flex min-h-11 items-center justify-between gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-[14px] text-[var(--text-primary)]">
                    {activeProfile.linkedInUrl ? (
                      <a
                        className="inline-flex min-h-11 flex-1 items-center gap-1.5 truncate underline"
                        href={activeProfile.linkedInUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <span className="truncate">{activeProfile.linkedInUrl}</span>
                        <ExternalLink className="size-3.5 shrink-0" />
                      </a>
                    ) : (
                      <button
                        className="flex min-h-11 flex-1 items-center justify-between text-left text-[var(--text-muted)]"
                        onClick={beginEditing}
                        type="button"
                      >
                        <span>Add LinkedIn URL</span>
                        <Pencil className="size-3.5 shrink-0 text-[var(--text-faint)]" />
                      </button>
                    )}
                  </div>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="founder-skills">Skills</FieldLabel>
                {editing && draft ? (
                  <Input
                    className="min-h-11 text-base sm:text-sm"
                    id="founder-skills"
                    onChange={(event) => setDraft({ ...draft, skillsText: event.target.value })}
                    placeholder="Comma-separated (e.g. Distributed Systems, B2B GTM, ML)"
                    value={draft.skillsText}
                  />
                ) : activeProfile.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {activeProfile.skills.map((skill) => (
                      <span
                        className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--text-muted)]"
                        key={skill}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <button
                    className="flex min-h-11 w-full items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-left text-[14px] text-[var(--text-muted)]"
                    onClick={beginEditing}
                    type="button"
                  >
                    <span>Add core founder skills</span>
                    <Pencil className="size-3.5 shrink-0 text-[var(--text-faint)]" />
                  </button>
                )}
              </Field>
            </PanelBody>
          </Panel>

          <div className="grid gap-4">
            {(
              [
                { key: "bio", label: "Founder Bio & Background", placeholder: "Your operating background, technical edge, and why you're building this." },
                { key: "domainExpertise", label: "Domain Expertise", placeholder: "Key industry knowledge, proprietary insights, or deep technical context." },
                { key: "experience", label: "Prior Experience", placeholder: "Past startups, engineering/product leadership, or shipped products." },
                { key: "credibility", label: "Credibility & Proof", placeholder: "Patents, revenue milestones, customer wins, or notable backers." },
              ] as const
            ).map((field) => (
              <Panel key={field.key}>
                <PanelBody className="mt-0">
                  <FieldLabel className="text-[11px]" htmlFor={`founder-${field.key}`}>
                    {field.label}
                  </FieldLabel>
                  {editing && draft ? (
                    <Textarea
                      className="mt-3 text-base sm:text-sm"
                      id={`founder-${field.key}`}
                      maxLength={field.key === "bio" ? 2000 : 1000}
                      onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}
                      placeholder={field.placeholder}
                      rows={3}
                      value={draft[field.key]}
                    />
                  ) : (
                    <button
                      className="group mt-3 block w-full rounded-[10px] bg-[var(--surface)] px-4 py-4 text-left text-[14px] leading-7 text-[var(--text-primary)]"
                      onClick={beginEditing}
                      type="button"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className={activeProfile[field.key] ? undefined : "text-[var(--text-muted)]"}>
                          {activeProfile[field.key] || field.placeholder}
                        </span>
                        <Pencil className="mt-1 size-3.5 shrink-0 text-[var(--text-faint)] opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                    </button>
                  )}
                </PanelBody>
              </Panel>
            ))}
          </div>
        </div>
      ) : null}
    </PageShell>
  );
}
