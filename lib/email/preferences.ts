import { sectors } from "../opportunities/profile.ts";

export type EmailPreferences = {
  city: string;
  niche: string;
  deadlineDays: number;
  alerts: boolean;
  newsletter: boolean;
};

export const defaultEmailPreferences: EmailPreferences = {
  city: "", niche: "", deadlineDays: 7, alerts: false, newsletter: false,
};

export const deadlineChoices = [3, 7, 14, 30];

export function parseEmailPreferences(value: unknown): EmailPreferences | null {
  if (!value || typeof value !== "object") return null;
  const { city, niche, deadlineDays, alerts, newsletter } = value as Record<string, unknown>;
  if (typeof city !== "string" || city.length > 80 || /[\p{Cc}\p{Cf}]/u.test(city)
    || typeof niche !== "string" || (niche !== "" && !Object.hasOwn(sectors, niche))
    || typeof deadlineDays !== "number" || !deadlineChoices.includes(deadlineDays)
    || typeof alerts !== "boolean" || typeof newsletter !== "boolean") return null;
  return { city: city.trim(), niche, deadlineDays, alerts, newsletter };
}
