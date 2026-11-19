import { availabilityLabel, getOpportunityAvailability, type OfficialOpportunity } from "@/lib/opportunities/inventory";

export function OpportunityEvidence({ opportunity }: { opportunity: OfficialOpportunity }) {
  const date = new Date(opportunity.checkedAt).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric",
  });
  const status = getOpportunityAvailability(opportunity);

  return (
    <div className="space-y-2 text-sm leading-relaxed">
      <p className="font-semibold">{availabilityLabel(status)}</p>
      <p>{opportunity.intake.window} Checked <time dateTime={opportunity.checkedAt}>{date} IST</time>.</p>
      <p>{opportunity.eligibility}</p>
      <p className="text-xs">Filing route: {opportunity.intake.route.replaceAll("_", " ")}. {opportunity.delivery.evidence}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <a className="font-medium underline" href={opportunity.sourceUrl} rel="noreferrer" target="_blank">Official source</a>
        {opportunity.additionalSourceUrls.map((url, index) => (
          <a className="underline" href={url} key={url} rel="noreferrer" target="_blank">Supporting source {index + 1}</a>
        ))}
      </div>
    </div>
  );
}
