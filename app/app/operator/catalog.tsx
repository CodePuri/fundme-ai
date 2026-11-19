"use client";

import { useState, type FormEvent } from "react";

import { filingRoutes, opportunityIdentity, opportunityKinds, signatoryRequirements, type OfficialOpportunity } from "@/lib/opportunities/inventory";
import { sectors } from "@/lib/opportunities/profile";
import { Button } from "@/components/ui/button";
import { Panel, PanelDescription, PanelTitle } from "@/components/ui/panel";

type CatalogHistory = {
  programKey: string;
  cycleKey: string;
  version: string;
  stale: boolean;
  versions: { id: string; published_at: string; record: OfficialOpportunity; evidence: { excerpt: string } }[];
  audit: { request_id: string; recorded_at: string; actor: string; action: "publish" | "recheck"; details: { outcome?: string; status?: number } }[];
};

const endpoint = "/api/operator/catalog";
const inputClass = "w-full rounded-lg border border-black/20 bg-white p-2";

async function catalogRequest<T>(suffix = "", body?: object): Promise<T> {
  const response = await fetch(endpoint + suffix, body ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  } : { cache: "no-store" });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error ?? "Catalog request failed.");
  return result;
}

export function CatalogOperatorConsole() {
  const [catalog, setCatalog] = useState<OfficialOpportunity[] | null>(null);
  const [selected, setSelected] = useState<OfficialOpportunity | null>(null);
  const [history, setHistory] = useState<CatalogHistory | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editorRevision, setEditorRevision] = useState(0);

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Catalog request failed.");
    } finally {
      setPending(false);
    }
  }

  async function loadCatalog() {
    const { catalog: records } = await catalogRequest<{ catalog: OfficialOpportunity[] }>();
    setCatalog(records);
    return records;
  }

  async function openCycle(slug: string, records: OfficialOpportunity[]) {
    const current = records.find((record) => opportunityIdentity(record).slug === slug) ?? null;
    const details = current ? await catalogRequest<CatalogHistory>(`?slug=${encodeURIComponent(slug)}`) : null;
    if (current && current.catalogVersion !== details?.version) throw new Error("The cycle changed during loading. Reload the catalog.");
    setSelected(current);
    setHistory(details);
    setEditorRevision((value) => value + 1);
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const slug = selected?.slug ?? String(form.get("slug"));
    const cycle = selected ? opportunityIdentity(selected).slug : slug;
    const list = (key: string) => String(form.get(key) ?? "").split("\n").map((item) => item.trim()).filter(Boolean);
    const checkedAt = String(form.get("checkedAt") ?? "");
    const publication = {
      ...Object.fromEntries(form),
      slug,
      programKey: history?.programKey ?? form.get("programKey"),
      cycleKey: history?.cycleKey ?? form.get("cycleKey"),
      checkedAt,
      verified: form.get("verified") === "on",
      cities: list("cities"),
      niches: form.getAll("niches"),
      additionalSources: list("additionalSources"),
      applicantGeographies: list("applicantGeographies"),
      delivery: {
        delegatedAutomation: "unknown",
        signatoryRequirement: form.get("signatoryRequirement"),
        evidence: form.get("deliveryEvidence"),
      },
    };

    await run(async () => {
      await catalogRequest("", {
        action: "publish", requestId: crypto.randomUUID(), slug: cycle,
        version: history?.version ?? null, publication,
      });
      await openCycle(cycle, await loadCatalog());
      setMessage("Published the verified cycle version.");
    });
  }

  async function recheck() {
    if (!selected || !history) return;
    const slug = opportunityIdentity(selected).slug;
    await run(async () => {
      const result = await catalogRequest<{ ok: boolean; status?: number }>("", {
        action: "recheck", requestId: crypto.randomUUID(), slug, version: history.version,
      });
      await openCycle(slug, await loadCatalog());
      setMessage(result.ok ? "Source recorded for review. The publication and eligibility date are unchanged."
        : "Source check failed. The published cycle is flagged as unverified.");
    });
  }

  return (
    <Panel>
      <PanelTitle>Opportunity catalog</PanelTitle>
      <PanelDescription>Review official application terms and publish dated updates. Rechecks record source results for review.</PanelDescription>
      {catalog === null ? <Button className="mt-4" disabled={pending} onClick={() => void run(async () => { await loadCatalog(); })}>Load catalog</Button> : (
        <>
          <label className="mt-4 grid gap-1 text-sm font-medium" htmlFor="catalog-cycle">Published cycle</label>
          <select id="catalog-cycle" className={inputClass} disabled={pending}
            value={selected ? opportunityIdentity(selected).slug : ""}
            onChange={(event) => {
              const slug = event.target.value;
              void run(() => openCycle(slug, catalog));
            }}>
            <option value="">Add a reviewed cycle</option>
            {catalog.map((record) => {
              const { slug } = opportunityIdentity(record);
              return <option key={slug} value={slug}>{record.name} · {slug}{record.stale ? " · unverified" : ""}</option>;
            })}
          </select>
          {selected && (
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <Button type="button" disabled={pending} variant="secondary" onClick={() => void recheck()}>Recheck official source</Button>
              <a className="text-sm underline" href={selected.sourceUrl} target="_blank" rel="noreferrer">Open official evidence</a>
            </div>
          )}
          {history && (
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer font-medium">Recent version and audit history</summary>
              <ul className="mt-2 space-y-2">
                {history.versions.map((version) => (
                  <li key={version.id}>
                    <time dateTime={version.published_at}>{new Date(version.published_at).toLocaleString("en-IN")}</time>
                    {" · "}{version.record.intake.status} · <a className="underline" href={version.record.sourceUrl} target="_blank" rel="noreferrer">Official source</a>
                    <p>{version.evidence.excerpt}</p>
                  </li>
                ))}
              </ul>
              <ul className="mt-3 space-y-1">
                {history.audit.map((event) => (
                  <li key={event.request_id}>
                    <time dateTime={event.recorded_at}>{new Date(event.recorded_at).toLocaleString("en-IN")}</time>
                    {" · "}{event.action}{event.details.outcome ? ` · ${event.details.outcome.replaceAll("_", " ")}` : ""}
                    {event.details.status ? ` · HTTP ${event.details.status}` : ""} · {event.actor}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <form key={editorRevision} onSubmit={(event) => void publish(event)} className="mt-5">
            <fieldset disabled={pending} className="grid gap-3 text-sm sm:grid-cols-2">
              <legend className="mb-3 font-semibold">{selected ? "Review a new version" : "Add a separately documented program cycle"}</legend>
              <label className="grid gap-1">Filing identifier<input className={inputClass} name="slug" defaultValue={selected?.slug} readOnly={Boolean(selected)} maxLength={120} required /></label>
              <label className="grid gap-1">Canonical program key<input className={inputClass} name="programKey" defaultValue={history?.programKey} readOnly={Boolean(history)} list="catalog-program-keys" maxLength={120} required /></label>
              <datalist id="catalog-program-keys">
                {[...new Set(catalog.flatMap((entry) => entry.catalogProgramKey ?? []))].map((slug) => <option key={slug} value={slug} />)}
              </datalist>
              <label className="grid gap-1">Official cycle key<input className={inputClass} name="cycleKey" defaultValue={history?.cycleKey} readOnly={Boolean(history)} maxLength={120} required /></label>
              <label className="grid gap-1">Name<input className={inputClass} name="name" defaultValue={selected?.name} maxLength={160} required /></label>
              <label className="grid gap-1">Type<select name="kind" className={inputClass} defaultValue={selected?.kind ?? "grant"}>
                {opportunityKinds.map((kind) => <option key={kind}>{kind}</option>)}
              </select></label>
              <label className="grid gap-1">Intake status<select name="status" className={inputClass} defaultValue={selected?.intake.status ?? "unknown"}>
                <option value="unknown">Unknown</option><option value="open">Open</option><option value="closed">Closed</option>
              </select></label>
              <label className="grid gap-1">Location<input className={inputClass} name="location" defaultValue={selected?.location} maxLength={300} required /></label>
              <label className="grid gap-1">Startup stage<input className={inputClass} name="stage" defaultValue={selected?.stage} maxLength={300} required /></label>
              <label className="grid gap-1">Official source URL<input className={inputClass} name="sourceUrl" type="url" defaultValue={selected?.sourceUrl} maxLength={2000} required /></label>
              <label className="grid gap-1">Filing route<select name="route" className={inputClass} defaultValue={selected?.intake.route ?? "web_portal"}>
                {filingRoutes.map((route) => <option key={route} value={route}>{route.replaceAll("_", " ")}</option>)}
              </select></label>
              <label className="grid gap-1">Filing URL<input className={inputClass} name="destinationUrl" type="url" defaultValue={selected?.intake.url ?? ""} maxLength={2000} /></label>
              <label className="grid gap-1">Evidence reviewed at (UTC ISO timestamp)
                <input name="checkedAt" className={inputClass} placeholder={new Date().toISOString()} required />
              </label>
              <label className="grid gap-1">Official deadline date (IST)<input className={inputClass} type="date" name="deadlineDate" defaultValue={selected?.intake.deadlineDate} /></label>
              <label className="grid gap-1">Recheck before (ISO timestamp)<input className={inputClass} name="recheckBy" defaultValue={selected?.intake.recheckBy} /></label>
              <label className="grid gap-1">Applicant geographies (one per line)<textarea name="applicantGeographies" className={inputClass} defaultValue={selected?.applicantGeographies?.join("\n")} /></label>
              <label className="grid gap-1">Cities (one per line)<textarea name="cities" className={inputClass} defaultValue={selected?.cityTags?.join("\n")} /></label>
              <label className="grid gap-1">Supporting URLs (one per line)<textarea name="additionalSources" className={inputClass} defaultValue={selected?.additionalSourceUrls.join("\n")} /></label>
              <label className="grid gap-1">Niches<select name="niches" className={inputClass} multiple defaultValue={selected?.nicheTags ?? []}>
                {Object.entries(sectors).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select></label>
              <label className="grid gap-1 sm:col-span-2">Eligibility summary<textarea name="eligibility" className={inputClass} defaultValue={selected?.eligibility} required maxLength={3000} /></label>
              <label className="grid gap-1 sm:col-span-2">Application window summary<textarea name="window" className={inputClass} defaultValue={selected?.intake.window} required maxLength={1000} /></label>
              <label className="grid gap-1">Official signing requirements
                <select name="signatoryRequirement" className={inputClass} defaultValue={selected?.delivery.signatoryRequirement ?? "unknown"}>
                  {Object.entries(signatoryRequirements).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 sm:col-span-2">Reviewed filing instructions and signing evidence
                <textarea name="deliveryEvidence" className={inputClass} defaultValue={selected?.delivery.evidence} maxLength={3000} />
                <span className="text-xs">To withdraw the signing requirement, select Unverified and clear the previous note.</span>
              </label>
              <label className="grid gap-1 sm:col-span-2">Official evidence excerpt identifying the cycle and current terms<textarea name="excerpt" className={inputClass} required minLength={20} maxLength={4000} /></label>
              <label className="flex items-start gap-2 sm:col-span-2">
                <input className="mt-1" name="verified" type="checkbox" required />
                I reviewed the official source and confirmed this application cycle, filing route, eligibility, dates and signing requirements.
              </label>
              <Button type="submit" className="w-fit">Publish reviewed version</Button>
            </fieldset>
          </form>
        </>
      )}
      {error && <p className="mt-3 text-sm" role="alert">{error}</p>}
      {message && <p className="mt-3 text-sm" role="status">{message}</p>}
    </Panel>
  );
}
