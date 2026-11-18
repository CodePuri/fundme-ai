export const stages = {
  idea: "Idea or pre-company",
  prototype: "Prototype or pre-revenue",
  early_revenue: "Early revenue",
  scaling: "Scaling",
} as const;

export const sectors = {
  hard_tech: "Hard tech or engineering",
  life_sciences: "Life sciences or biotech",
  deep_tech: "Other research-led deep tech",
  other: "Other sector",
} as const;

export type ConfirmedStartup = {
  name: string;
  description: string;
  country: string;
  stage: keyof typeof stages;
  sector: keyof typeof sectors;
  confirmedAt: string;
};

type ConfirmedStartupInput = Omit<ConfirmedStartup, "confirmedAt">;

export const fieldLimits = { name: 160, country: 100, description: 2000 } as const;

export function cleanFounderText(value: unknown, limit: number): string {
  return typeof value === "string" && !value.includes("\0") ? value.trim().slice(0, limit) : "";
}

export function parseConfirmedStartup(value: unknown): ConfirmedStartupInput | null {
  if (!value || typeof value !== "object") return null;
  const { name, description, country, stage, sector } = value as Record<string, unknown>;
  if (typeof stage !== "string" || !Object.hasOwn(stages, stage)
    || typeof sector !== "string" || !Object.hasOwn(sectors, sector)
    || typeof name !== "string" || name.length > fieldLimits.name
    || typeof country !== "string" || country.length > fieldLimits.country
    || typeof description !== "string" || description.length > fieldLimits.description) return null;

  const fields = {
    name: cleanFounderText(name, fieldLimits.name),
    country: cleanFounderText(country, fieldLimits.country),
    description: cleanFounderText(description, fieldLimits.description),
  };
  if (!fields.name || !fields.description || !fields.country) return null;

  return { ...fields, stage: stage as ConfirmedStartup["stage"], sector: sector as ConfirmedStartup["sector"] };
}

export function readConfirmedStartup(value: unknown): ConfirmedStartup | null {
  const input = parseConfirmedStartup(value);
  if (!input) return null;
  const { confirmedAt } = value as { confirmedAt?: unknown };
  return typeof confirmedAt === "string" && Number.isFinite(Date.parse(confirmedAt)) ? { ...input, confirmedAt } : null;
}

export type ConfirmedStartupRevision = ConfirmedStartup & {
  revision: string;
  assessmentId: string | null;
};
