"use client";

export type StartupProgramStage =
  | "Idea or Patent"
  | "Prototype"
  | "Early Revenue"
  | "Scaling";

export type StartupProgramFormat = "Remote" | "Hybrid" | "In-person";

export type StartupProgram = {
  id: string;
  name: string;
  slug: string;
  workflow_slug: string;
  program_type: string;
  organization_type: string;
  short_description: string;
  investment_thesis: string;
  website_url: string;
  apply_url: string;
  profile_url: string;
  logo_url: string;
  favicon_url: string;
  applications_open: boolean;
  application_deadline: string | null;
  rolling_applications: boolean;
  program_status: string;
  hq_country: string;
  hq_city: string;
  hq_region: string;
  operating_geographies: string[];
  program_format: StartupProgramFormat;
  relocation_required: boolean;
  target_geographies: string[];
  sector_agnostic: boolean;
  primary_sectors: string[];
  secondary_sectors: string[];
  industry_tags: string[];
  business_model_tags: string[];
  stages_supported: StartupProgramStage[];
  minimum_stage: StartupProgramStage;
  maximum_stage: StartupProgramStage;
  cash_investment_min: number | null;
  cash_investment_max: number | null;
  currency: string;
  equity_min_pct: number | null;
  equity_max_pct: number | null;
  equity_type: string | null;
  equity_free: boolean;
  follow_on_available: boolean;
  grant_amount_min: number | null;
  grant_amount_max: number | null;
  credits_value: number | null;
  perks_summary: string;
  program_duration_weeks: number | null;
  cohort_based: boolean;
  next_cohort_date: string | null;
  demo_day: boolean;
  mentorship_model: string;
  curriculum_focus: string[];
  founder_profile_fit: string;
  notable_alumni: string[];
  portfolio_count: number | null;
  source_url: string;
  ranking_score: number;
  editorial_score: number;
  display_geography_chips: string[];
  display_check_range: string;
  display_stage_chips: StartupProgramStage[];
  display_thesis_snippet: string;
  display_primary_cta: string;
  display_secondary_cta: string;
  display_badges: string[];
};

export type StartupProgramSuggestion = {
  id: string;
  type: "Sectors" | "Program names" | "Tags / themes";
  label: string;
  query: string;
  helperText?: string;
  appliedFilters?: Partial<StartupProgramFilters>;
};

export type StartupProgramFilters = {
  q: string;
  geography: string;
  stage: string;
  checkSize: string;
  sector: string;
  programType: string;
  equityFree: string;
  applicationsOpen: string;
  format: string;
};

// Main array loaded dynamically on client mount
export let startupPrograms: StartupProgram[] = [];

const sectorSuggestions: StartupProgramSuggestion[] = [
  {
    id: "sector-fintech",
    type: "Sectors",
    label: "fintech",
    query: "fintech",
    helperText: "Includes: payments, banking, lending, insurance, compliance",
    appliedFilters: { sector: "Fintech" },
  },
  {
    id: "sector-saas",
    type: "Sectors",
    label: "SaaS",
    query: "SaaS",
    helperText: "Includes: B2B SaaS, workflow software, developer tools, infrastructure",
    appliedFilters: { sector: "SaaS" },
  },
  {
    id: "sector-commerce",
    type: "Sectors",
    label: "future of commerce",
    query: "future of commerce",
    helperText: "Includes: future of commerce, e-commerce, D2C, retail, CPG, brands",
    appliedFilters: { sector: "Future of commerce" },
  },
  {
    id: "sector-ai",
    type: "Sectors",
    label: "AI",
    query: "AI",
    helperText: "Includes: AI, genAI, ML, computer vision, big data, LLM, agents",
    appliedFilters: { sector: "AI" },
  },
  {
    id: "sector-b2c",
    type: "Sectors",
    label: "B2C",
    query: "B2C",
    helperText: "Includes: B2C, consumer, prosumer, B2B2C",
  },
  {
    id: "sector-web3",
    type: "Sectors",
    label: "web3",
    query: "web3",
    helperText: "Includes: crypto, web3, token networks, onchain tooling",
    appliedFilters: { sector: "Web3" },
  },
  {
    id: "sector-climate",
    type: "Sectors",
    label: "climate",
    query: "climate",
    helperText: "Includes: energy, climate, carbon, industrial decarbonization",
    appliedFilters: { sector: "Climate" },
  },
  {
    id: "sector-biotech",
    type: "Sectors",
    label: "biotech",
    query: "biotech",
    helperText: "Includes: biotech, synthetic biology, therapeutics, diagnostics",
    appliedFilters: { sector: "Biotech" },
  },
];

