import { isApplicationUuid } from "@/lib/applications/contract";
import { readPublishedCatalog } from "@/lib/opportunities/catalog-server";
import { findOfficialOpportunity, opportunityIdentity } from "@/lib/opportunities/inventory";
import { isFundmeOperator, parseOperatorAction } from "@/lib/applications/operator";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";

export function GET(request: Request) {
  return applicationRequest(async (actor, db) => {
    if (!isFundmeOperator(actor)) return applicationJson({ error: "Operator access is required." }, 403);
    const params = new URL(request.url).searchParams;
    if (params.get("queue") === "cancellations") {
      return applicationResult(await db.list_fundme_cancellation_exceptions(), "operator_cancellation_queue");
    }
    const afterAt = params.get("afterAt");
    const afterId = params.get("afterId");
    // Keep the database timestamp verbatim so the cursor preserves microseconds.
    if ((afterAt !== null || afterId !== null) && (!afterAt
      || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,6})?(Z|[+-](?:0\d|1[0-5]):[0-5]\d)$/.test(afterAt)
      || new Date(`${afterAt.slice(0, 10)}T00:00:00Z`).toJSON()?.slice(0, 10) !== afterAt.slice(0, 10)
      || afterAt.startsWith("0000-") || !isApplicationUuid(afterId))) {
      return applicationJson({ error: "Invalid receipt queue cursor." }, 400);
    }
    const result = await db.list_application_operator_queue({ p_actor: actor, p_after_at: afterAt, p_after_id: afterId });
    if (result.error) return applicationResult(result, "operator_queue");
    if (!result.data) return applicationJson({ error: "Application tracking is temporarily unavailable." }, 503);
    const rows = result.data.slice(0, 100);
    const last = rows.at(-1);
    const next = last && result.data.length > rows.length ? { afterAt: last.updated_at, afterId: last.id } : null;
    return applicationJson({ rows, next });
  });
}

export function POST(request: Request) {
  return applicationRequest(async (actor, db) => {
    if (!isFundmeOperator(actor)) return applicationJson({ error: "Operator access is required." }, 403);
    if (!isApplicationJson(request)) return applicationJson({ error: "Send a JSON request." }, 415);
    const action = parseOperatorAction(await request.json().catch(() => null));
    if (!action) return applicationJson({ error: "Invalid operator action." }, 400);
    const { details, operation, requestId } = action;
    if (operation === "pause") {
      const opportunity = "slug" in details && typeof details.slug === "string"
        ? findOfficialOpportunity(details.slug, await readPublishedCatalog(db)) : null;
      if (!opportunity || !("slug" in details) || opportunityIdentity(opportunity).slug !== details.slug) {
        return applicationJson({ error: "Unknown destination." }, 404);
      }
    }
    return applicationResult(await db.run_application_operator_action({
      p_actor: actor, p_request: requestId, p_operation: operation, p_details: details,
    }), "operator_action");
  });
}
