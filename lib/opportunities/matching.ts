import { getOpportunityAvailability, type OfficialOpportunity } from "./inventory.ts";
import { cleanFounderText, sectors, stages, type ConfirmedStartup } from "./profile.ts";

export type OpportunityFit = {
  status: "potential_fit" | "review_required" | "mismatch" | "confirm_profile";
  explanation: string;
  fitScore?: number;
  reasons?: string[];
  missingCriteria?: string[];
};

export type MatchingProfile = {
  name?: string;
  description?: string;
  summary?: string;
  websiteUrl?: string | null;
  country: string;
  stage: string;
  sector: string;
  confirmedAt?: string;
  readinessScore?: number;
};

export const fitLabels: Record<OpportunityFit["status"], string> = {
  potential_fit: "Potential fit",
  review_required: "More eligibility checks needed",
  mismatch: "Profile mismatch",
  confirm_profile: "Confirm your startup profile",
};

type StageKey = keyof typeof stages;

const STAGE_ALIASES: Record<string, StageKey> = {
  idea: "idea",
  pre_company: "idea",
  "pre-seed": "idea",
  pre_seed: "idea",
  prototype: "prototype",
  mvp: "prototype",
  pre_revenue: "prototype",
  "pre-revenue": "prototype",
  early_revenue: "early_revenue",
  revenue: "early_revenue",
  seed: "early_revenue",
  "early revenue": "early_revenue",
  scaling: "scaling",
  growth: "scaling",
  series_a: "scaling",
};

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function buildFit(
  status: OpportunityFit["status"],
  baseScore: number,
  explanation: string,
  reasons: string[],
  missingCriteria: string[],
  readinessScore?: number,
): OpportunityFit {
  let fitScore = baseScore;
  if (typeof readinessScore === "number" && Number.isFinite(readinessScore)) {
    const delta = Math.round((readinessScore - 55) * 0.12);
    fitScore = status === "mismatch"
      ? Math.min(39, clampScore(baseScore + Math.min(0, delta)))
      : clampScore(baseScore + delta);
  }
  return { status, explanation, fitScore: clampScore(fitScore), reasons, missingCriteria };
}

function classifyProfile(profile: MatchingProfile) {
  const country = profile.country.trim() || "your region";
  const inIndia = ["india", "in", "bharat", "republic of india"].includes(country.toLowerCase());
  const normStage = STAGE_ALIASES[profile.stage.trim().toLowerCase()] ?? null;
  const stageText = normStage ? stages[normStage] : profile.stage;
  const rawSector = profile.sector.trim().toLowerCase();
  const summaryText = `${profile.description ?? ""} ${profile.summary ?? ""}`.toLowerCase();
  const sectorText = Object.hasOwn(sectors, rawSector)
    ? sectors[rawSector as keyof typeof sectors]
    : profile.sector;

  const isLifeSciences = rawSector === "life_sciences"
    || /bio|life_science|pharma|medtech|diagnostic|therapeut|clinical/.test(rawSector);
  const isHardTech = rawSector === "hard_tech"
    || /hardware|robot|iot|semiconductor|manufactur|sensor|drone|aerospace|defen[cs]e/.test(rawSector)
    || (rawSector === "deep_tech" && /\b(hardware|robot|iot|sensor|device|drone|defen[cs]e|manufactur)\b/.test(summaryText));
  const isDeepTech = isHardTech
    || rawSector === "deep_tech"
    || rawSector === "ai"
    || /deep_tech|ai|ml|quantum|photonics|space/.test(rawSector);
  const isSoftwareOnly = !isLifeSciences && !isHardTech && (
    ["saas", "fintech", "software", "consumer", "ecommerce", "marketplace", "edtech", "b2b_saas"].includes(rawSector)
    || (rawSector === "other" && /\b(saas|crm|fintech|software|marketplace|b2b)\b/.test(summaryText)
      && !/\b(hardware|robot|drone|sensor|device|biotech|lab|pharma|diagnostic|quantum|semiconductor|defen[cs]e|industrial)\b/.test(summaryText))
  );

  return {
    country,
    inIndia,
    normStage,
    stageText,
    rawSector,
    sectorText,
    summaryText,
    isLifeSciences,
    isHardTech,
    isDeepTech,
    isSoftwareOnly,
  };
}

