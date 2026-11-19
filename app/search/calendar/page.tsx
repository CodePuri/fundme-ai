import Link from "next/link";
import { SearchShell } from "@/components/startup-programs/search-shell";
import { loadPublicCatalog } from "@/lib/opportunities/catalog-server";
import { calendarOpportunities } from "@/lib/opportunities/calendar";
import { sectors } from "@/lib/opportunities/profile";

export const metadata = { title: "Opportunity deadline calendar | FundMe" };
export const dynamic = "force-dynamic";

export default async function CalendarPage({ searchParams }: {
  searchParams: Promise<{ city?: string; niche?: string }>;
}) {
  const params = await searchParams;
  const city = typeof params.city === "string" && params.city.length <= 80 ? params.city.trim() : "";
  const niche = typeof params.niche === "string" && Object.hasOwn(sectors, params.niche) ? params.niche : "";
  const { catalog, asOf } = await loadPublicCatalog();
  const rows = calendarOpportunities(catalog ?? [], city, niche, asOf);

  return (
    <SearchShell headerContent={null}>
      <Link href="/search" className="text-sm font-medium underline">Browse all opportunities</Link>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">Opportunity deadline calendar</h1>
      <p className="mt-3 text-sm text-[var(--text-secondary)]">Browse published deadlines. Choose a city or niche to narrow the calendar.</p>
      <form className="my-6 flex flex-wrap items-end gap-4" method="get">
        <label className="grid gap-1 text-sm font-medium">
          City
          <input name="city" maxLength={80} defaultValue={city} placeholder="All cities" className="rounded-lg border border-black/20 bg-white p-2" />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Niche
          <select name="niche" defaultValue={niche} className="rounded-lg border border-black/20 bg-white p-2">
            <option value="">All niches</option>
            {Object.entries(sectors).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <button className="min-h-10 rounded-full bg-[#171513] px-5 text-sm font-semibold text-white">Show deadlines</button>
      </form>
      {catalog === null ? <p role="status">The deadline calendar is temporarily unavailable.</p> : rows.length === 0 ? (
        <p>No verified upcoming deadlines match these filters.</p>
      ) : (
        <ul className="grid gap-4">
          {rows.map(({ slug, name, deadline, sourceUrl, window, url }) => (
            <li key={slug} className="editorial-panel rounded-2xl p-5">
              <time dateTime={deadline} className="text-sm font-semibold">
                {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(deadline))}
              </time>
              <h2 className="mt-2 text-xl font-semibold">{name}</h2>
              <p className="mt-2 text-sm">{window}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm font-medium">
                <a href={sourceUrl} rel="noreferrer" target="_blank" className="underline">Official deadline source</a>
                {url && <a href={url} rel="noreferrer" target="_blank" className="underline">Official application</a>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SearchShell>
  );
}