const tagSuggestions: StartupProgramSuggestion[] = [
  {
    id: "tag-india",
    type: "Tags / themes",
    label: "accelerators in India",
    query: "accelerators in India",
    helperText: "Includes: Surge, India Accelerator, Axilor, T-Hub, JioGenNext",
    appliedFilters: { q: "accelerator", geography: "India", programType: "Accelerator" },
  },
  {
    id: "tag-equity-free",
    type: "Tags / themes",
    label: "equity-free programs",
    query: "equity-free programs",
    helperText: "Includes: MassChallenge, Startup Chile, Google for Startups, StartX",
    appliedFilters: { q: "equity-free", equityFree: "true" },
  },
  {
    id: "tag-remote",
    type: "Tags / themes",
    label: "remote-first programs",
    query: "remote-first programs",
    helperText: "Includes: EWOR, Forum Ventures, Outlier Ventures, NFX",
    appliedFilters: { q: "remote", format: "Remote" },
  },
  {
    id: "tag-deeptech",
    type: "Tags / themes",
    label: "deeptech accelerators",
    query: "deeptech accelerators",
    helperText: "Includes: HAX, IndieBio, CDL, Endless Frontier Labs",
    appliedFilters: { q: "deeptech", sector: "Deeptech", programType: "Accelerator" },
  },
];

export const startupProgramsFilterOptions = {
  geography: ["All geographies", "India", "United States", "Europe", "Singapore", "Remote", "Latin America"],
  stage: ["All stages", "Idea or Patent", "Prototype", "Early Revenue", "Scaling"],
  checkSize: [
    "All checks",
    "Under $100k",
    "$100k to $500k",
    "$500k+",
    "Equity-free / grants",
    "Varies",
  ],
  sector: [
    "All sectors",
    "AI",
    "SaaS",
    "Fintech",
    "Future of commerce",
    "Climate",
    "Biotech",
    "Web3",
    "Proptech",
    "Deeptech",
  ],
  programType: [
    "All program types",
    "Accelerator",
    "Incubator",
    "Fellowship",
    "Venture Studio",
    "Program",
  ],
  equityFree: ["All equity models", "Equity-free only"],
  applicationsOpen: ["All application states", "Applications open"],
  format: ["All formats", "Remote", "Hybrid", "In-person"],
} as const;

export const defaultStartupProgramFilters: StartupProgramFilters = {
  q: "",
  geography: "",
  stage: "",
  checkSize: "",
  sector: "",
  programType: "",
  equityFree: "",
  applicationsOpen: "",
  format: "",
};

function normalize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/s+/g, " ")
    .trim();
}

function normalizeFilterValue(value: string) {
  return value.trim().toLowerCase();
}

function stemToken(token: string) {
  if (token.endsWith("ies") && token.length > 4) {
    return `${token.slice(0, -3)}y`;
  }
  if (token.endsWith("s") && token.length > 4) {
    return token.slice(0, -1);
  }
  return token;
}

function tokenize(value: string) {
  return Array.from(
    new Set(
      normalize(value)
        .split(" ")
        .filter((token) => token && !QUERY_STOP_WORDS.has(token))
        .map(stemToken),
    ),
  );
}

const QUERY_ALIASES: Record<string, string[]> = {
  "future of commerce": ["ecommerce", "retail", "d2c", "brand", "commerce"],
  "equity free": ["grant", "credit", "equityfree"],
  "equity-free": ["grant", "credit", "equityfree"],
  "remote first": ["remote"],
  "remote-first": ["remote"],
  "accelerators in india": ["accelerator", "india"],
  "deeptech accelerators": ["deeptech", "accelerator"],
};
const QUERY_STOP_WORDS = new Set(["and", "for", "in", "of", "the", "to"]);

function getExpandedQueryTokens(value: string) {
  const normalized = normalize(value);
  const tokens = [...tokenize(value)];

  for (const [phrase, aliases] of Object.entries(QUERY_ALIASES)) {
    if (!normalized.includes(phrase)) {
      continue;
    }
    for (const alias of aliases) {
      tokens.push(...tokenize(alias));
    }
  }

  return Array.from(new Set(tokens));
}

function getSearchDocument(program: StartupProgram) {
  return [
    program.name,
    program.program_type,
    program.organization_type,
    program.short_description,
    program.investment_thesis,
    program.hq_country,
    program.hq_city,
    program.hq_region,
    program.operating_geographies.join(" "),
    program.target_geographies.join(" "),
    program.primary_sectors.join(" "),
    program.secondary_sectors.join(" "),
    program.industry_tags.join(" "),
    program.business_model_tags.join(" "),
    program.stages_supported.join(" "),
    program.founder_profile_fit,
    program.notable_alumni.join(" "),
    program.perks_summary,
    program.display_thesis_snippet,
    program.display_badges.join(" "),
  ].join(" ");
}

function getCheckBucket(program: StartupProgram) {
  if (program.equity_free) return "Equity-free / grants";
  const max = program.cash_investment_max ?? program.grant_amount_max ?? program.credits_value ?? null;
  if (max == null) return "Varies";
  if (max < 100000) return "Under $100k";
  if (max <= 500000) return "$100k to $500k";
  return "$500k+";
}

