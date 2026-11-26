import { applicationJson } from "@/lib/applications/server";
import { parseInboundReplyPayload } from "@/lib/applications/submitator";
import { getDatabase } from "@/lib/db/database";
import { authorizedEmailRequest, validEmailSecret } from "@/lib/email/security";

export const dynamic = "force-dynamic";

const MAX_INBOUND_WEBHOOK_BYTES = 131_072;

export async function POST(request: Request) {
  const secret = process.env.BREVO_WEBHOOK_SECRET;
  if (!validEmailSecret(secret)) {
    return applicationJson({ ok: false, error: "Inbound email webhook is unavailable." }, 503);
  }
  if (!authorizedEmailRequest(request, secret)) {
    return applicationJson({ ok: false, error: "Unauthorized." }, 401);
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return applicationJson({ ok: false, error: "Invalid inbound email payload." }, 400);
  }

  const decoder = new TextDecoder();
  let bytes = 0;
  let bodyText = "";
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      bytes += chunk.value.byteLength;
      if (bytes > MAX_INBOUND_WEBHOOK_BYTES) {
        await reader.cancel();
        return applicationJson({ ok: false, error: "Inbound email event too large." }, 413);
      }
      bodyText += decoder.decode(chunk.value, { stream: true });
    }
    bodyText += decoder.decode();
  } catch {
    return applicationJson({ ok: false, error: "Invalid inbound email stream." }, 400);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(bodyText);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new Error("Invalid payload");
    }
  } catch {
    return applicationJson({ ok: false, error: "Invalid inbound email JSON." }, 400);
  }

  const items = parseInboundReplyPayload(payload);
  if (items.length === 0) {
    return applicationJson({ ok: true, received: true, processed: 0, matched: 0, unmatched: 0, duplicates: 0 });
  }

  try {
    const db = getDatabase();
    let matched = 0;
    let unmatched = 0;
    let duplicates = 0;

    for (const item of items) {
      if (!item.docketCode && !item.applicationId) {
        unmatched++;
        continue;
      }

      const result = await db.record_partner_reply({
        p_application_id: item.applicationId,
        p_docket_code: item.docketCode,
        p_sender_email: item.senderEmail,
        p_subject: item.subject,
        p_snippet: item.snippet,
        p_sentiment: item.sentiment,
        p_provider_message_id: item.providerMessageId,
      });

      if (result.error) {
        console.error("Failed to record inbound partner reply", result.error.code);
        return applicationJson({ ok: false, error: "Inbound partner reply could not be persisted." }, 503);
      }

      if (result.data?.duplicate) {
        duplicates++;
      } else if (result.data?.matched) {
        matched++;
      } else {
        unmatched++;
      }
    }

    return applicationJson({
      ok: true,
      received: true,
      processed: items.length,
      matched,
      unmatched,
      duplicates,
    });
  } catch (err) {
    console.error("Inbound reply webhook failed", err);
    return applicationJson({ ok: false, error: "Inbound partner reply could not be persisted." }, 503);
  }
}
