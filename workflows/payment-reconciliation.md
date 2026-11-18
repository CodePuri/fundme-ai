# Subscription, credits and reconciliation workflow

Trigger is a founder checkout request, a signed provider event, or scheduled reconciliation. Pricing and credit commercial terms are explicitly pending. New checkout remains disabled until a complete server catalogue and founder-approved terms exist.

Before the payment checkpoint show actual price/currency, recurring interval, renewal date/amount, application allowance, expiry/rollover, top-up rules, cancellation, refund and failed-payment policy. Provider resources use notes.app=fundme and internal buyer association. Never regenerate shared merchant live keys or mutate account-wide controls.

Bind checkout verification to the local buyer intent, provider resource and frozen plan/pack metadata. Verify raw webhook signatures and atomically deduplicate. A signed other-product event is ignored without writes. Paid grants are unique per captured payment/invoice, independent of event ordering. Failed authentication/authorization never grants credits. Refunds append reversals and preserve nonnegative spendable balance.

Reserve and settle application credits through the same atomic application interface. Twenty concurrent attempts to spend the last credit must produce one success. Existing subscription lifecycle processing continues when new sales are disabled.

Daily reconciliation compares provider captured/refunded state, subscription coverage and ledger entries. Mismatches create an operator brief with evidence and a retryable correction. Live charge/cancel/refund requires the founder-controlled financial checkpoint. Success evidence is provider state plus corresponding database/ledger state, never a checkout toast alone.