function assessPerk(opportunity: OfficialOpportunity, ctx: ReturnType<typeof classifyProfile>, profile: MatchingProfile): OpportunityFit {
  const benefit = opportunity.valueHighlight ?? "startup cloud and software credits";
  const readiness = profile.readinessScore;

  switch (opportunity.slug) {
    case "aws-activate":
      return buildFit(
        "potential_fit",
        ctx.normStage === "idea" ? 84 : 90,
        `${stageTextOrLower(ctx.stageText)} startups in ${ctx.country} qualify for AWS Activate (${benefit}). Confirm your company domain and whether an Activate Provider org ID applies for the $100k tier.`,
        [`Global eligibility includes ${ctx.country}`, `${ctx.stageText} fits AWS Activate Founders/Portfolio tiers`, `Non-dilutive perk: ${benefit}`],
        ["Active company website & AWS organization verification"],
        readiness,
      );
    case "google-cloud-startups":
      return buildFit(
        "potential_fit",
        ctx.isDeepTech || ctx.isSoftwareOnly || ctx.normStage === "early_revenue" || ctx.normStage === "scaling" ? 92 : 82,
        `Google Cloud Startup Program supports ${ctx.stageText.toLowerCase()} teams globally (${benefit}). Start tier covers bootstrapped founders; Scale/AI tiers unlock larger credits with equity backing.`,
        [`Global eligibility includes ${ctx.country}`, `Supports ${ctx.sectorText.toLowerCase()} workloads`, `Non-dilutive perk: ${benefit}`],
        ["Valid company domain & Google Cloud billing account"],
        readiness,
      );
    case "microsoft-for-startups":
      if (ctx.isLifeSciences && !/\b(software|ai|cloud|app|platform|data|saas)\b/.test(ctx.summaryText)) {
        return buildFit(
          "review_required",
          62,
          `Microsoft for Startups Founders Hub requires a software-based product or cloud workload. Confirm how your life-sciences stack uses Azure or OpenAI APIs.`,
          [`Global enrollment open to ${ctx.country}`, "No prior VC required for initial Azure tiers"],
          ["Software-based product or cloud workload requirement"],
          readiness,
        );
      }
      return buildFit(
        "potential_fit",
        90,
        `Founders Hub fits ${ctx.sectorText.toLowerCase()} startups at ${ctx.stageText.toLowerCase()} in ${ctx.country} with no prior institutional funding required (${benefit}).`,
        [`Global Founders Hub access for ${ctx.country}`, `Software/AI focus matches Azure & OpenAI credits`, `Non-dilutive perk: ${benefit}`],
        ["LinkedIn / Microsoft founder verification"],
        readiness,
      );
    case "notion-startups":
      if (ctx.normStage === "scaling") {
        return buildFit(
          "review_required",
          64,
          `Notion for Startups targets early-stage teams with fewer than 100 employees and new Notion workspaces (${benefit}). Confirm headcount and workspace eligibility.`,
          [`Global perk open to ${ctx.country}`],
          ["Team size under 100 employees & new Notion workspace"],
          readiness,
        );
      }
      return buildFit(
        "potential_fit",
        86,
        `${ctx.stageText} startups in ${ctx.country} qualify for ${benefit} on new workspaces.`,
        [`Global startup perk for ${ctx.country}`, `${ctx.stageText} fits <100-employee requirement`],
        ["Valid company domain & new Notion workspace ID"],
        readiness,
      );
    case "stripe-atlas-perks":
      return buildFit(
        "potential_fit",
        ctx.normStage === "idea" || ctx.normStage === "prototype" ? 88 : 74,
        `Stripe Atlas is open globally (including ${ctx.country}) for founders incorporating a U.S. Delaware C-Corp or LLC and unlocking ${benefit}.`,
        [`Global founder incorporation support from ${ctx.country}`, `Includes ${benefit}`],
        ["Delaware entity intent & founder KYC verification"],
        readiness,
      );
    default:
      return buildFit(
        "potential_fit",
        80,
        `This startup perk is open globally to ${ctx.stageText.toLowerCase()} startups in ${ctx.country} (${benefit}).`,
        [`Global perk eligibility for ${ctx.country}`],
        ["Verify company domain and workspace eligibility"],
        readiness,
      );
  }
}

