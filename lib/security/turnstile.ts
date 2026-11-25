export type TurnstileOptions = {
  secretKey?: string;
  transport?: typeof fetch;
};

/** Verifies a Cloudflare Turnstile token, failing closed when TURNSTILE_SECRET_KEY is configured. */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp: string | null | undefined,
  options: TurnstileOptions = {},
): Promise<{ ok: boolean; error?: string }> {
  const secretKey = (options.secretKey ?? process.env.TURNSTILE_SECRET_KEY ?? "").trim();
  if (!secretKey) {
    return { ok: true };
  }

  const cleanToken = (token ?? "").trim();
  if (!cleanToken) {
    return { ok: false, error: "Please complete the verification check before continuing." };
  }
  if (cleanToken.length > 2048) {
    return { ok: false, error: "Bot verification failed. Please retry." };
  }

  try {
    const body = new URLSearchParams({ secret: secretKey, response: cleanToken });
    const cleanIp = remoteIp?.trim();
    if (cleanIp && cleanIp !== "unknown") {
      body.set("remoteip", cleanIp);
    }

    const res = await (options.transport ?? fetch)(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(5_000),
      },
    );

    const data = await res.json().catch(() => null);
    if (res.ok && data && typeof data === "object" && data.success === true) {
      return { ok: true };
    }
    return { ok: false, error: "Bot verification failed. Please retry." };
  } catch {
    return { ok: false, error: "Verification service timed out. Please retry." };
  }
}
