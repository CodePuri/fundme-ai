import { isApplicationUuid } from "@/lib/applications/contract";
import { applicationJson } from "@/lib/applications/server";
import { getSupabaseAdmin } from "@/lib/assessment/database";
import { authorizedEmailRequest, recipientHash, validEmailSecret } from "@/lib/email/security";

export async function POST(request: Request) {
  const secret = process.env.BREVO_WEBHOOK_SECRET;
  if (!validEmailSecret(secret)) return applicationJson({ error: "Webhook is unavailable." }, 503);
  if (!authorizedEmailRequest(request, secret)) return applicationJson({ error: "Unauthorized." }, 401);
  const reader = request.body?.getReader();
  if (!reader) return applicationJson({ error: "Invalid event." }, 400);
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      bytes += chunk.value.byteLength;
      if (bytes > 16_384) {
        await reader.cancel();
        return applicationJson({ error: "Event too large." }, 413);
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    body += decoder.decode();
  } catch {
    return applicationJson({ error: "Invalid event." }, 400);
  }
  let event: Record<string, unknown>;
  try {
    event = JSON.parse(body);
    if (!event || Array.isArray(event) || typeof event !== "object") throw new Error("Invalid event.");
  } catch {
    return applicationJson({ error: "Invalid event." }, 400);
  }
  const senderTag = Array.isArray(event.tags) && event.tags.includes("fundme");
  const correlation = typeof event["X-Mailin-custom"] === "string" ? event["X-Mailin-custom"] : "";
  const [kind, id, dispatch, ...rest] = correlation.split(":");
  const email = event.email;
  const provider = event["message-id"];
  if (!senderTag || rest.length || !isApplicationUuid(id) || typeof event.event !== "string"
    || !["request", "delivered", "hard_bounce", "spam"].includes(event.event)
    || typeof email !== "string" || !/^[^\s@]+@[^\s@]+$/.test(email) || email.length > 254
    || typeof provider !== "string" || provider.length > 250) return applicationJson({ received: true });
  try {
    const db = getSupabaseAdmin();
    const hash = recipientHash(email);
    if (kind === "fundme-job" && !dispatch) {
      const { error } = await db.rpc("record_fundme_email_webhook", {
        p_id: id, p_email_hash: hash, p_event: event.event, p_provider: provider,
      });
      if (error) throw new Error("Email webhook settlement failed.");
    } else if (kind === "fundme-assessment" && isApplicationUuid(dispatch)) {
      const { error } = await db.rpc("record_fundme_assessment_email_webhook", {
        p_id: id, p_dispatch: dispatch, p_email_hash: hash, p_event: event.event, p_provider: provider,
      });
      if (error) throw new Error("Assessment email webhook settlement failed.");
    }
    return applicationJson({ received: true });
  } catch {
    return applicationJson({ error: "Webhook could not be recorded." }, 503);
  }
}
