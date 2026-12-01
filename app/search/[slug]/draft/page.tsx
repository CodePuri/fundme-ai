import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default async function SearchDraftCompatibilityRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  
  const { data: program } = await supabase
    .from("startup_programs")
    .select("workflow_slug")
    .eq("slug", slug)
    .maybeSingle();

  if (!program) {
    notFound();
  }

  redirect(`/app/workspace/${program.workflow_slug}`);
}

