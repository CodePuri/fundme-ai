import { getApplicationDestination } from "@/lib/applications/destinations";
import { isFundmeOperator, parseOperatorAction } from "@/lib/applications/operator";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";

export function GET(request: Request) {
  return applicationRequest(async (actor, db) => {
    if (!isFundmeOperator(actor)) return applicationJson({ error: "Operator access is required." }, 403);
    if (new URL(request.url).searchParams.get("queue") === "cancellations") {
      return applicationResult(await db.rpc("list_fundme_cancellation_exceptions"), "operator_cancellation_queue");
    }
    return applicationResult(await db.rpc("list_application_operator_queue", { p_actor: actor }), "operator_queue");
  });
}

export function POST(request: Request) {
  return applicationRequest(async (actor, db) => {
    if (!isFundmeOperator(actor)) return applicationJson({ error: "Operator access is required." }, 403);
    if (!isApplicationJson(request)) return applicationJson({ error: "Send a JSON request." }, 415);
    const action = parseOperatorAction(await request.json().catch(() => null));
    if (!action) return applicationJson({ error: "Invalid operator action." }, 400);
    const { details, operation, requestId } = action;
    if (operation === "pause" && (!("slug" in details) || typeof details.slug !== "string" || !getApplicationDestination(details.slug))) return applicationJson({ error: "Unknown destination." }, 404);
    return applicationResult(await db.rpc("run_application_operator_action", {
      p_actor: actor, p_request: requestId, p_operation: operation, p_details: details,
    }), "operator_action");
  });
}
