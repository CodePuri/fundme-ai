import { isApplicationUuid, parseApplicationChange, type Application } from "@/lib/applications/contract";
import { getApplicationDestinationForOpportunity } from "@/lib/applications/destinations";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";

import { readPublishedCatalog } from "@/lib/opportunities/catalog-server";
import { findOfficialOpportunity } from "@/lib/opportunities/inventory";
import { assessOpportunity, canPrepareOpportunity, preparePacket } from "@/lib/opportunities/matching";
import { readStartupProfile } from "@/lib/opportunities/server";

type Context = { params: Promise<{ id: string }> };

export function GET(_request: Request, context: Context) {
  return applicationRequest(async (owner, db) => {
    const { id } = await context.params;
    if (!isApplicationUuid(id)) return applicationJson({ error: "Invalid application ID." }, 400);
    const record = await db.rpc("get_funding_application_by_id", { p_owner: owner, p_application_id: id });
    if (record.error) return applicationResult(record, "detail");

    const application: Application | null = record.data;
    if (!application) return applicationJson({ error: "Application not found." }, 404);
    if (application.status === "founder_reported" || application.status === "delivery_verified") {
      return applicationJson({ hasStartup: true, application, destination: null, opportunity: null });
    }
    const catalog = await readPublishedCatalog(db).catch(() => []);
    const opportunity = findOfficialOpportunity(application.opportunity_slug, catalog);
    const destination = getApplicationDestinationForOpportunity(application.opportunity_slug, Date.now(), catalog);
    if (!opportunity || !destination) return applicationJson({ hasStartup: true, application, destination: null, opportunity });

    const { profile, evidence } = await readStartupProfile(db, owner);
    const canPrepare = canPrepareOpportunity(opportunity, profile);
    return applicationJson({
      hasStartup: true,
      application,
      opportunity,
      destination: canPrepare ? destination : null,
      fit: assessOpportunity(opportunity, profile),
      preparation: canPrepare && profile
        ? { ...preparePacket(opportunity, profile, evidence), profileRevision: profile.revision }
        : null,
    });
  });
}

export function POST(request: Request, context: Context) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send application details as JSON." }, 415);

    const { id } = await context.params;
    if (!isApplicationUuid(id)) return applicationJson({ error: "Invalid application ID." }, 400);

    const body = await request.json().catch(() => null);
    const change = parseApplicationChange(body);
    if (!change) return applicationJson({ error: "Check the application, packet version and entered text." }, 400);

    let opportunity: string | null = null;
    let url: string | null = null;
    const catalogVersion = isApplicationUuid(body.catalogVersion) ? body.catalogVersion : null;
    if (change.action === "approve" || change.action === "rebind") {
      const record = await db.rpc("get_funding_application_by_id", { p_owner: owner, p_application_id: id });
      if (record.error) return applicationResult(record, "detail");

      const application: Application | null = record.data;
      if (!application) return applicationJson({ error: "Application not found." }, 404);
      // Older approval versions can only replay through the RPC's exact request-ID check.
      const replay = change.action === "approve" && application.packet_version > change.version
        && application.destination_url === change.destinationUrl;
      if (replay) {
        opportunity = application.opportunity_slug;
        url = change.destinationUrl;
      } else {
        const catalog = await readPublishedCatalog(db);
        const destination = getApplicationDestinationForOpportunity(application.opportunity_slug, Date.now(), catalog);
        const opportunityRecord = findOfficialOpportunity(application.opportunity_slug, catalog);
        if (!destination || !opportunityRecord) return applicationJson({ error: "A current application destination is unavailable." }, 409);
        const { profile } = await readStartupProfile(db, owner);
        if (!canPrepareOpportunity(opportunityRecord, profile)) {
          return applicationJson({ error: "Review your confirmed startup profile and this program’s eligibility." }, 409);
        }
        if (change.action === "approve" && body.eligibilityReviewed !== true) {
          return applicationJson({ error: "Confirm you reviewed the official requirements and the exact packet." }, 400);
        }
        if (change.action === "approve" && body.profileRevision !== profile?.revision) {
          return applicationJson({ error: "Your startup profile changed. Reload the application and review the packet again." }, 409);
        }
        if (destination.url !== change.destinationUrl || !catalogVersion || destination.catalogVersion !== catalogVersion) {
          return applicationJson({ error: "The published filing details changed. Reload the application and review the current source." }, 409);
        }
        opportunity = destination.slug;
        url = destination.url;
      }
    }

    if (change.action === "approve") {
      if (body.profileRevision != null && !isApplicationUuid(body.profileRevision)) {
        return applicationJson({ error: "Reload the application for the current startup profile." }, 400);
      }

      return applicationResult(await db.rpc("approve_catalog_funding_application", {
        p_owner: owner,
        p_application_id: id,
        p_opportunity: opportunity,
        p_destination: url,
        p_version: change.version,
        p_request_id: change.requestId,
        p_content: change.content,
        p_profile_revision: body.profileRevision ?? null,
        p_catalog_version: catalogVersion,
      }), "approve");
    }

    if (change.action === "rebind") {
      return applicationResult(await db.rpc("rebind_catalog_funding_application", {
        p_owner: owner, p_application_id: id, p_opportunity: opportunity, p_destination: url,
        p_version: change.version, p_request_id: change.requestId, p_content: change.content,
        p_catalog_version: catalogVersion,
      }), "rebind");
    }

    return applicationResult(await db.rpc("change_funding_application", {
      p_owner: owner,
      p_application_id: id,
      p_opportunity: opportunity,
      p_destination: url,
      p_version: change.version,
      p_action: change.action,
      p_request_id: change.requestId,
      p_content: change.content,
    }), change.action);
  });
}
