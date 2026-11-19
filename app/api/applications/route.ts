import { isWorkflowSlug } from "@/lib/applications/contract";
import { getApplicationDestination } from "@/lib/applications/destinations";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";
import { readPublishedCatalog } from "@/lib/opportunities/catalog-server";
import { findOfficialOpportunity, opportunityIdentity } from "@/lib/opportunities/inventory";
import { assessOpportunity, canPrepareOpportunity, preparePacket } from "@/lib/opportunities/matching";
import { readStartupProfile } from "@/lib/opportunities/server";

export function GET(request: Request) {
  return applicationRequest(async (owner, db) => {
    const workflowSlug = new URL(request.url).searchParams.get("workflow");
    if (workflowSlug === null) {
      return applicationResult(await db.rpc("list_funding_applications", { p_owner: owner }), "list");
    }

    if (!isWorkflowSlug(workflowSlug)) return applicationJson({ error: "Invalid opportunity." }, 400);
    const catalog = await readPublishedCatalog(db);
    const opportunity = findOfficialOpportunity(workflowSlug, catalog);
    if (!opportunity) return applicationJson({ error: "This opportunity has no audited route." }, 404);

    const [startup, application] = await Promise.all([
      readStartupProfile(db, owner),
      db.rpc("get_funding_application", { p_owner: owner, p_opportunity: opportunityIdentity(opportunity).slug }),
    ]);

    if (application.error) return applicationResult(application, "detail");
    const destination = getApplicationDestination(workflowSlug, Date.now(), catalog);
    const canPrepare = destination && canPrepareOpportunity(opportunity, startup.profile);
    const preparation = canPrepare && startup.profile
      && application.data?.status !== "founder_reported" && application.data?.status !== "delivery_verified"
      ? { ...preparePacket(opportunity, startup.profile, startup.evidence), profileRevision: startup.profile.revision }
      : null;

    return applicationJson({
      hasStartup: startup.hasStartup,
      application: application.data,
      opportunity,
      destination: canPrepare ? destination : null,
      fit: assessOpportunity(opportunity, startup.profile),
      preparation,
    });
  });
}

export function POST(request: Request) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send application details as JSON." }, 415);

    const body = await request.json().catch(() => null);
    if (!isWorkflowSlug(body?.workflowSlug)) return applicationJson({ error: "Invalid opportunity." }, 400);

    const catalog = await readPublishedCatalog(db);
    const opportunity = findOfficialOpportunity(body.workflowSlug, catalog);
    const destination = getApplicationDestination(body.workflowSlug, Date.now(), catalog);
    if (!opportunity || !destination) return applicationJson({ error: "A current application route is unavailable." }, 409);
    const { profile } = await readStartupProfile(db, owner);
    if (!canPrepareOpportunity(opportunity, profile)) {
      return applicationJson({ error: "Review your confirmed startup profile and this program’s eligibility." }, 409);
    }

    return applicationResult(await db.rpc("create_catalog_funding_application", {
      p_owner: owner,
      p_opportunity: destination.slug,
      p_name: destination.name,
      p_workflow: destination.workflowSlug,
      p_destination: destination.url,
      p_catalog_version: destination.catalogVersion,
    }), "create");
  });
}
