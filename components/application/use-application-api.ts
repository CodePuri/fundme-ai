"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";

type LoadState<T> = { data: T; error?: never } | { data?: never; error: string } | null;

async function applicationFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/applications${path}`, {
    ...options,
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "Could not access applications. Try again.");
  return data as T;
}

export function postApplication<T>(path: string, body: object) {
  return applicationFetch<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function useApplicationLoad<T>(path: string) {
  const { user } = useUser();
  const owner = user?.id;
  const [attempt, setAttempt] = useState(0);
  const key = owner ? JSON.stringify([owner, path, attempt]) : null;
  const [record, setRecord] = useState<{ key: string; state: LoadState<T> } | null>(null);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    void applicationFetch<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setRecord({ key, state: { data } });
      },
      (error: Error) => {
        if (!controller.signal.aborted) setRecord({ key, state: { error: error.message } });
      },
    );
    return () => controller.abort();
  }, [key, path]);

  return {
    state: record?.key === key ? record.state : null,
    setState: (state: LoadState<T>) => setRecord((current) => current?.key === key ? { key, state } : current),
    retry: () => setAttempt((previous) => previous + 1),
  };
}
