export const CLERK_PUBLIC_ROUTE_PATTERNS = [
  "/",
  "/sign-in",
  "/sign-in/(.*)",
  "/sign-up",
  "/sign-up/(.*)",
  "/login",
  "/login/(.*)",
  "/startup-programs",
  "/startup-programs/(.*)",
  "/search",
  "/search/(.*)",
  "/onboarding",
  "/onboarding/(.*)",
  "/account-save",
  "/account-save/(.*)",
  "/thank-you",
  "/thank-you/(.*)",
  "/explore",
  "/explore/(.*)",
  "/assessment",
  "/assessment/(.*)",
  "/roast",
  "/roast/(.*)",
  "/proof",
  "/proof/(.*)",
  "/share",
  "/share/(.*)",
  "/app/preview",
  "/api/onboarding",
  "/api/onboarding/(.*)",
  "/api/roast",
  "/api/assessment/analyze",
  "/api/assessment/analyze/(.*)",
  "/api/assessment/save",
  "/api/assessment/latest",
  "/api/assessment/share",
  "/api/assessment/share/(.*)",
  "/api/applications/tracker-summary",
  "/api/applications/submit-batch",
  "/api/referrals/(.*)",
  "/api/analytics/(.*)",
  "/api/billing/razorpay/webhook",
  "/api/cron/email",
  "/api/cron/billing",
  "/api/email/brevo-webhook",
  "/api/email/inbound-reply",
  "/email/unsubscribe/(.*)",
  "/terms",
  "/privacy",
  "/refunds",
  "/contact",
  "/v2",
  "/v2/(.*)",
  "/robots.txt",
  "/sitemap.xml",
];

export function isClerkIndependentPublicPath(pathname: string): boolean {
  const isRouteOrChild = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  return pathname === "/"
    || isRouteOrChild("/assessment")
    || isRouteOrChild("/roast")
    || isRouteOrChild("/proof")
    || isRouteOrChild("/share")
    || isRouteOrChild("/search")
    || isRouteOrChild("/explore")
    || isRouteOrChild("/v2")
    || pathname === "/app/preview"
    || pathname === "/terms"
    || pathname === "/privacy"
    || pathname === "/refunds"
    || pathname === "/contact";
}
