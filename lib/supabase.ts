import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Clean key safely if present, otherwise use empty string
const cleanKey = key?.startsWith("eyJ") ? key : (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || key || "");

// Do not throw at build/module evaluation time to prevent next build failures
export const supabase = url && cleanKey ? createClient(url, cleanKey) : (null as any);