function scoreProgram(program: StartupProgram, query: string) {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) {
    return program.ranking_score * 10 + program.editorial_score;
  }

  const document = getSearchDocument(program);
  const tokens = new Set(tokenize(document));
  const name = normalize(program.name);
  const queryTokens = getExpandedQueryTokens(query);
  let score = program.ranking_score * 10 + program.editorial_score;

  if (name.includes(normalizedQuery)) {
    score += 150;
  }
  if (normalize(document).includes(normalizedQuery)) {
    score += 40;
  }

  for (const token of queryTokens) {
    if (tokens.has(token)) {
      score += 24;
    } else if (document.includes(token)) {
      score += 10;
    }
  }

  return score;
}

export function filterStartupPrograms(filters: StartupProgramFilters, programList: StartupProgram[] = startupPrograms) {
  const query = normalize(filters.q);
  const queryTokens = getExpandedQueryTokens(filters.q);

  return programList
    .filter((program) => {
      const document = getSearchDocument(program);
      const tokens = new Set(tokenize(document));
      const matchedTokenCount = queryTokens.filter(
        (token) => tokens.has(token) || document.includes(token)
      ).length;

      if (query && !document.includes(query) && matchedTokenCount === 0) {
        return false;
      }

      if (filters.geography) {
        const geography = normalizeFilterValue(filters.geography);
        const geographyFields = [
          program.hq_country,
          program.hq_city,
          program.hq_region,
          ...program.operating_geographies,
          ...program.target_geographies,
          ...program.display_geography_chips,
        ]
          .join(" ")
          .toLowerCase();

        if (!geographyFields.includes(geography)) return false;
      }

      if (filters.stage && !program.stages_supported.includes(filters.stage as StartupProgramStage)) {
        return false;
      }

      if (filters.checkSize && getCheckBucket(program) !== filters.checkSize) {
        return false;
      }

      if (filters.sector) {
        const sector = normalizeFilterValue(filters.sector);
        const sectorFields = [
          ...program.primary_sectors,
          ...program.secondary_sectors,
          ...program.industry_tags,
          ...program.business_model_tags,
        ]
          .join(" ")
          .toLowerCase();

        if (!sectorFields.includes(sector)) return false;
      }

      if (
        filters.programType &&
        normalizeFilterValue(program.program_type) !== normalizeFilterValue(filters.programType)
      ) {
        return false;
      }

      if (filters.equityFree === "true" && !program.equity_free) {
        return false;
      }

      if (filters.applicationsOpen === "true" && !program.applications_open) {
        return false;
      }

      if (filters.format && normalizeFilterValue(program.program_format) !== normalizeFilterValue(filters.format)) {
        return false;
      }

      return true;
    })
    .sort((left, right) => scoreProgram(right, filters.q) - scoreProgram(left, filters.q));
}

export function getStartupProgramSuggestions(query: string, programList: StartupProgram[] = startupPrograms) {
  const normalized = normalize(query);

  const programSuggestions: StartupProgramSuggestion[] = programList.map((program) => ({
    id: `program-${program.slug}`,
    type: "Program names",
    label: program.name,
    query: program.name,
    helperText: `${program.program_type} · ${program.hq_country}`,
  }));

  const allSuggestions = [...sectorSuggestions, ...programSuggestions, ...tagSuggestions];

  const filtered = normalized
    ? allSuggestions.filter((suggestion) => {
        const helper = normalize(suggestion.helperText ?? "");
        return (
          normalize(suggestion.label).includes(normalized) ||
          normalize(suggestion.query).includes(normalized) ||
          helper.includes(normalized)
        );
      })
    : allSuggestions;

  const groups: StartupProgramSuggestion["type"][] = ["Sectors", "Program names", "Tags / themes"];

  return groups
    .map((group) => ({
      type: group,
      items: filtered
        .filter((item) => item.type === group)
        .slice(0, group === "Program names" ? Number.MAX_SAFE_INTEGER : 4),
    }))
    .filter((group) => group.items.length > 0);
}

export function buildStartupProgramSearchHref(
  filters: StartupProgramFilters,
  basePath = "/search",
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      params.set(key, value);
    }
  }
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function buildStartupProgramFiltersFromParams(searchParams: URLSearchParams): StartupProgramFilters {
  return {
    q: searchParams.get("q") ?? "",
    geography: searchParams.get("geography") ?? "",
    stage: searchParams.get("stage") ?? "",
    checkSize: searchParams.get("checkSize") ?? "",
    sector: searchParams.get("sector") ?? "",
    programType: searchParams.get("programType") ?? "",
    equityFree: searchParams.get("equityFree") ?? "",
    applicationsOpen: searchParams.get("applicationsOpen") ?? "",
    format: searchParams.get("format") ?? "",
  };
}

export function getStartupProgramBySlug(slug: string, programList: StartupProgram[] = startupPrograms) {
  return programList.find((program) => program.slug === slug) ?? null;
}

export function getStartupProgramByWorkflowSlug(workflowSlug: string, programList: StartupProgram[] = startupPrograms) {
  return programList.find((program) => program.workflow_slug === workflowSlug) ?? null;
}
