import { createHash } from "node:crypto";
import { isApplicationUuid, isWorkflowSlug } from "@/lib/applications/contract";
import { isFundmeOperator } from "@/lib/applications/operator";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";
import { fetchPublicSource } from "@/lib/ingestion/public-source";
import { readPublishedCatalog } from "@/lib/opportunities/catalog-server";
import { findOfficialOpportunity, opportunityIdentity } from "@/lib/opportunities/inventory";
import { parseCatalogPublication } from "@/lib/opportunities/publication";

export function GET(request: Request) {
  return applicationRequest(async (actor, db) => {
    if (!isFundmeOperator(actor)) return applicationJson({ error: "Operator access is required." }, 403);
    const slug = new URL(request.url).searchParams.get("slug");
    if (slug === null) return applicationJson({ catalog: await readPublishedCatalog(db) });
    if (!isWorkflowSlug(slug)) return applicationJson({ error: "Invalid catalog cycle." }, 400);
    return applicationResult(await db.rpc("read_fundme_opportunity_history", { p_slug: slug }), "catalog_history");
  });
}

export function POST(request: Request) {
  return applicationRequest(async (actor, db) => {
    if (!isFundmeOperator(actor)) return applicationJson({ error: "Operator access is required." }, 403);
    if (!isApplicationJson(request)) return applicationJson({ error: "Send a JSON catalog request." }, 415);
    const body = await request.json().catch(() => null);
    if (!isApplicationUuid(body?.requestId) || !isWorkflowSlug(body.slug)
      || (body.version !== null && !isApplicationUuid(body.version))) {
      return applicationJson({ error: "Invalid catalog request or version." }, 400);
    }

    const args = { p_actor: actor, p_request: body.requestId, p_slug: body.slug, p_expected: body.version };
    if (body.action === "publish") {
      const publication = parseCatalogPublication(body.publication, Date.now(), { requireDelivery: body.version !== null });
      if (!publication) return applicationJson({ error: "Review the official evidence, cycle, dates, filing links and signing requirements before publishing." }, 400);
      const { record, evidence } = publication;
      if (opportunityIdentity(record).slug !== body.slug) {
        return applicationJson({ error: "Use the canonical identifier of the reviewed cycle." }, 400);
      }
      return applicationResult(await db.rpc("publish_fundme_opportunity", {
        ...args, p_record: record, p_evidence: evidence,
      }), "catalog_publish");
    }
    if (body.action !== "recheck" || body.version === null) return applicationJson({ error: "Choose a published version to recheck." }, 400);

    const opportunity = findOfficialOpportunity(body.slug, await readPublishedCatalog(db));
    if (!opportunity || opportunityIdentity(opportunity).slug !== body.slug || opportunity.catalogVersion !== body.version) {
      return applicationJson({ error: "The catalog changed. Reload the current cycle to recheck." }, 409);
    }
    const sourceUrl = opportunity.sourceUrl;
    let observation;
    try {
      const response = await fetchPublicSource(sourceUrl);
      const supported = /^(?:text\/(?:html|plain)|application\/(?:xhtml\+xml|pdf))(?:;|$)/i.test(response.contentType);
      const ok = response.status === 200 && supported && response.body.length > 0;
      observation = {
        ok, sourceUrl, finalUrl: response.url, status: response.status,
        outcome: ok ? "candidate" : response.status === 200 ? "unsupported_source" : "http_error",
        hash: ok ? createHash("sha256").update(response.body).digest("hex") : null,
      };
    } catch {
      observation = { ok: false, sourceUrl, outcome: "fetch_error" };
    }
    return applicationResult(await db.rpc("recheck_fundme_opportunity", { ...args, p_observation: observation }), "catalog_recheck");
  });
}
