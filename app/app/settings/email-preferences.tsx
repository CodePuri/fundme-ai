"use client";

import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel, PanelBody, PanelDescription, PanelHeader, PanelTitle } from "@/components/ui/panel";
import { deadlineChoices, parseEmailPreferences, type EmailPreferences } from "@/lib/email/preferences";
import { sectors } from "@/lib/opportunities/profile";

async function readSnapshot(response: Response) {
  const body = await response.json();
  const prefs = parseEmailPreferences(body);
  if (!response.ok || !prefs) throw new Error("Preferences unavailable.");
  const { recipientRevision, revision } = body as Record<string, unknown>;
  if ((recipientRevision !== null && typeof recipientRevision !== "string") || (revision !== null && typeof revision !== "string")) {
    throw new Error("Preference revision unavailable.");
  }
  return { ...prefs, recipientRevision, revision };
}

export function EmailPreferencesSettings() {
  const [prefs, setPrefs] = useState<Awaited<ReturnType<typeof readSnapshot>> | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        setPrefs(await readSnapshot(await fetch("/api/email/preferences", { signal: controller.signal })));
      } catch {
        if (!controller.signal.aborted) setMessage("Email preferences are temporarily unavailable.");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/email/preferences", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(prefs),
      });
      if (response.status === 409) {
        setPrefs(null);
        try {
          const { error } = await response.json();
          setPrefs(await readSnapshot(await fetch("/api/email/preferences")));
          setMessage(error);
        } catch {
          setMessage("Email preferences changed. Reload settings to view the current values.");
        }
        return;
      }
      setPrefs(await readSnapshot(response));
      setMessage("Preferences saved.");
    } catch {
      setMessage("Could not save your preferences. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHeader className="block">
        <PanelTitle>Email preferences</PanelTitle>
        <PanelDescription>Personalized updates use your confirmed startup profile.</PanelDescription>
      </PanelHeader>
      <PanelBody>
        {prefs && (
          <form onSubmit={save}>
            <fieldset disabled={busy} className="grid gap-4">
              <label className="grid gap-1 text-sm">
                Preferred city
                <Input value={prefs.city} maxLength={80} onChange={(event) => setPrefs({ ...prefs, city: event.target.value })} />
              </label>
              <label className="grid gap-1 text-sm">
                Niche
                <select className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-2" value={prefs.niche}
                  onChange={(event) => setPrefs({ ...prefs, niche: event.target.value })}>
                  <option value="">Use startup profile</option>
                  {Object.entries(sectors).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Deadline notice
                <select className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-2" value={prefs.deadlineDays}
                  onChange={(event) => setPrefs({ ...prefs, deadlineDays: Number(event.target.value) })}>
                  {deadlineChoices.map((days) => <option key={days} value={days}>Within {days} days</option>)}
                </select>
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" disabled={!prefs.recipientRevision} checked={prefs.alerts} onChange={(event) => setPrefs({ ...prefs, alerts: event.target.checked })} />
                Email me about new opportunities and upcoming deadlines.
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" disabled={!prefs.recipientRevision} checked={prefs.newsletter} onChange={(event) => setPrefs({ ...prefs, newsletter: event.target.checked })} />
                I consent to receive FundMe’s weekly opportunity digest. I can unsubscribe anytime.
              </label>
              {!prefs.recipientRevision && <p className="text-sm">Verify your primary email to receive updates.</p>}
              <Button type="submit" className="justify-self-start">{busy ? "Saving…" : "Save email preferences"}</Button>
            </fieldset>
          </form>
        )}
        <p role="status" className="mt-2 text-sm">{message || (!prefs ? "Loading email preferences…" : "")}</p>
      </PanelBody>
    </Panel>
  );
}
