import { createHash } from "node:crypto";
import { renderAssessmentSavedEmail, type AssessmentEmailProps } from "./templates/assessment-saved.ts";

type BrevoOptions = {
  idempotencyKey: string;
  apiKey?: string;
  fromEmail?: string;
  transport?: typeof fetch;
  correlation?: string;
};

type Message = { subject: string; html: string; text: string };

export type EmailResult =
  | { ok: true; messageId?: string }
  | { ok: false; error: string; retryable: boolean; ambiguous?: boolean };

export function emailIdempotencyKey(key: string) {
  const uuid = createHash("sha256").update(key).digest("hex").slice(0, 32).split("");
  uuid[12] = "4";
  uuid[16] = "8";
  return uuid.join("").replace(/^(........)(....)(....)(....)/, "$1-$2-$3-$4-");
}

export async function sendTransactionalEmail(
  toEmail: string,
  message: Message,
  options: BrevoOptions,
): Promise<EmailResult> {
  const apiKey = options.apiKey ?? process.env.BREVO_API_KEY;
  const fromEmail = options.fromEmail ?? process.env.BREVO_FROM_EMAIL;
  if (!apiKey || fromEmail !== "notifications@email.tryfundme.in") {
    return { ok: false, retryable: false, error: "FundMe Brevo sender is not configured." };
  }

  try {
    const response = await (options.transport ?? fetch)("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: "FundMe", email: fromEmail },
        to: [{ email: toEmail }],
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
        headers: {
          IdempotencyKey: emailIdempotencyKey(options.idempotencyKey),
          ...(options.correlation ? { "X-Mailin-custom": options.correlation } : {}),
        },
        tags: ["fundme"],
      }),
    });
    if (response.status === 201) {
      const result = await response.json().catch(() => null);
      return { ok: true, messageId: typeof result?.messageId === "string" ? result.messageId : undefined };
    }
    if (response.status === 400) {
      const failure = await response.json().catch(() => null);
      if (failure?.code === "duplicate_parameter" && /idempotenc/i.test(failure?.message ?? "")) {
        return { ok: true };
      }
    }
    return {
      ok: false,
      retryable: response.status === 429,
      ...(response.status >= 500 ? { ambiguous: true } : {}),
      error: `Brevo returned HTTP ${response.status}.`,
    };
  } catch {
    return { ok: false, retryable: false, ambiguous: true, error: "Brevo could not be reached." };
  }
}

export function sendAssessmentSavedEmail(
  toEmail: string,
  props: AssessmentEmailProps,
  options: Omit<BrevoOptions, "idempotencyKey"> & { assessmentId: string },
) {
  return sendTransactionalEmail(toEmail, renderAssessmentSavedEmail(props), {
    ...options,
    idempotencyKey: `assessment-saved:${options.assessmentId}`,

  });
}