function stageTextOrLower(text: string): string {
  return text ? `${text[0].toUpperCase()}${text.slice(1)}` : "Early-stage";
}

function assessDirectory(opportunity: OfficialOpportunity, ctx: ReturnType<typeof classifyProfile>, profile: MatchingProfile): OpportunityFit {
  const benefit = opportunity.valueHighlight ?? "indexed startup directory listing";
  const readiness = profile.readinessScore;
  const hasSoftwareSignal = ctx.isSoftwareOnly || ctx.isDeepTech || /\b(software|saas|ai|app|tool|platform|api|dashboard)\b/.test(ctx.summaryText);

  switch (opportunity.slug) {
    case "saashub":
      if (ctx.isLifeSciences && !hasSoftwareSignal) {
        return buildFit(
          "mismatch",
          24,
          `SaaSHub exclusively lists software, developer tools, and SaaS alternatives; non-software ${ctx.sectorText.toLowerCase()} ventures are outside scope.`,
          [],
          ["Live software or SaaS product URL"],
          readiness,
        );
      }
      if (ctx.normStage === "idea" && !profile.websiteUrl) {
        return buildFit(
          "review_required",
          60,
          `SaaSHub requires a live product website and software category before indexing (${benefit}).`,
          [`Global software visibility for ${ctx.country}`],
          ["Public product URL"],
          readiness,
        );
      }
      return buildFit(
        "potential_fit",
        90,
        `${ctx.sectorText} at ${ctx.stageText.toLowerCase()} matches SaaSHub’s software alternatives directory (${benefit}).`,
        [`Global directory open for ${ctx.country}`, `Software/product profile fits ${benefit}`],
        ["Public product URL and category tags"],
        readiness,
      );
    case "betalist":
    case "launching-next":
      if (ctx.normStage === "scaling") {
        return buildFit(
          "review_required",
          62,
          `${opportunity.name} focuses on pre-launch and early-stage products rather than scaling companies (${benefit}).`,
          [`Global startup directory for ${ctx.country}`],
          ["Early-stage or newly launched product criteria"],
          readiness,
        );
      }
      return buildFit(
        "potential_fit",
        86,
        `${ctx.stageText} in ${ctx.country} fits ${opportunity.name}’s early-adopter launch directory (${benefit}).`,
        [`Early-stage launch stage aligns`, `Includes ${benefit}`],
        ["Working landing page and 60-character tagline"],
        readiness,
      );
    case "product-hunt":
    case "microlaunch":
      if (ctx.normStage === "idea" && !profile.websiteUrl) {
        return buildFit(
          "review_required",
          64,
          `${opportunity.name} requires a shipped landing page, beta, or demo link to schedule a launch (${benefit}).`,
          [`Global maker launchpad open to ${ctx.country}`],
          ["Live product URL or interactive demo"],
          readiness,
        );
      }
      return buildFit(
        "potential_fit",
        89,
        `Your ${ctx.stageText.toLowerCase()} startup in ${ctx.country} is a strong match for ${opportunity.name} (${benefit}).`,
        [`Global maker discovery in ${ctx.country}`, `High-authority distribution: ${benefit}`],
        ["Maker tagline, product screenshots, and launch assets"],
        readiness,
      );
    default:
      return buildFit(
        "potential_fit",
        85,
        `${opportunity.name} accepts global ${ctx.stageText.toLowerCase()} startups from ${ctx.country} (${benefit}).`,
        [`Global directory open for ${ctx.country}`, `Includes ${benefit}`],
        ["Company summary, logo, and public URL"],
        readiness,
      );
  }
}

