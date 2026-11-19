import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { isApplicationUuid } from "../applications/contract.ts";

export type UnsubscribeScope = "alerts" | "newsletter";

export function validEmailSecret(secret: string | undefined): secret is string {
  return typeof secret === "string" && /^[A-Za-z0-9_+/=-]{32,256}$/.test(secret);
}

function equal(a: string, b: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function authorizedEmailRequest(request: Request, secret: string | undefined) {
  return validEmailSecret(secret) && equal(request.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

export function recipientHash(email: string) {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export function emailUnsubscribeToken(consent: string, scope: UnsubscribeScope, secret: string) {
  const value = `${scope}.${consent}`;
  return `${value}.${createHmac("sha256", secret).update(value).digest("base64url")}`;
}

export function readEmailUnsubscribeToken(token: string, secret: string | undefined) {
  if (!validEmailSecret(secret) || token.length > 100) return null;
  const [scope, consent, signature, ...extra] = token.split(".");
  if (extra.length || (scope !== "alerts" && scope !== "newsletter") || !isApplicationUuid(consent) || !signature
    || !equal(token, emailUnsubscribeToken(consent, scope, secret))) return null;
  return { scope, consent };
}

export function configuredEmailOrigin() {
  const origin = URL.parse(process.env.NEXT_PUBLIC_APP_URL ?? "");
  return origin?.protocol === "https:" && origin.href === `${origin.origin}/` ? origin : null;
}

type PrimaryEmail = { emailAddress: string; verification?: { status: string | null } | null };

export function verifiedPrimaryEmail<T extends PrimaryEmail>(user: { primaryEmailAddress?: T | null } | null): T | null {
  const address = user?.primaryEmailAddress;
  return address?.verification?.status === "verified" ? address : null;
}
