import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read = (relPath) => fs.readFileSync(path.resolve(relPath), "utf8");

test("Root layout wraps app in MotionProvider (MotionConfig reducedMotion='user') with single root Toaster", () => {
  const providerPath = path.resolve("components/providers/motion-provider.tsx");
  assert.ok(fs.existsSync(providerPath), "components/providers/motion-provider.tsx must exist");
  const provider = fs.readFileSync(providerPath, "utf8");
  assert.ok(provider.includes("MotionConfig"), "MotionProvider must render Framer Motion MotionConfig");
  assert.ok(provider.includes('reducedMotion="user"'), "MotionConfig must enforce reducedMotion='user'");

  const layout = read("app/layout.tsx");
  assert.ok(layout.includes("MotionProvider"), "Root layout must mount MotionProvider");
  const toasters = layout.match(/<Toaster\b[^>]*\/>/g) || [];
  assert.equal(toasters.length, 1, "Root layout must preserve single <Toaster />");
  assert.ok(toasters[0].includes('position="top-right"'));
  assert.ok(toasters[0].includes('theme="light"'));
  assert.ok(toasters[0].includes("richColors"));
  assert.ok(toasters[0].includes("closeButton"));

  const hook = read("lib/hooks/use-safe-reduced-motion.ts");
  assert.ok(!hook.includes("// FIXME:"), "Must remove FIXME forced-false stub");
  assert.ok(hook.includes("useMounted"), "Must use useMounted for hydration-safe post-mount check");
  assert.ok(hook.includes("useReducedMotion"), "Must call Framer Motion useReducedMotion");
  assert.ok(hook.includes("Boolean(mounted && prefersReduced)"), "Must return Boolean(mounted && prefersReduced)");
});

test("DashboardFrame and Sidebar enforce Clerk auth and eliminate DemoProvider identity fixtures", () => {
  const frame = read("components/app/dashboard-frame.tsx");
  const sidebar = read("components/app/sidebar.tsx");

  assert.ok(!frame.includes("Welcome back, Arjun"), "Must remove hardcoded Arjun banner");
  assert.ok(!frame.includes('"Aakash"'), "Must remove hardcoded Aakash fallback");
  assert.ok(!frame.includes("state.isAuthenticated"), "Must not gate /app/* on DemoProvider.state.isAuthenticated");
  assert.ok(!frame.includes("buildAuthEntryHref"), "Must not redirect to /?auth=1 modal");
  assert.ok(frame.includes("isLoaded") && frame.includes("isSignedIn"), "Must gate on Clerk isLoaded and isSignedIn");
  assert.ok(frame.includes("/sign-in?redirect_url="), "Must redirect unauthenticated users to Clerk /sign-in?redirect_url=...");
  assert.match(frame, /readStorageItem\(getBrowserStorage\(window\), resumeKey\)/, "Preserve viewer-scoped resume banner check");

  assert.ok(!sidebar.includes("Aakash Puri"), "Sidebar must remove hardcoded Aakash Puri fallback");
  assert.ok(!sidebar.includes("Totem Interactive"), "Sidebar must remove hardcoded Totem Interactive fallback");
  assert.ok(!sidebar.includes("useDemo"), "Sidebar must not depend on DemoProvider");
  assert.ok(sidebar.includes("useUser"), "Sidebar must read Clerk user identity");
  assert.ok(sidebar.includes("min-h-11"), "Sidebar nav targets must meet >=44px touch target minimum");
});

test("DashboardFrame provides accessible responsive Mobile App Navigation Drawer", () => {
  const frame = read("components/app/dashboard-frame.tsx");

  assert.ok(frame.includes('aria-label="Open navigation"'), "Must expose accessible Open navigation trigger");
  assert.ok(frame.includes('aria-controls="mobile-app-nav"'), "Trigger must reference mobile-app-nav drawer");
  assert.ok(frame.includes('id="mobile-app-nav"'), "Must render mobile-app-nav drawer element");
  assert.ok(frame.includes("lg:hidden"), "Mobile drawer trigger must be scoped below lg breakpoint");
  assert.ok(frame.includes("min-h-11") && frame.includes("min-w-11"), "Mobile touch targets must be >=44px (min-h-11/min-w-11)");
  assert.ok(frame.includes("Escape"), "Mobile drawer must close on Escape key");

  for (const href of [
    "/app/matches",
    "/app/tracker",
    "/app/applications",
    "/app/startup-profile",
    "/app/founder-profile",
    "/app/settings",
  ]) {
    assert.ok(frame.includes(href) || read("components/app/sidebar.tsx").includes(href), `Mobile/App nav must link ${href}`);
  }
});

test("Founder profile loads and persists via Postgres API with Sonner toast.promise", () => {
  const page = read("app/app/founder-profile/page.tsx");
  const api = read("app/api/applications/profile/route.ts");

  assert.ok(!page.includes("useDemo"), "Founder profile page must not read/write DemoProvider");
  assert.ok(page.includes("/api/applications/profile") || page.includes("/profile"), "Founder profile page must call /api/applications/profile");
  assert.ok(page.includes("toast.promise("), "Founder profile save must use Sonner toast.promise()");

  assert.ok(api.includes("founder"), "Profile API must read & persist founder profile fields");
  assert.ok(api.includes("rpc_get_latest_assessment") || api.includes("readStartupProfile"), "Profile API must load founder data from Postgres");
  assert.ok(api.includes("confirm_application_startup"), "Profile API must persist via Postgres");
});

test("Referral and legacy programs routes point to valid /app/matches workspace route", () => {
  const refPage = read("app/app/referral/[code]/page.tsx");
  assert.ok(!refPage.includes('href="/app"'), "Broken /app href causes 404");
  assert.ok(refPage.includes('href="/app/matches"'), "Referral page must link to /app/matches");

  const programsPage = read("app/app/programs/page.tsx");
  assert.ok(!programsPage.includes('"/explore"'), "Legacy /app/programs must not redirect to /explore");
  assert.ok(programsPage.includes('"/app/matches"'), "Legacy /app/programs must redirect to /app/matches");
});
