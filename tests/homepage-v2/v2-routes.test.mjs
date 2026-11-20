import assert from "node:assert/strict";
import test from "node:test";
import { CLERK_PUBLIC_ROUTE_PATTERNS, isClerkIndependentPublicPath } from "../../lib/assessment/public-routes.ts";

test("/v2 preview route is publicly accessible without Clerk redirection", () => {
  assert.ok(CLERK_PUBLIC_ROUTE_PATTERNS.includes("/v2"), "/v2 must be in CLERK_PUBLIC_ROUTE_PATTERNS");
  assert.ok(CLERK_PUBLIC_ROUTE_PATTERNS.includes("/v2/(.*)"), "/v2/(.*) must be in CLERK_PUBLIC_ROUTE_PATTERNS");
  assert.equal(isClerkIndependentPublicPath("/v2"), true, "/v2 must be a Clerk-independent public path");
});
