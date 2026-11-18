import { getStartupProgramBySlug, getStartupProgramByWorkflowSlug } from "../startup-programs.ts";

export type ApplicationDestination = {
  slug: string;
  name: string;
  workflowSlug: string;
  url: string;
  warning?: string;
};

export function getApplicationDestination(workflowSlug: string): ApplicationDestination | null {
  const program = getStartupProgramByWorkflowSlug(workflowSlug);
  if (!program?.apply_url || program.apply_url.length > 2048) return null;

  const url = URL.parse(program.apply_url);
  if (!url || url.protocol !== "https:" || url.username || url.password) return null;

  return {
    slug: program.slug,
    name: program.name,
    workflowSlug: program.workflow_slug,
    url: url.href,
    warning: "Check application availability and eligibility on the program’s site before filing.",
  };
}

export function getApplicationDestinationForOpportunity(opportunitySlug: string): ApplicationDestination | null {
  const program = getStartupProgramBySlug(opportunitySlug);
  const destination = program ? getApplicationDestination(program.workflow_slug) : null;
  return destination?.slug === opportunitySlug ? destination : null;
}
