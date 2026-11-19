"use client";

import { useActionState } from "react";
import { acceptReferralAction } from "./referral-action";

const messages = {
  recorded: "Your referral preference was recorded.",
  invalid: "Confirm that you want to apply this referral.",
  unauthorized: "Sign in to apply a referral.",
  unavailable: "Referral attribution is unavailable. Try again.",
  already_attributed: "Your account already has a referral.",
  ineligible: "This referral link is unavailable for your account.",
};

export function ReferralConsentForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState(acceptReferralAction, {});
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="code" value={code} />
      {state.status !== "recorded" && (
        <>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="consent" value="yes" required />
            Link my account to this referral source.
          </label>
          <button className="w-fit rounded-md border px-4 py-2 font-medium" type="submit" disabled={pending}>Apply referral</button>
        </>
      )}
      {state.status && <p role="status">{messages[state.status]}</p>}
    </form>
  );
}
