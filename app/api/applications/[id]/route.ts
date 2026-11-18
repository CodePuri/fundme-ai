import { isApplicationUuid, parseApplicationChange } from "@/lib/applications/contract";
import { getApplicationDestination } from "@/lib/applications/destinations";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send application details as JSON." }, 415);

    const { id } = await context.params;
    if (!isApplicationUuid(id)) return applicationJson({ error: "Invalid application ID." }, 400);

    const change = parseApplicationChange(await request.json().catch(() => null));
    if (!change) return applicationJson({ error: "Check the application, packet version and entered text." }, 400);

    const destination = getApplicationDestination(change.workflowSlug);
    if (!destination) return applicationJson({ error: "Application tracking is unavailable for this program." }, 404);

    return applicationResult(await db.rpc("change_funding_application", {
      p_owner: owner,
      p_application_id: id,
      p_opportunity: destination.slug,
      p_destination: destination.url,
      p_version: change.version,
      p_action: change.action,
      p_request_id: change.requestId,
      p_content: change.content,
    }), change.action);
  });
}
