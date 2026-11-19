"use client";

import Link from "next/link";
import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { opportunityIdentity, type OfficialOpportunity } from "@/lib/opportunities/inventory";
import {
  buildStartupProgramFiltersFromParams,
  buildStartupProgramSearchHref,
  defaultStartupProgramFilters,
  filterOpportunityDirectory,
  type StartupProgramFilters,
} from "@/lib/startup-programs";
import { cn } from "@/lib/utils";

import { FiltersBar } from "./filters-bar";
import { OpportunityEvidence } from "./opportunity-evidence";
import { StartupProgramRow } from "./startup-program-row";

type ProgramsBrowserMode = "public" | "app";

function updateSearchParam(
  searchParams: URLSearchParams,
  key: keyof StartupProgramFilters,
  value: string,
) {
  const next = new URLSearchParams(searchParams.toString());

  if (value) {
    next.set(key, value);
  } else {
    next.delete(key);
  }

  return next;
}

export function StartupProgramsPage({
  mode,
  title,
  description,
  catalog,
  asOf,
}: {
  mode: ProgramsBrowserMode;
  title: string;
  description: string;
  catalog: OfficialOpportunity[] | null;
  asOf: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(
    () => buildStartupProgramFiltersFromParams(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );
  const basePath = mode === "public" ? "/search" : "/explore";
  const { auditedResults, results } = useMemo(() => filterOpportunityDirectory(filters, asOf, catalog ?? []), [filters, asOf, catalog]);
  const activeFiltersCount = useMemo(
    () =>
      Object.entries(filters).reduce((count, [key, value]) => {
        if (key === "q") return count;
        return value ? count + 1 : count;
      }, 0),
    [filters],
  );

  return (
    <div className="space-y-8">
      {catalog === null && <p role="status">Official opportunity updates are temporarily unavailable.</p>}
      <div>
        <h1
          className={cn(
            "mt-3 font-semibold leading-none tracking-[-0.04em]",
            mode === "public" && "text-[34px] text-[#111111] sm:text-[40px]",
            mode === "app" && "text-[38px] text-[var(--text-primary)]",
          )}
        >
          {title}
        </h1>
        <p
          className={cn(
            "mt-4 max-w-[820px] text-[14px] leading-7",
            mode === "public" && "text-[#6d665e]",
            mode === "app" && "text-[var(--text-muted)]",
          )}
        >
          {description}
        </p>
      </div>

      <div
        className={cn(
          "overflow-hidden rounded-[28px] border",
          mode === "public" && "editorial-panel border-black/8",
          mode === "app" && "border-[var(--border)] bg-[var(--bg)]",
        )}
      >
        <FiltersBar
          filters={filters}
          mode={mode}
          onChange={(key, value) => {
            const next = updateSearchParam(new URLSearchParams(searchParams.toString()), key, value);
            const href = next.toString() ? `${basePath}?${next.toString()}` : basePath;
            router.replace(href, { scroll: false });
          }}
        />

        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 text-[12px]",
            mode === "public" && "border-black/8 text-[#8d8578]",
            mode === "app" && "border-[var(--border)] text-[var(--text-muted)]",
          )}
        >
          <div>
            {auditedResults.length} audited opportunities · {results.length} other listings
            {filters.q ? (
              <span className={cn("ml-2", mode === "public" ? "text-[#2f2a24]" : "text-[var(--text-primary)]")}>
                for “{filters.q}”
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <span>
              {activeFiltersCount > 0 ? `${activeFiltersCount} filters active` : "Audited opportunities first"}
            </span>
            {activeFiltersCount > 0 ? (
              <button
                className={cn(
                  "transition-colors",
                  mode === "public" && "text-[#111111] hover:text-[#ff6b3d]",
                  mode === "app" && "text-[var(--text-primary)] hover:text-[var(--button-primary-bg)]",
                )}
                onClick={() =>
                  router.replace(buildStartupProgramSearchHref(defaultStartupProgramFilters, basePath), {
                    scroll: false,
                  })
                }
                type="button"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </div>

        {auditedResults.length > 0 ? (
          <ul className="grid gap-px border-b border-black/8 md:grid-cols-2">
            {auditedResults.map((opportunity) => (
              <li className="border-b border-black/8 p-5" key={opportunity.slug}>
                <h2 className="mb-2 text-base font-semibold">{opportunity.name}</h2>
                <p className="mb-3 text-xs capitalize">{opportunity.kind.replaceAll("_", " ")} · {opportunity.location} · {opportunity.stage}</p>
                <OpportunityEvidence opportunity={opportunity} />
                <Link className="mt-4 inline-flex min-h-10 items-center rounded-full border border-current px-4 text-sm font-medium" href={`/app/workspace/${opportunityIdentity(opportunity).workflowSlug}`}>
                  Review fit and filing options
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {results.length > 0 ? <div
          className={cn(
            "hidden grid-cols-[2.2fr_1.1fr_0.95fr_1.15fr_1.8fr_220px] gap-4 border-b px-4 py-3 text-[11px] font-medium uppercase tracking-[0.12em] xl:grid",
            mode === "public" && "border-black/8 text-[#8d8578]",
            mode === "app" && "border-[var(--border)] text-[var(--text-faint)]",
          )}
        >
          <div>Program</div>
          <div>Geography</div>
          <div>Checks</div>
          <div>Stages</div>
          <div>Investment thesis</div>
          <div className="text-right">Source</div>
        </div> : null}

        {results.length === 0 && auditedResults.length === 0 ? (
          <div className="px-4 py-16 text-center">
            <div
              className={cn(
                "text-[16px] font-medium",
                mode === "public" && "text-[#111111]",
                mode === "app" && "text-[var(--text-primary)]",
              )}
            >
              No programs match your current query.
            </div>
            <div
              className={cn(
                "mt-2 text-[13px]",
                mode === "public" && "text-[#6d665e]",
                mode === "app" && "text-[var(--text-muted)]",
              )}
            >
              Clear a filter or broaden the search to see more startup programs.
            </div>
          </div>
        ) : (
          results.map((program) => (
            <StartupProgramRow
              key={program.id}
              mode={mode}
              program={program}
            />
          ))
        )}
      </div>
    </div>
  );
}
