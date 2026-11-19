import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

test("operations actions enforce operator issue and derive consent owner from Clerk", async (t) => {
  const root = new URL("../../", import.meta.url);
  const mocks = {
    "@clerk/nextjs/server": "export const auth = fixtures.auth",
    "@/lib/db/database": "export const getDatabase = fixtures.getDatabase",
  };
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (Object.hasOwn(mocks, specifier)) return {
        url: `data:text/javascript,${encodeURIComponent("const fixtures = globalThis.fundmeOperationsFixture; " + mocks[specifier])}`,
        shortCircuit: true,
      };
      if (specifier.startsWith("@/")) return next(new URL(`${specifier.slice(2)}.ts`, root).href, context);
      return next(specifier, context);
    },
  });
  const oldOperators = process.env.FUNDME_OPERATOR_USER_IDS;
  const code = "ed27cc72-8ec8-43dc-bab9-93bda0564bd2";
  const writes = [];
  let actor = null;
  process.env.FUNDME_OPERATOR_USER_IDS = "operator_account";
  globalThis.fundmeOperationsFixture = {
    auth: async () => ({ userId: actor }),
    getDatabase: () => ({
      issueReferralSource: (...args) => { writes.push(args); return { data: code, error: null }; },
      acceptReferral: (...args) => { writes.push(args); return { data: "recorded", error: null }; },
    }),
  };
  t.after(() => {
    hooks.deregister();
    delete globalThis.fundmeOperationsFixture;
    if (oldOperators === undefined) delete process.env.FUNDME_OPERATOR_USER_IDS;
    else process.env.FUNDME_OPERATOR_USER_IDS = oldOperators;
  });

  const { issueReferralAction } = await import("../../app/app/operator/referral-action.ts");
  const { acceptReferralAction } = await import("../../app/app/referral/referral-action.ts");
  const issueForm = new FormData();
  issueForm.set("kind", "partner");
  issueForm.set("label", "Partner A");
  issueForm.set("partnerOwner", "user_partnerA");
  issueForm.set("actor", "operator_account");

  const consentForm = new FormData();
  consentForm.set("code", code);
  consentForm.set("founder", "someone_else");
  assert.equal((await acceptReferralAction({}, consentForm)).status, "unauthorized");
  actor = "signed_in_founder";
  assert.equal((await issueReferralAction({}, issueForm)).status, "unauthorized");
  assert.equal((await acceptReferralAction({}, consentForm)).status, "invalid");
  assert.deepEqual(writes, []);

  consentForm.set("consent", "yes");
  assert.equal((await acceptReferralAction({}, consentForm)).status, "recorded");
  assert.deepEqual(writes, [["signed_in_founder", code]]);

  actor = "operator_account";
  assert.deepEqual(await issueReferralAction({}, issueForm), { status: "issued", code });
  assert.deepEqual(writes[1], ["operator_account", "partner", "Partner A", "user_partnerA"]);
});
