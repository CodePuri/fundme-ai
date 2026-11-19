import { getSupabaseAdmin } from "@/lib/assessment/database";
import { readEmailUnsubscribeToken } from "@/lib/email/security";

const preferencesLink = '<p>Manage your <a href="/app/settings">email preferences in FundMe settings</a>.</p>';

const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow", "Content-Security-Policy": "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" };
type Context = { params: Promise<{ token: string }> };

function response(title: string, body: string, status = 200) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><main><h1>${title}</h1>${body}</main></html>`, { status, headers });
}

async function readToken(context: Context) {
  return readEmailUnsubscribeToken((await context.params).token, process.env.FUNDME_EMAIL_UNSUBSCRIBE_SECRET);
}

export async function GET(_: Request, context: Context) {
  const authorization = await readToken(context);
  if (!authorization) return response("Invalid unsubscribe link", "", 400);
  const title = authorization.scope === "alerts" ? "Unsubscribe from opportunity alerts" : "Unsubscribe from weekly digests";
  return response(title, '<form method="post"><button type="submit">Confirm unsubscribe</button></form>');
}

export async function POST(_: Request, context: Context) {
  const authorization = await readToken(context);
  if (!authorization) return response("Invalid unsubscribe link", "", 400);
  try {
    const { data, error } = await getSupabaseAdmin().rpc("unsubscribe_fundme_email", {
      p_consent: authorization.consent, p_scope: authorization.scope,
    });
    if (error) throw new Error("Unsubscribe failed.");
    if (data !== true) return response("Unsubscribe link is no longer active", preferencesLink, 410);
    return response("Unsubscribed", preferencesLink);
  } catch {
    return response("Unable to unsubscribe", "<p>Try again or update your preferences in FundMe settings.</p>", 503);
  }
}
