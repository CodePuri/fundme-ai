import { isApplicationUuid, parseApplicationChange, type Application } from "@/lib/applications/contract";
import { getApplicationDestinationForOpportunity } from "@/lib/applications/destinations";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";

type Context = { params: Promise<{ id: string }> };

export function GET(_request: Request, context: Context) {
  return applicationRequest(async (owner, db) => {
    const { id } = await context.params;
    if (!isApplicationUuid(id)) return applicationJson({ error: "Invalid application ID." }, 400);
    const record = await db.rpc("get_funding_application_by_id", { p_owner: owner, p_application_id: id });
    if (record.error) return applicationResult(record, "detail");

    const application: Application | null = record.data;
    if (!application) return applicationJson({ error: "Application not found." }, 404);
    return applicationJson({ hasStartup: true, application, destination: getApplicationDestinationForOpportunity(application.opportunity_slug) });
  });
}

export function POST(request: Request, context: Context) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send application details as JSON." }, 415);

    const { id } = await context.params;
    if (!isApplicationUuid(id)) return applicationJson({ error: "Invalid application ID." }, 400);

    const change = parseApplicationChange(await request.json().catch(() => null));
    if (!change) return applicationJson({ error: "Check the application, packet version and entered text." }, 400);

    let opportunity: string | null = null;
    let url: string | null = null;
    if (change.action === "approve" || change.action === "rebind") {
      const record = await db.rpc("get_funding_application_by_id", { p_owner: owner, p_application_id: id });
      if (record.error) return applicationResult(record, "detail");

      const application: Application | null = record.data;
      if (!application) return applicationJson({ error: "Application not found." }, 404);
      const destination = getApplicationDestinationForOpportunity(application.opportunity_slug);
      if (!destination) return applicationJson({ error: "A current application destination is unavailable." }, 409);
      if (destination.url !== change.destinationUrl) {
        return applicationJson({ error: "The filing destination changed. Reload the application and review the current route." }, 409);
      }
      opportunity = destination.slug;
      url = destination.url;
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
