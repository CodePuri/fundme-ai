import { json, type DatabaseExecutor } from "./server.ts";

export type SubmissionBatchSlaResult = {
  fulfilledCount: number;
  flaggedCount: number;
  flaggedBatchIds: string[];
};

export function billingRepository({ scalar, rows }: DatabaseExecutor) {
  return {
    advance_fundme_reconciliation(p: { p_intent: string | null; p_previous: string | null; p_next: string | null }) {
      return scalar<void>("advance_fundme_reconciliation",
        "SELECT public.advance_fundme_reconciliation($1::uuid, $2::text, $3::text) AS value",
        [p.p_intent, p.p_previous, p.p_next]);
    },
    begin_fundme_subscription(p: {
      p_owner: string | null; p_account: string | null; p_plan: string | null;
      p_amount: number | null; p_currency: string | null; p_allowance: number | null;
      p_cycles: number | null; p_period: string | null; p_interval: number | null;
      p_terms: string | null; p_expiry: string | null; p_rollover: string | null;
      p_grace_days: number | null; p_checkout_expires_at: number | null;
    }) {
      return scalar<unknown>("begin_fundme_subscription",
        "SELECT public.begin_fundme_subscription($1::text, $2::text, $3::text, $4::integer, $5::text, $6::integer, $7::integer, $8::text, $9::integer, $10::text, $11::text, $12::text, $13::integer, $14::bigint) AS value",
        [p.p_owner, p.p_account, p.p_plan, p.p_amount, p.p_currency, p.p_allowance, p.p_cycles, p.p_period, p.p_interval, p.p_terms, p.p_expiry, p.p_rollover, p.p_grace_days, p.p_checkout_expires_at]);
    },
    begin_fundme_topup(p: {
      p_owner: string | null; p_intent: string | null; p_account: string | null;
      p_amount: number | null; p_currency: string | null; p_credits: number | null;
    }) {
      return scalar<unknown>("begin_fundme_topup",
        "SELECT public.begin_fundme_topup($1::text, $2::uuid, $3::text, $4::integer, $5::text, $6::integer) AS value",
        [p.p_owner, p.p_intent, p.p_account, p.p_amount, p.p_currency, p.p_credits]);
    },
    bind_fundme_subscription(p: { p_intent: string | null; p_provider: string | null; p_checkout: string | null }) {
      return scalar<unknown>("bind_fundme_subscription",
        "SELECT public.bind_fundme_subscription($1::uuid, $2::text, $3::text) AS value",
        [p.p_intent, p.p_provider, p.p_checkout]);
    },
    bind_fundme_topup(p: { p_intent: string | null; p_order: string | null }) {
      return scalar<void>("bind_fundme_topup",
        "SELECT public.bind_fundme_topup($1::uuid, $2::text) AS value",
        [p.p_intent, p.p_order]);
    },
    flag_due_submission_batch_sla() {
      return scalar<SubmissionBatchSlaResult>("flag_due_submission_batch_sla",
        "SELECT public.flag_due_submission_batch_sla() AS value");
    },
    fundme_refund_subscription(p: { p_account: string | null; p_payment: string | null }) {
      return scalar<unknown>("fundme_refund_subscription",
        "SELECT public.fundme_refund_subscription($1::text, $2::text) AS value",
        [p.p_account, p.p_payment]);
    },
    get_fundme_subscription(p: { p_owner: string | null; p_provider?: string | null }) {
      return scalar<unknown>("get_fundme_subscription",
        "SELECT public.get_fundme_subscription($1::text, $2::text) AS value",
        [p.p_owner, p.p_provider]);
    },
    get_fundme_topup(p: { p_owner: string | null; p_intent: string | null; p_order: string | null }) {
      return scalar<unknown>("get_fundme_topup",
        "SELECT public.get_fundme_topup($1::text, $2::uuid, $3::text) AS value",
        [p.p_owner, p.p_intent, p.p_order]);
    },
    lease_fundme_cancellation(p: { p_intent: string | null; p_attempt: string | null }) {
      return scalar<boolean>("lease_fundme_cancellation",
        "SELECT public.lease_fundme_cancellation($1::uuid, $2::uuid) AS value",
        [p.p_intent, p.p_attempt]);
    },
    list_due_fundme_subscription_intents(p_limit = 50) {
      void rows; // Keep rows executor wired for future multi-row billing queries without breaking signature checks.
      const limit = Number.isInteger(p_limit) && p_limit > 0 ? Math.min(p_limit, 200) : 50;
      return scalar<Record<string, unknown>[]>("list_due_fundme_subscription_intents",
        "SELECT public.list_due_fundme_subscription_intents($1::integer) AS value",
        [limit]);
    },
    list_fundme_cancellation_exceptions() {
      return scalar<unknown>("list_fundme_cancellation_exceptions",
        "SELECT public.list_fundme_cancellation_exceptions() AS value");
    },
    process_fundme_subscription_event(p: {
      p_intent: string | null; p_account: string | null; p_provider: string | null;
      p_event_id: string | null; p_event: string | null; p_at: number | null;
      p_status?: string | null; p_cancel?: boolean | null; p_charge?: unknown;
      p_refund?: unknown;
    }) {
      return scalar<boolean>("process_fundme_subscription_event",
        "SELECT public.process_fundme_subscription_event($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::bigint, $7::text, $8::boolean, $9::jsonb, $10::jsonb) AS value",
        [p.p_intent, p.p_account, p.p_provider, p.p_event_id, p.p_event, p.p_at, p.p_status, p.p_cancel, json(p.p_charge), json(p.p_refund)]);
    },
    process_fundme_topup_event(p: {
      p_intent: string | null; p_account: string | null; p_order: string | null;
      p_event_id: string | null; p_payment: string | null; p_amount: number | null;
      p_currency: string | null; p_refunds?: unknown; p_refund_id?: string | null;
      p_refund_amount?: number | null;
    }) {
      return scalar<boolean>("process_fundme_topup_event",
        "SELECT public.process_fundme_topup_event($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::integer, $7::text, $8::jsonb, $9::text, $10::integer) AS value",
        [p.p_intent, p.p_account, p.p_order, p.p_event_id, p.p_payment, p.p_amount, p.p_currency, json(p.p_refunds === undefined ? [] : p.p_refunds), p.p_refund_id, p.p_refund_amount]);
    },
    reject_fundme_subscription_checkout(p: { p_owner: string | null; p_intent: string | null; p_http_status: number | null }) {
      return scalar<boolean>("reject_fundme_subscription_checkout",
        "SELECT public.reject_fundme_subscription_checkout($1::text, $2::uuid, $3::integer) AS value",
        [p.p_owner, p.p_intent, p.p_http_status]);
    },
    request_fundme_cancellation(p: { p_owner: string | null; p_intent: string | null }) {
      return scalar<boolean>("request_fundme_cancellation",
        "SELECT public.request_fundme_cancellation($1::text, $2::uuid) AS value",
        [p.p_owner, p.p_intent]);
    },
    track_fundme_subscription_payment(p: {
      p_intent: string | null; p_provider: string | null; p_payment: string | null;
      p_invoice: string | null; p_plan: string | null; p_amount: number | null;
      p_currency: string | null;
    }) {
      return scalar<boolean>("track_fundme_subscription_payment",
        "SELECT public.track_fundme_subscription_payment($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::integer, $7::text) AS value",
        [p.p_intent, p.p_provider, p.p_payment, p.p_invoice, p.p_plan, p.p_amount, p.p_currency]);
    },
    transition_fundme_cancellation_attempt(p: { p_intent: string | null; p_attempt: string | null; p_next: string | null }) {
      return scalar<boolean>("transition_fundme_cancellation_attempt",
        "SELECT public.transition_fundme_cancellation_attempt($1::uuid, $2::uuid, $3::text) AS value",
        [p.p_intent, p.p_attempt, p.p_next]);
    },
  };
}
