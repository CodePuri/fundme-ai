"use client";

import { useActionState, useState } from "react";
import { issueReferralAction } from "./referral-action";

const messages = {
  invalid: "Enter a source name and, for a partner, their Clerk user ID.",
  unauthorized: "Operator access is required.",
  unavailable: "Referral link creation is unavailable. Try again.",
  issued: "Referral link created.",
};

export function OperatorReferralForm() {
  const [state, action, pending] = useActionState(issueReferralAction, {});
  const [kind, setKind] = useState("partner");
  const [copiedCode, setCopiedCode] = useState<string>();
  const link = state.code ? `/app/referral/${state.code}` : null;

  return (
    <form action={action} className="grid max-w-lg gap-3 rounded-xl border p-4">
      <h3 className="font-semibold">Issue a referral link</h3>
      <label className="grid gap-1">
        Source type
        <select className="rounded-md border bg-[var(--background)] p-2" name="kind" value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="partner">Partner</option>
          <option value="calendar">Calendar</option>
        </select>
      </label>
      <label className="grid gap-1">
        Source name
        <input className="rounded-md border p-2" name="label" maxLength={100} required />
      </label>
      {kind === "partner" && (
        <label className="grid gap-1">
          Partner’s Clerk user ID
          <input className="rounded-md border p-2" name="partnerOwner" maxLength={125} required />
          <span className="text-sm text-[var(--text-secondary)]">Use the partner’s confirmed account to block self-referrals.</span>
        </label>
      )}
      <button className="w-fit rounded-md border px-3 py-2 font-medium" type="submit" disabled={pending}>Create link</button>
      {state.status && <p role="status">{messages[state.status]}</p>}
      {link && (
        <div className="flex flex-wrap items-center gap-3">
          <a className="break-all underline" href={link}>{link}</a>
          <button className="rounded-md border px-3 py-2" type="button" onClick={async () => {
            try {
              await navigator.clipboard.writeText(new URL(link, window.location.origin).href);
              setCopiedCode(state.code);
            } catch {
              setCopiedCode(undefined);
            }
          }}>{copiedCode === state.code ? "Copied" : "Copy link"}</button>
        </div>
      )}
    </form>
  );
}
