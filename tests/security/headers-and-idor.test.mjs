import assert from "node:assert/strict";
import test from "node:test";
import nextConfig from "../../next.config.ts";

test("G23-HEADERS: security configuration enforces mandatory protection headers across all routes", async () => {
  assert.equal(typeof nextConfig.headers, "function", "nextConfig must define a headers function");
  const headersList = await nextConfig.headers();
  assert.ok(Array.isArray(headersList), "headers() must return an array");
  
  const allRoutes = headersList.find(h => h.source === "/:path*");
  assert.notEqual(allRoutes, undefined, "Must define headers for /:path*");
  
  const headerMap = Object.fromEntries(allRoutes.headers.map(h => [h.key, h.value]));
  assert.equal(headerMap["X-Frame-Options"], "DENY");
  assert.equal(headerMap["X-Content-Type-Options"], "nosniff");
  assert.equal(headerMap["Referrer-Policy"], "strict-origin-when-cross-origin");
});