export function assessOpportunity(opportunity: OfficialOpportunity, profile: MatchingProfile | null): OpportunityFit {
  if (!profile) {
    return {
      status: "confirm_profile",
      explanation: "Confirm your startup’s country, stage and sector to get a fit explanation.",
      fitScore: 0,
      reasons: [],
      missingCriteria: ["Startup country, stage, and sector"],
    };
  }

  const ctx = classifyProfile(profile);
  const readiness = profile.readinessScore;
  // Reviewed edits can change terms that the checked-in seed rules describe.
  const seedSlug = opportunity.catalogVersion && !opportunity.catalogSeed ? null : opportunity.slug;

  if (opportunity.kind === "cloud_credits" && (!opportunity.catalogVersion || opportunity.catalogSeed)) {
    return assessPerk(opportunity, ctx, profile);
  }
  if (opportunity.kind === "directory" && (!opportunity.catalogVersion || opportunity.catalogSeed)) {
    return assessDirectory(opportunity, ctx, profile);
  }

  switch (seedSlug) {
    case "y-combinator":
      return buildFit(
        "potential_fit",
        ctx.normStage === "scaling" ? 72 : 88,
        `YC accepts applications worldwide, including from ${ctx.country}. Check the in-person and full-time participation terms.`,
        [`Global intake includes ${ctx.country}`, `${ctx.stageText} fits YC batch range`],
        ["Full-time commitment & qualifying parent jurisdiction upon funding"],
        readiness,
      );
    case "peak-xv-surge":
      return ctx.normStage === "scaling"
        ? buildFit(
            "review_required",
            54,
            "Surge describes an early-stage focus. Check whether your current scaling stage fits its thesis.",
            ["Global/India market coverage"],
            ["Confirm early-stage round compatibility"],
            readiness,
          )
        : buildFit(
            "potential_fit",
            ctx.inIndia || ctx.isSoftwareOnly || ctx.isDeepTech ? 86 : 78,
            `${ctx.stageText} aligns with Surge’s early-stage focus. Check the thesis for your market and prepare a deck or demo.`,
            [`${ctx.stageText} aligns with Surge early-stage thesis`, "Rolling review accepts pitch deck or product demo"],
            ["Market thesis confirmation"],
            readiness,
          );
    case "entrepreneur-first-bangalore":
      return buildFit(
        "review_required",
        ctx.inIndia && (ctx.normStage === "idea" || ctx.normStage === "prototype") ? 74 : 52,
        "EF Bangalore assesses individual founders. Check your own location and ability to participate in person and full-time.",
        ["Individual founders considered pre-company"],
        ["Applicant location & full-time in-person Bengaluru availability"],
        readiness,
      );
    case "sosv-hax":
      if (ctx.isHardTech && (ctx.normStage === "idea" || ctx.normStage === "prototype")) {
        return buildFit(
          "potential_fit",
          88,
          `${ctx.sectorText} and ${ctx.stageText.toLowerCase()} align with this pre-seed track. Check the team, incorporation and on-site requirements.`,
          ["Hard-tech/engineering matches HAX thesis", `${ctx.stageText} matches pre-seed intake`],
          ["Two co-founders & U.S./on-site program alignment"],
          readiness,
        );
      }
      if (ctx.isSoftwareOnly) {
        return buildFit(
          "mismatch",
          22,
          `SOSV HAX is a hard-tech and robotics accelerator; pure ${ctx.sectorText.toLowerCase()} software startups fall outside its hardware mandate.`,
          [],
          ["Physical hard-tech, robotics, or industrial engineering product"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        54,
        `Your profile lists ${ctx.sectorText} at ${ctx.stageText.toLowerCase()}. Review the track’s science, stage and participation requirements.`,
        ["Worldwide applicants accepted"],
        ["Confirm hard-tech prototype scope and pre-seed stage"],
        readiness,
      );
    case "sosv-indiebio":
      if (ctx.isLifeSciences && (ctx.normStage === "idea" || ctx.normStage === "prototype")) {
        return buildFit(
          "potential_fit",
          88,
          `${ctx.sectorText} and ${ctx.stageText.toLowerCase()} align with this pre-seed track. Check the team, incorporation and on-site requirements.`,
          ["Life-sciences matches IndieBio thesis", `${ctx.stageText} matches pre-seed intake`],
          ["Two co-founders & on-site New York/San Francisco participation"],
          readiness,
        );
      }
      if (ctx.isSoftwareOnly) {
        return buildFit(
          "mismatch",
          22,
          `SOSV IndieBio backs life-sciences and biotech startups; pure ${ctx.sectorText.toLowerCase()} software ventures are outside its scope.`,
          [],
          ["Life-sciences or biotechnology product scope"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        50,
        `Your profile lists ${ctx.sectorText} at ${ctx.stageText.toLowerCase()}. Review the track’s science, stage and participation requirements.`,
        ["Worldwide applicants accepted"],
        ["Confirm life-science validation & pre-seed stage"],
        readiness,
      );
    case "antler-india":
      return ctx.inIndia && (ctx.normStage === "idea" || ctx.normStage === "prototype")
        ? buildFit(
            "potential_fit",
            84,
            "Antler India works with founders at the earliest stages. Check the requirements for the current India residency or direct investment route.",
            ["India geography aligns with Antler India", `${ctx.stageText} fits day-zero residency`],
            ["Verify current India residency dates"],
            readiness,
          )
        : buildFit(
            "review_required",
            ctx.inIndia ? 58 : 38,
            "Antler India describes an early-stage focus. Check the relevant India route for your location and stage.",
            ctx.inIndia ? ["India geography aligns"] : [],
            ["Confirm India location & early-stage cohort route"],
            readiness,
          );
    case "birac-big":
      if (!ctx.isLifeSciences) {
        return buildFit(
          "mismatch",
          18,
          `BIRAC BIG exclusively funds biotechnology and life-science proof-of-concept ventures; ${ctx.sectorText} is outside its biotech mandate.`,
          [],
          ["Biotechnology or life-sciences commercialization scope"],
          readiness,
        );
      }
      if (!ctx.inIndia) {
        return buildFit(
          "mismatch",
          20,
          `BIRAC BIG requires an Indian-registered company or LLP with ≥51% resident Indian ownership, whereas your profile lists ${ctx.country}.`,
          ["Life-sciences focus matches BIRAC BIG scope"],
          ["Indian registration & ≥51% resident Indian ownership"],
          readiness,
        );
      }
      if (ctx.normStage === "scaling") {
        return buildFit(
          "review_required",
          54,
          "Your life-sciences focus matches BIRAC BIG, though the scheme funds biotech ideation-to-proof-of-concept rather than scaling ventures.",
          ["India location & biotech sector align"],
          ["Ideation-to-PoC stage & <5-year incorporation limit"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        84,
        "Your life-sciences focus aligns with the published biotech scope. Check incorporation (<5 years), ≥51% Indian ownership, Project Leader and lab access requirements.",
        [`India geography aligns with BIRAC BIG`, `Life-sciences sector matches BIG biotech scope`, `${ctx.stageText} fits ideation-to-PoC focus`],
        ["Company/LLP registered in India within 5 years & ≥51% Indian ownership", "Lab access or incubator affiliation"],
        readiness,
      );
    case "iitm-bioincubator":
      if (!ctx.isLifeSciences) {
        return buildFit(
          "mismatch",
          20,
          `IIT Madras Bioincubator serves biotechnology and life-science R&D ventures rather than ${ctx.sectorText}.`,
          [],
          ["Biotech or life-science R&D focus"],
          readiness,
        );
      }
      if (!ctx.inIndia) {
        return buildFit(
          "mismatch",
          22,
          `IIT Madras Bioincubator incubates India-based biotech ventures, whereas your profile lists ${ctx.country}.`,
          ["Life-sciences focus aligns"],
          ["India incorporation & Chennai incubation alignment"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        80,
        "Your life-sciences focus aligns with IIT Madras Bioincubator. Confirm entity requirements and Chennai R&D lab incubation terms.",
        ["India location & biotech R&D align"],
        ["Confirm IITM bioincubation eligibility and current intake"],
        readiness,
      );
    case "idex-open-challenge":
      if (!ctx.inIndia) {
        return buildFit(
          "mismatch",
          15,
          `iDEX Open Challenge is restricted to Indian DPIIT-recognized startups, qualifying Indian MSMEs, or Indian innovators with majority Indian stake.`,
          [],
          ["Indian entity with majority Indian stake"],
          readiness,
        );
      }
      if (ctx.isSoftwareOnly && !/\b(defen[cs]e|aerospace|drone|radar|cyber|surveillance|military|autonomous)\b/.test(ctx.summaryText)) {
        return buildFit(
          "mismatch",
          24,
          `iDEX Open Challenge funds Indian defence and aerospace innovations; general ${ctx.sectorText} software without a defence problem statement is ineligible.`,
          ["India eligibility matches"],
          ["Indian defence or aerospace problem fit"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        ctx.isHardTech || ctx.isDeepTech ? 76 : 58,
        `Your startup is based in ${ctx.country}. Check iDEX’s defence/aerospace problem statement fit, DPIIT/MSME eligibility and majority Indian ownership conditions.`,
        ["India geography matches iDEX", "Technology profile eligible for defence/dual-use review"],
        ["Defence or aerospace problem fit & majority Indian stake"],
        readiness,
      );
    case "karnataka-elevate-nxt":
      if (!ctx.inIndia) {
        return buildFit(
          "mismatch",
          18,
          `Karnataka ELEVATE NxT requires an eligible independent Indian entity, whereas your profile lists ${ctx.country}.`,
          [],
          ["Indian legal entity registration"],
          readiness,
        );
      }
      if (ctx.isSoftwareOnly) {
        return buildFit(
          "mismatch",
          26,
          `Karnataka ELEVATE NxT requires qualifying deep-tech innovation rather than standard commercial ${ctx.sectorText}.`,
          ["India geography matches"],
          ["Deep-tech R&D or patentable technical basis"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        ctx.isDeepTech || ctx.isLifeSciences ? 78 : 58,
        `Your startup is based in ${ctx.country}. Check ELEVATE NxT deep-tech qualification, Karnataka entity conditions, revenue limits and prior grant history.`,
        ["India location matches", "Deep-tech focus aligns with ELEVATE NxT"],
        ["Karnataka terms, revenue limits & notarized affidavit"],
        readiness,
      );
    case "nidhi-prayas":
      if (!ctx.inIndia) {
        return buildFit(
          "mismatch",
          16,
          `DST NIDHI PRAYAS 2.0 supports India-based innovators and startups, whereas your profile lists ${ctx.country}.`,
          [],
          ["Indian innovator or startup eligibility"],
          readiness,
        );
      }
      if (ctx.isSoftwareOnly) {
        return buildFit(
          "mismatch",
          20,
          `DST NIDHI PRAYAS funds physical hardware and engineering prototypes rather than pure ${ctx.sectorText} software.`,
          ["India geography matches"],
          ["Physical hardware or engineering prototype scope"],
          readiness,
        );
      }
      if (ctx.normStage === "scaling") {
        return buildFit(
          "mismatch",
          28,
          "DST NIDHI PRAYAS supports idea-to-functional-prototype stage ventures rather than scaling companies.",
          ["India geography matches"],
          ["Idea-to-prototype stage requirement"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        ctx.isHardTech ? 80 : 62,
        "Check participating PRAYAS centres for hardware prototyping eligibility and centre-specific call windows.",
        ["India location & early prototype focus align"],
        ["Participating PRAYAS centre call & BOM/prototype plan"],
        readiness,
      );
    case "meity-tide-iiith":
      if (!ctx.inIndia) {
        return buildFit(
          "mismatch",
          18,
          `MeitY TIDE 2.0 at CIE IIIT Hyderabad backs India-based innovators and deep-tech startups, whereas your profile lists ${ctx.country}.`,
          [],
          ["Indian startup or innovator eligibility"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        ctx.isDeepTech || ctx.isSoftwareOnly ? 74 : 56,
        "IIITH publishes different EIR and startup tracks. Compare your stage with company formation, graduate-founder, research and lab-support terms for the relevant track.",
        ["India geography aligns with CIE IIITH"],
        ["Track-specific EIR vs deep-tech startup criteria"],
        readiness,
      );
    case "startup-india-seed-fund":
      if (!ctx.inIndia) {
        return buildFit(
          "mismatch",
          15,
          `Startup India Seed Fund Scheme requires DPIIT recognition in India and ≥51% Indian promoter shareholding.`,
          [],
          ["Indian incorporation & DPIIT recognition"],
          readiness,
        );
      }
      if (ctx.normStage === "scaling") {
        return buildFit(
          "mismatch",
          24,
          "Startup India Seed Fund targets proof-of-concept and early commercialization within 2 years of incorporation, not scaling startups.",
          ["India geography matches"],
          ["Incorporated ≤2 years & early PoC/trial stage"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        48,
        `Your startup is based in ${ctx.country}. Check DPIIT recognition, <2-year incorporation limits, and note that the recorded SISFS portal window closed May 31, 2026.`,
        ["India location matches DPIIT geographic scope"],
        ["DPIIT recognition & ≤2-year incorporation", "Recorded SISFS intake window closed May 31, 2026"],
        readiness,
      );
    case "startuptn-gi-challenge":
      if (!ctx.inIndia) {
        return buildFit(
          "mismatch",
          18,
          `StartupTN GI Challenge targets startups, MSMEs and researchers solving Tamil Nadu GI ecosystem problems.`,
          [],
          ["India / Tamil Nadu GI ecosystem alignment"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        58,
        "Check how your startup addresses one of the published GI ecosystem problems and which applicant category you qualify for.",
        ["India eligibility matches"],
        ["Selected GI ecosystem problem statement"],
        readiness,
      );
    case "google-for-startups-india":
      if (!ctx.inIndia) {
        return buildFit(
          "mismatch",
          20,
          `Google for Startups Accelerator India requires an India-headquartered startup, whereas your profile lists ${ctx.country}.`,
          [],
          ["India headquarters"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        ctx.normStage === "idea" ? 46 : 70,
        `Your startup is based in ${ctx.country}. Confirm legal headquarters, AI-first focus and current cohort requirements.`,
        ["India geography matches"],
        ["Seed–Series A traction, AI-first focus & next open cohort"],
        readiness,
      );
    default: {
      const indiaOnly = /\bindia\b|hyderabad|mumbai|bengaluru|chennai|kerala|odisha|ahmedabad|pune/i.test(opportunity.location)
        && !/\b(worldwide|global|international)\b/i.test(opportunity.location);
      if (!opportunity.catalogVersion && indiaOnly && !ctx.inIndia) {
        return buildFit(
          "mismatch",
          22,
          `${opportunity.name} focuses on India-based ventures (${opportunity.location}), whereas your profile lists ${ctx.country}.`,
          [],
          ["India location or incorporation eligibility"],
          readiness,
        );
      }
      if (!opportunity.catalogVersion && opportunity.slug === "nidhi-eir" && ctx.normStage === "scaling") {
        return buildFit(
          "mismatch",
          25,
          "DST NIDHI-EIR supports pre-startup ideation entrepreneurs rather than scaling companies.",
          ["India geography aligns"],
          ["Pre-startup ideation stage"],
          readiness,
        );
      }
      if (!opportunity.catalogVersion && opportunity.slug === "ccamp-climate"
        && ctx.isSoftwareOnly && !/\b(climate|agri|health|bio|sustainab|energy|carbon|water)\b/.test(ctx.summaryText)) {
        return buildFit(
          "mismatch",
          22,
          "C-CAMP Climate Solutions targets climate intersections with health, agriculture, or environment rather than general commercial software.",
          [],
          ["Climate, agri, health, or sustainability technology scope"],
          readiness,
        );
      }
      return buildFit(
        "review_required",
        ctx.inIndia ? 60 : 52,
        `Your confirmed profile describes ${ctx.sectorText.toLowerCase()} at ${ctx.stageText.toLowerCase()} in ${ctx.country}. Compare it with the published requirements below.`,
        [`Profile location (${ctx.country}) checked against ${opportunity.location}`],
        ["Confirm published requirements and current intake window"],
        readiness,
      );
    }
  }
}

export function canPrepareOpportunity(opportunity: OfficialOpportunity, profile: MatchingProfile | null, now = Date.now()) {
  return profile !== null && getOpportunityAvailability(opportunity, now) === "open"
    && assessOpportunity(opportunity, profile).status !== "mismatch";
}

const additionalPrompts: Record<string, string[]> = {
  "y-combinator": ["Founder commitment and availability for the in-person batch", "Demo link and current product progress"],
  "peak-xv-surge": ["Pitch deck or demo link", "Market and evidence of demand", "Founder contact details for the official form"],
  "entrepreneur-first-bangalore": ["Individual founder background and work you have built", "Availability for the Bangalore program and San Francisco phase"],
  "sosv-hax": ["Hard-tech prototype and technical risks", "Manufacturing milestones and on-site availability"],
  "sosv-indiebio": ["Life-science development stage and validation evidence", "Lab milestones and on-site availability"],
  "idex-open-challenge": ["Official problem selected", "Applicant route and Indian eligibility documentation"],
  "startuptn-gi-challenge": ["Selected GI ecosystem problem statement", "Applicant category and relevant field evidence"],
  "karnataka-elevate-nxt": ["Deep-tech evidence and eligible entity details", "Revenue and prior ELEVATE grant history"],
  "aws-activate": ["Company website URL and AWS account ID", "Activate Provider Org ID if applying for Portfolio tier"],
  "google-cloud-startups": ["Company domain and Google Cloud billing account ID", "Current funding status for Start vs Scale/AI tier"],
  "microsoft-for-startups": ["Software product description and LinkedIn founder profile", "Active GitHub or Azure workload overview"],
  "notion-startups": ["New Notion workspace ID and company domain", "Partner referral code if applicable"],
  "stripe-atlas-perks": ["Founders’ legal names and equity split", "Delaware C-Corp vs LLC formation choice"],
  "product-hunt": ["60-character tagline and product gallery media", "Maker profile and launch-day description"],
  "betalist": ["Product landing page URL and 1-sentence pitch", "Founder email for queue review"],
  "indie-hackers": ["Product tagline, revenue/stage milestone, and website URL"],
  "f6s": ["Startup profile summary, team roles, and pitch deck link"],
  "saashub": ["Software category tags, key competitors, and product URL"],
  "wellfound": ["Company domain, founding team bios, and fundraising stage"],
  "launching-next": ["Startup summary, target audience, and product URL"],
  "microlaunch": ["Short product pitch, category, and live demo URL"],
};

export type AssessmentEvidence = {
  description?: string;
  traction?: string;
  founderFit?: string;
  differentiation?: string;
  fundingOutcome?: string;
};

export type PacketPreparation = { body: string; review: string[] };

export function preparePacket(
  opportunity: OfficialOpportunity,
  profile: ConfirmedStartup,
  assessment: AssessmentEvidence,
): PacketPreparation {
  const reviews = [...(additionalPrompts[opportunity.slug] ?? ["Explain how you meet the official program criteria"])];
  const confirmed = [
    `Startup: ${profile.name}`,
    `Based in: ${profile.country}`,
    `Stage: ${stages[profile.stage]}`,
    `Sector: ${sectors[profile.sector]}`,
    `Description: ${profile.description}`,
  ];
  const assessmentDescription = cleanFounderText(assessment.description, 1500);
  const answers = [
    ["Startup context", assessmentDescription === profile.description ? undefined : assessmentDescription],
    ["Traction", assessment.traction],
    ["Founder experience", assessment.founderFit],
    ["Differentiation", assessment.differentiation],
    ["Funding goals and use of funds", assessment.fundingOutcome],
  ] as const;
  const excerpts = [];
  for (const [label, value] of answers) {
    const text = cleanFounderText(value, 1500);
    if (text) excerpts.push(`${label}: ${text}`);
    else if (label !== "Startup context") reviews.push(label);
  }

  return {
    body: [`Application draft for ${opportunity.name}`, "Founder-confirmed startup profile", confirmed.join("\n"),
      ...(excerpts.length ? ["Founder’s saved assessment answers — review for accuracy", excerpts.join("\n\n")] : []),
    ].join("\n\n"),
    review: reviews,
  };
}
