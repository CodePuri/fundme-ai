import Link from "next/link";
import { Suspense } from "react";
import { type Metadata } from "next";

export const metadata: Metadata = {
  title: "Explore Startup Programs | Fundme",
  description: "Search and filter top startup accelerators, grants, cloud credits, and fellowships. Review sourced application windows and prepare your application packet.",
};

import { loadPublicCatalog } from "@/lib/opportunities/catalog-server";
import { PublicAuthController } from "@/components/public/public-auth-controller";
import { SearchShell } from "@/components/startup-programs/search-shell";
import { StartupProgramsPage } from "@/components/startup-programs/startup-programs-page";
import { StartupProgramsSearchBar } from "@/components/startup-programs/startup-programs-search-bar";

export const dynamic = "force-dynamic";

export default async function SearchPage() {
  const { catalog, asOf } = await loadPublicCatalog();
  return (
    <>
      <SearchShell
        headerContent={
          <Suspense
            fallback={
              <div className="mx-auto h-[58px] w-full max-w-[920px] rounded-full border border-black/8 bg-white shadow-[0_18px_40px_rgba(17,17,17,0.06)]" />
            }
          >
            <StartupProgramsSearchBar catalog={catalog ?? []} className="mx-auto w-full max-w-[920px]" />
          </Suspense>
        }
      >
        
        <section aria-label="Personalized opportunity matching" className="mb-6 rounded-[22px] border border-orange-200/80 bg-orange-50 p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-[var(--foreground)] sm:text-xl">Check which opportunities fit your startup</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">Browse official sources below or use your confirmed startup details to review potential matches.</p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Link href="/app/matches" className="inline-flex min-h-10 items-center rounded-full bg-[#171513] px-5 text-sm font-semibold text-white">Find my matches</Link>
            <Link href="/search/calendar" className="text-sm font-semibold underline">Deadline calendar</Link>
            <Link href="/assessment" className="text-sm font-semibold underline">Start a free assessment</Link>
          </div>
        </section>
        <Suspense
          fallback={
            <div className="editorial-panel rounded-[24px] px-4 py-10 text-sm text-[#6d665e]">
              Loading startup programs…
            </div>
          }
        >
          <StartupProgramsPage
            asOf={asOf}
            catalog={catalog}
            description="Explore accelerators, grants, fellowships, cloud credits, and founder programs."
            mode="public"
            title="Find startup programs worth applying to"
          />
        </Suspense>
      </SearchShell>
      <Suspense fallback={null}>
        <PublicAuthController
          fallbackIntent={{
            action: "browse",
            destination: "/assessment",
          }}
        />
      </Suspense>
    </>
  );
}
