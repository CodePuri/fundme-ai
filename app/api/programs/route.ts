import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!supabase) {
      console.error("Supabase client is not initialized (missing env variables).");
      return NextResponse.json({ error: "Supabase client not initialized" }, { status: 500 });
    }

    const { data, error } = await supabase
      .from("startup_programs")
      .select("*")
      .order("ranking_score", { ascending: false });

    if (error) {
      console.error("Error fetching startup programs from Supabase:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (e: any) {
    console.error("Exception in GET /api/programs:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
