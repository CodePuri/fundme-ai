export function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

export function required<T>(value: T | null): T {
  if (value === null) throw new Error("Invalid Razorpay response");
  return value;
}

export function providerId(value: unknown, prefix: string): value is string {
  return typeof value === "string" && value.length <= 80 && new RegExp(`^${prefix}_[A-Za-z0-9]+$`).test(value);
}

export function integer(value: unknown, min = 1, max = 2_147_483_647): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

export function currencyCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{3}$/.test(value);
}
