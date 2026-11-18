import { isWorkflowSlug } from "@/lib/applications/contract";
import { getApplicationDestination } from "@/lib/applications/destinations";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";

export function GET(request: Request) {
  return applicationRequest(async (owner, db) => {
    const workflowSlug = new URL(request.url).searchParams.get("workflow");
    if (workflowSlug === null) {
      return applicationResult(await db.rpc("list_funding_applications", { p_owner: owner }), "list");
    }

    if (!isWorkflowSlug(workflowSlug)) return applicationJson({ error: "Invalid opportunity." }, 400);
    const destination = getApplicationDestination(workflowSlug);
    if (!destination) return applicationJson({ error: "Application tracking is unavailable for this program." }, 404);

    const [profile, application] = await Promise.all([
      db.from("startup_profiles").select("id").eq("clerk_user_id", owner).maybeSingle(),
      db.rpc("get_funding_application", { p_owner: owner, p_opportunity: destination.slug }),
    ]);

    if (profile.error) return applicationResult(profile, "startup");
    if (application.error) return applicationResult(application, "detail");
    return applicationJson({ hasStartup: Boolean(profile.data), application: application.data, destination });
  });
}

export function POST(request: Request) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send application details as JSON." }, 415);

    const body = await request.json().catch(() => null);
    if (!isWorkflowSlug(body?.workflowSlug)) return applicationJson({ error: "Invalid opportunity." }, 400);

    const destination = getApplicationDestination(body.workflowSlug);
    if (!destination) return applicationJson({ error: "Application tracking is unavailable for this program." }, 404);

    return applicationResult(await db.rpc("create_funding_application", {
      p_owner: owner,
      p_opportunity: destination.slug,
      p_name: destination.name,
      p_workflow: destination.workflowSlug,
      p_destination: destination.url,
    }), "create");
  });
}
