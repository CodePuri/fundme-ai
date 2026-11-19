import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getDatabase } from "@/lib/db/database";

export function applicationJson(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function applicationRequest(
  run: (owner: string, db: ReturnType<typeof getDatabase>) => Promise<Response>,
) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
    return applicationJson({ error: "Application tracking is temporarily unavailable." }, 503);
  }

  let owner: string | null;
  try {
    ({ userId: owner } = await auth());
  } catch {
    return applicationJson({ error: "Application tracking is temporarily unavailable." }, 503);
  }
  if (!owner) return applicationJson({ error: "Sign in to access your applications." }, 401);

  try {
    return await run(owner, getDatabase());
  } catch {
    console.error("Application request failed");
    return applicationJson({ error: "Application tracking is temporarily unavailable." }, 503);
  }
}

export function applicationResult(
  result: { data: unknown; error: { code: string; message: string } | null },
  operation: string,
) {
  if (!result.error) return applicationJson(result.data);
  if (result.error.code === "PT400") return applicationJson({ error: result.error.message }, 400);
  if (result.error.code === "PT404") return applicationJson({ error: result.error.message }, 404);
  if (result.error.code === "PT409") return applicationJson({ error: result.error.message }, 409);

  console.error("Application database request failed", { operation, code: result.error.code });
  return applicationJson({ error: "Application tracking is temporarily unavailable." }, 503);
}

export function isApplicationJson(request: Request) {
  return request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() === "application/json";
}
