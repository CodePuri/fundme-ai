import type { DatabaseExecutor } from "./server.ts";

export type ReferralSourceKind = "partner" | "calendar";
export type ReferralOutcome = "recorded" | "already_attributed" | "ineligible";

export type OperationsDataset = {
  fixtureOwners: string[];
  fixtureBillingAccounts: string[];
  fixtureEnvironment: boolean;
};

type ReferralMetrics = { optedIn: number; verifiedFiling: number; paidRenewal: number };

export type OperationsMetrics = {
  fixtureEnvironment: boolean;
  inventory: {
    published: number;
    qualified: number;
    qualifiedFirstPublishedLast30Days: number;
    needsRecheck: number;
    paused: number;
    oldestSourceCheck: string | null;
    latestSourceCheck: string | null;
  };
  applications: {
    confirmedProfiles: number;
    created: number;
    approved: number;
    founderReported: number;
    verified: number;
    failed: number;
    queued: number;
    oldestQueueSeconds: number | null;
    averageVerificationElapsedSeconds: number | null;
    activeLaborMinutes: number | null;
  };
  credits: {
    reserved: number;
    freeConsumed: number;
    grantConsumed: number;
    reservationEvents: number;
    releaseEvents: number;
    consumptionEvents: number;
  };
  billing: {
    intents: number;
    paidSubscriptions: number;
    paidRenewals: number;
    paidTopups: number;
    refunds: number;
    cancellationsRequested: number;
    cancellationsScheduled: number;
    cancelled: number;
    cancellationUnknown: number;
    currencies: { currency: string; grossMinor: string; refundedMinor: string }[];
    renewalRate: number | null;
    churnRate: number | null;
  };
  email: {
    outbox: Record<string, number>;
    deliveryFailures: Record<string, number>;
    assessmentDispatches: Record<string, number>;
    providerCost: number | null;
  };
  referrals: Record<ReferralSourceKind, ReferralMetrics>;
  referralSources: Array<ReferralMetrics & { kind: ReferralSourceKind; label: string }>;
};

export function operationsRepository({ scalar }: DatabaseExecutor) {
  return {
    getOperationsMetrics(dataset: OperationsDataset) {
      return scalar<OperationsMetrics>("get_fundme_operations_metrics",
        "SELECT public.get_fundme_operations_metrics($1::text[], $2::text[], $3::boolean) AS value",
        [dataset.fixtureOwners, dataset.fixtureBillingAccounts, dataset.fixtureEnvironment]);
    },
    issueReferralSource(actor: string, kind: ReferralSourceKind, label: string, owner = actor) {
      return scalar<string>("issue_fundme_referral",
        "SELECT public.issue_fundme_referral($1::text, $2::text, $3::text, $4::text) AS value",
        [actor, kind, label, owner]);
    },
    acceptReferral(founder: string, code: string) {
      return scalar<ReferralOutcome>("accept_fundme_referral",
        "SELECT public.accept_fundme_referral($1::text, $2::uuid) AS value",
        [founder, code]);
    },
  };
}
