/**
 * Shared vocabulary values without Zod (docs/ARCHITECTURE.md §2): every const tuple, its TS type and the plain records
 * built from them. Browser code imports these from "@foundmill/shared/constants" so that a page needing `MODULE_TABS`
 * or `CHANNEL_META` does not download Zod. The Zod enums of the same names live in ./types and are built from these
 * tuples; "@foundmill/shared" exports both. Never redeclare these elsewhere.
 */
import { IMPORT_TOOLS } from "./import-routes";

export const GAME_MODES = ["live", "personal"] as const;
export type GameMode = (typeof GAME_MODES)[number];

export const BUSINESS_MODES = ["augmented", "assisted", "automated"] as const;
export type BusinessMode = (typeof BUSINESS_MODES)[number];
export const DEFAULT_BUSINESS_MODE: BusinessMode = "assisted";

export const PLAN_TIERS = ["free", "pro", "scale"] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const MODEL_BILLING = ["byok", "credits"] as const;
export type ModelBilling = (typeof MODEL_BILLING)[number];

/**
 * Who funds a business's agent work (0104, `businesses.funding_source`): the month's credits on the platform's key, the
 * founder's own API key (`model_billing = byok`), or the founder's own AI plan at a provider (off: `FLAGS.ownPlanFunding`,
 * packages/config, and no provider is integrated). The first two follow `model_billing`; only `own_plan` is set directly.
 */
export const FUNDING_SOURCES = ["foundmill_credits", "own_api_key", "own_plan"] as const;
export type FundingSource = (typeof FUNDING_SOURCES)[number];

export const DATA_REGIONS = ["eu", "us"] as const;
export type DataRegion = (typeof DATA_REGIONS)[number];

/**
 * The currencies a founder picks from (ISO 4217): their profile's, and the one a business keeps its money in (chosen at
 * commit, changed in Settings › Business; `businesses.currency`, 0025). Model and credit costs are always in USD.
 */
export const CURRENCIES = ["EUR", "USD", "GBP", "SEK", "NOK", "DKK", "CHF", "CAD", "AUD"] as const;
/** A business created without a currency (no founder profile to take it from) keeps its money in US dollars (0025). */
export const DEFAULT_BUSINESS_CURRENCY = "USD";
/**
 * Model costs (a session, a training run, an Inbox note) are not business money: they are metered in the model price
 * list's currency (packages/models `PRICING_CURRENCY`), whatever currency the business keeps its money in.
 */
export const MODEL_COST_CURRENCY = "USD";

export const ARCHETYPES = ["b2b_saas", "consumer_app", "marketplace", "dtc_physical", "hardware", "services", "content_media"] as const;
export type Archetype = (typeof ARCHETYPES)[number];
/**
 * Archetypes whose customers pay on a schedule (subscriptions, retainers), as the synthetic journey models them
 * (packages/journey synthetic.ts profiles): only these have monthly *recurring* revenue. A marketplace, a physical
 * product or hardware sells once, so Finance names its monthly figure "Average monthly revenue" (DECISIONS 2026-11-10).
 */
export const RECURRING_ARCHETYPES: readonly Archetype[] = ["b2b_saas", "consumer_app", "services", "content_media"];
/** True when the business's revenue recurs (subscriptions, retainers); null before an archetype is chosen. */
export function revenueIsRecurring(archetype: string | null | undefined): boolean | null {
  if (!archetype) return null;
  return (RECURRING_ARCHETYPES as readonly string[]).includes(archetype);
}
export const ARCHETYPE_LABELS: Record<Archetype, string> = {
  b2b_saas: "B2B SaaS", consumer_app: "Consumer app", marketplace: "Marketplace", dtc_physical: "DTC physical product",
  hardware: "Hardware", services: "Services", content_media: "Content / media",
};

export const MODULE_KEYS = ["product", "development", "distribution", "finance", "team", "legal"] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

/** Default tabs per module (BUILD §6.3). Slugs are stable ids; titles are display text. */
export const MODULE_TABS: Record<ModuleKey, readonly { slug: string; title: string }[]> = {
  product: [{ slug: "vision", title: "Vision" }, { slug: "specification", title: "Specification" }, { slug: "public-page", title: "Public page" }, { slug: "roadmap", title: "Roadmap" }, { slug: "changes", title: "Changes" }, { slug: "sources", title: "Sources" }, { slug: "research", title: "Research" }],
  development: [{ slug: "training-ground", title: "Live sessions" }, { slug: "plan", title: "Plan" }, { slug: "pull-requests", title: "Pull requests" }, { slug: "code", title: "Code" }, { slug: "environments", title: "Environments" }, { slug: "specialists", title: "Specialists" }],
  distribution: [{ slug: "first-ten", title: "First ten" }, { slug: "formation", title: "Board" }, { slug: "channels", title: "Channels" }, { slug: "leads", title: "Leads" }, { slug: "campaigns", title: "Campaigns" }, { slug: "creative", title: "Creative" }, { slug: "attribution", title: "Attribution" }],
  finance: [{ slug: "overview", title: "Overview" }, { slug: "pnl", title: "Profit and loss" }, { slug: "cash", title: "Cash" }, { slug: "runway", title: "Runway" }, { slug: "wage-bill", title: "Payroll" }, { slug: "cap-table", title: "Cap table" }],
  team: [{ slug: "squad", title: "Agents" }, { slug: "staff", title: "Staff" }, { slug: "responsibilities", title: "Responsibilities" }, { slug: "health", title: "Health" }, { slug: "hierarchy", title: "Hierarchy" }, { slug: "recruitment", title: "Recruitment" }],
  legal: [{ slug: "entity", title: "Entity" }, { slug: "incorporate", title: "Incorporate" }, { slug: "compliance", title: "Compliance" }, { slug: "contracts", title: "Contracts" }, { slug: "ip", title: "IP" }, { slug: "policies", title: "Policies" }, { slug: "regulatory", title: "Regulatory" }],
};

/**
 * Builder view (founder, 2026-11-08; docs/DESIGN.md "Builder view"): the module tabs only Builder view shows. While the
 * switch is off they are not offered anywhere (department tabs, sidebar, search, palette, widget links); opened by URL
 * they show "This is part of Builder view". Settings › Departments still lists them, with a "Builder view" chip.
 */
export const BUILDER_ONLY_TABS: Partial<Record<ModuleKey, readonly string[]>> = {
  development: ["code"],
  team: ["health", "hierarchy"],
};

/**
 * The founder's names for engine tabs while Builder view is off. Applied only while the stored title is still the
 * module's default (`MODULE_TABS`), so a founder's rename is kept; Builder view on shows the stored title.
 */
export const FOUNDER_TAB_TITLES: Partial<Record<ModuleKey, Readonly<Record<string, string>>>> = {
  // "Work list", so Development's list of tasks never reads like the Plan area (docs/DESIGN.md §9, founder areas).
  development: { "training-ground": "Working now", plan: "Work list", "pull-requests": "What changed", environments: "Live product" },
  // The legal entity is the founder's company (Money's Company section, founder decision 2026-11-09).
  legal: { entity: "Company" },
};

/**
 * The tabs each module shows inline in its founder area's tab bar (docs/DESIGN.md §9 "More detail", founder
 * 2026-11-09). The module's other tabs sit behind the bar's "More detail" menu while Builder view is off, and Builder
 * view's own tabs (`BUILDER_ONLY_TABS`) are not offered at all then. With Builder view on every tab shows inline.
 */
export const DEFAULT_TABS: Readonly<Record<ModuleKey, readonly string[]>> = {
  product: ["specification", "public-page", "roadmap"],
  development: ["pull-requests", "environments"],
  distribution: ["first-ten", "creative"],
  finance: ["overview", "runway"],
  team: ["squad", "recruitment"],
  legal: ["entity", "compliance"],
};

/** Where a tab sits in its area's tab bar: inline ("default"), behind "More detail" ("detail"), or Builder view only. */
export type TabTier = "default" | "detail" | "builder";

/** The modules a tab check reads: a department's own, or every module when the caller does not know them. */
const tabModules = (moduleKeys: readonly string[] | null | undefined): ModuleKey[] =>
  (moduleKeys ?? MODULE_KEYS).filter((k): k is ModuleKey => (MODULE_KEYS as readonly string[]).includes(k));

/** The module of a department's that owns a tab slug (slugs are unique across modules), or null for a founder's own tab. */
export function tabModule(moduleKeys: readonly string[] | null | undefined, slug: string): ModuleKey | null {
  return tabModules(moduleKeys).find((k) => MODULE_TABS[k].some((t) => t.slug === slug)) ?? null;
}

/**
 * A tab's tier in a department over these modules: Builder view's tabs are "builder", a module's `DEFAULT_TABS` are
 * "default" and its other tabs "detail". A slug no module of the department has (a founder's own tab) is "default".
 */
export function tabTier(moduleKeys: readonly string[] | null | undefined, slug: string): TabTier {
  if (isBuilderOnlyTab(moduleKeys, slug)) return "builder";
  const owner = tabModule(moduleKeys, slug);
  if (!owner) return "default";
  return DEFAULT_TABS[owner].includes(slug) ? "default" : "detail";
}

/** Whether a tab slug of a department over these modules is shown only in Builder view. */
export function isBuilderOnlyTab(moduleKeys: readonly string[] | null | undefined, slug: string): boolean {
  return tabModules(moduleKeys).some((k) => BUILDER_ONLY_TABS[k]?.includes(slug) ?? false);
}

/**
 * A tab's display title: the founder's name for it while Builder view is off and the stored title is still the
 * module's default ("Live sessions" reads "Working now"); otherwise the stored title, unchanged.
 */
export function tabTitleFor(moduleKeys: readonly string[] | null | undefined, slug: string, title: string, builder: boolean): string {
  if (builder) return title;
  for (const k of tabModules(moduleKeys)) {
    const founder = FOUNDER_TAB_TITLES[k]?.[slug];
    if (founder && MODULE_TABS[k].find((t) => t.slug === slug)?.title === title) return founder;
  }
  return title;
}

/** A department as the tab helpers read it: its modules (optional) and its tabs. */
export interface TabbedDepartment<T extends { slug: string }> {
  moduleKeys?: readonly string[] | null;
  tabs: readonly T[];
}

/**
 * The department's tabs a person sees, in position order: Builder view's tabs dropped while it is off, and titles
 * renamed by `tabTitleFor` (a tab without a title keeps none). The one list behind the department TabBar, the sidebar,
 * search, the palette and the widgets' links.
 */
export function visibleTabs<T extends { slug: string; title?: string; position?: number }>(dept: TabbedDepartment<T>, builder: boolean): T[] {
  const sorted = dept.tabs.slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const kept = builder ? sorted : sorted.filter((t) => !isBuilderOnlyTab(dept.moduleKeys, t.slug));
  return kept.map((t) => (typeof t.title === "string" ? { ...t, title: tabTitleFor(dept.moduleKeys, t.slug, t.title, builder) } : t));
}

/** The first tab a person sees (where a department link goes), or undefined for a department without one. */
export function firstVisibleTab<T extends { slug: string; title?: string; position?: number }>(dept: TabbedDepartment<T>, builder: boolean): T | undefined {
  return visibleTabs(dept, builder)[0];
}

/**
 * The roles of a project's people (BUILD §11.9; THESIS_REVIEW package 3.3, founder 2026-11-11 "the words for people").
 * `cofounder` and `collaborator` are appended, so every stored role keeps its meaning:
 *   - `owner`: the founder who started the project (Commit writes it), with every right;
 *   - `cofounder`: equal standing, any number. Owner-equivalent wherever an owner is meant (`isOwnerRole`, and the
 *     database's `has_role`, 0092), never told apart from an owner in what they may do;
 *   - `collaborator`: someone trying out or helping, with limited access: read and write Product and Customers, read the
 *     plan, nothing of Money or Settings (`COLLABORATOR_SECTIONS`, permissions.ts), and an optional end date
 *     (`memberships.expires_at`) after which the membership opens nothing;
 *   - `admin`, `member`, `viewer`, `advisor`: as before.
 */
export const MEMBERSHIP_ROLES = ["owner", "admin", "member", "viewer", "advisor", "cofounder", "collaborator"] as const;
export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];
/** An owner's standing: the founder who started the project and every cofounder. */
export const OWNER_ROLES: readonly MembershipRole[] = ["owner", "cofounder"];
/** The roles that administer a project: an owner's standing and admins. */
export const ADMIN_ROLES: readonly MembershipRole[] = ["owner", "cofounder", "admin"];
/** Whether `role` has an owner's standing (an owner or a cofounder). */
export const isOwnerRole = (role: string | null | undefined): boolean => role === "owner" || role === "cofounder";
/** Whether `role` administers the project (an owner's standing or an admin). */
export const isAdminRole = (role: string | null | undefined): boolean => isOwnerRole(role) || role === "admin";
/**
 * How a membership came to be (migration 0065): `invite` (team.humans.invite, the seeds' owners, every row before
 * 0065), `founder` (the owner seat Commit writes), `example` (business.example.open: a read-only walk around a seeded
 * demo business, always a viewer, never a seat, never staff). The db schema re-exports these.
 */
export const MEMBERSHIP_SOURCES = ["invite", "founder", "example"] as const;
export type MembershipSource = (typeof MEMBERSHIP_SOURCES)[number];
/** The roles that may change things (each still within its sections, permissions.ts). */
export const WRITE_ROLES: readonly MembershipRole[] = ["owner", "cofounder", "admin", "member", "collaborator"];

export const DEPT_COLOUR_TOKENS = ["dept-1", "dept-2", "dept-3", "dept-4", "dept-5", "dept-6", "dept-7", "dept-8"] as const;
export type DeptColourToken = (typeof DEPT_COLOUR_TOKENS)[number];

export const INBOX_ITEM_TYPES = ["decision", "customer_won", "warning", "update", "milestone", "report", "human_message"] as const;
export type InboxItemType = (typeof INBOX_ITEM_TYPES)[number];

export const INBOX_STATES = ["unread", "read", "answered", "archived"] as const;
export type InboxState = (typeof INBOX_STATES)[number];

export const EXHIBIT_KINDS = ["chart", "diagram", "entity_card", "table", "diff", "agent_tile", "none"] as const;
export type ExhibitKind = (typeof EXHIBIT_KINDS)[number];

export const AGENT_STATUSES = ["healthy", "degraded", "failing", "injured", "paused", "idle"] as const;
export type AgentStatus = (typeof AGENT_STATUSES)[number];

/**
 * Why a whole team was stopped (`businesses.agents_stopped_reason`, 0023): Stop all agents, a revoked Anthropic key or
 * used-up credits. Only an owner or admin clears it (`business.resumeAgents`); a new key or a top-up clears its own.
 */
export const AGENT_STOP_REASONS = ["kill_switch", "key_revoked", "credits_exhausted"] as const;
export type AgentStopReason = (typeof AGENT_STOP_REASONS)[number];

/** Why one agent is paused (`agents.paused_reason`, 0023): a team-wide stop, or its own wage cap for the period. */
export const AGENT_PAUSE_REASONS = [...AGENT_STOP_REASONS, "wage_cap"] as const;
export type AgentPauseReason = (typeof AGENT_PAUSE_REASONS)[number];

export const AGENT_LAYERS = ["assistant", "lead", "worker", "utility"] as const;
export type AgentLayer = (typeof AGENT_LAYERS)[number];

export const MODEL_KEYS = ["opus", "sonnet", "haiku", "glm"] as const;
export type ModelKey = (typeof MODEL_KEYS)[number];
/**
 * The models an agent can be set to today (the model dialog, a plan's model change, a draft). GLM joins on the free
 * plan when WP-13 T7 (the picker by plan) and T4 (sessions on the chosen model) land (founder, Nov 16, 2026: a free
 * founder chooses Haiku 5.5 or GLM-5.3 Flash per agent); until then an agent cannot be set to it.
 */
export const CHOOSABLE_MODEL_KEYS = ["opus", "sonnet", "haiku"] as const satisfies readonly ModelKey[];
export type ChoosableModelKey = (typeof CHOOSABLE_MODEL_KEYS)[number];

export const SKILL_GROUPS = ["craft", "judgement", "execution"] as const;
export type SkillGroup = (typeof SKILL_GROUPS)[number];

/** Where a skill the founder added to an agent came from (`skill_definitions.source`, 0061): the skills library or a skill file. */
export const ADDED_SKILL_SOURCES = ["library", "upload"] as const;
export type AddedSkillSource = (typeof ADDED_SKILL_SOURCES)[number];

/** Who put an added skill on an agent (`agent_skills.added_by`, 0141): it came with the role, the founder, or the Chief of Staff. */
export const SKILL_ADDED_BY = ["template", "founder", "chief_of_staff"] as const;
export type SkillAddedBy = (typeof SKILL_ADDED_BY)[number];

export const AGENT_VERSION_STATES = ["draft", "live", "retired"] as const;
export type AgentVersionState = (typeof AGENT_VERSION_STATES)[number];

export const TASK_KINDS = ["code", "research", "channel", "specialist", "legal", "finance", "ops", "tool_need"] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

export const TASK_STATUSES = ["planned", "ready", "running", "paused", "blocked", "review", "merging", "done", "failed", "stopped"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
/**
 * Statuses a cycle may start a task from. A failed or blocked task comes back with a backoff and a limit; `stopped` is the
 * founder's "Stop and discard", which only Start undoes. One list for the planner, the brief and the mock planner.
 */
export const PLANNABLE_TASK_STATUSES = ["planned", "ready", "paused", "blocked", "failed"] as const satisfies readonly TaskStatus[];

export const TASK_PHASES = ["planning", "implementing", "testing", "review", "merge", "done"] as const;
export type TaskPhase = (typeof TASK_PHASES)[number];

export const PLAN_ACTION_TYPES = [
  "create_task", "enable_channel", "disable_channel", "set_budget", "approve_spend", "update_spec", "update_roadmap",
  "send_message", "schedule_meeting", "hire_agent", "train_agent", "set_agent_model", "create_playbook", "request_human_action", "reply_only",
] as const;
export type PlanActionType = (typeof PLAN_ACTION_TYPES)[number];

export const PLAN_ORIGINS = ["option", "free_text", "playbook", "holiday", "team_call"] as const;
export type PlanOrigin = (typeof PLAN_ORIGINS)[number];

export const PLAN_STATUSES = ["pending_confirmation", "executing", "done", "failed"] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

export const POLICY_OUTCOMES = ["allow", "ask", "deny"] as const;
export type PolicyOutcome = (typeof POLICY_OUTCOMES)[number];

export const CHANNEL_KEYS = [
  "lead_generation", "email_automation", "seo", "geo", "content", "social", "paid_ads", "influencer", "affiliate",
  "direct_mail", "print", "broadcast", "outdoor", "pr", "events",
] as const;
export type ChannelKey = (typeof CHANNEL_KEYS)[number];

export const CHANNEL_LINES = ["attack", "midfield", "defence", "wings"] as const;
export type ChannelLine = (typeof CHANNEL_LINES)[number];

/**
 * The window every channel figure covers ("last 35 days"): the API's channel summary (today and the 34 days before it,
 * both ends included), the Channel Board, Attribution, the funnel and Finance's acquisition cost all read and label
 * this one window.
 */
export const CHANNEL_WINDOW_DAYS = 35;

export const CHANNEL_META: Record<ChannelKey, { label: string; line: ChannelLine; coreMetric: string; kitModeByDefault: boolean }> = {
  lead_generation: { label: "Lead generation", line: "attack", coreMetric: "Qualified leads/week", kitModeByDefault: false },
  paid_ads: { label: "Paid advertising", line: "attack", coreMetric: "CPA", kitModeByDefault: false },
  affiliate: { label: "Affiliate", line: "attack", coreMetric: "Affiliate revenue", kitModeByDefault: false },
  email_automation: { label: "Email automation", line: "midfield", coreMetric: "Reply/conversion rate", kitModeByDefault: false },
  social: { label: "Social media", line: "midfield", coreMetric: "Engaged followers, clicks", kitModeByDefault: false },
  influencer: { label: "Influencer", line: "midfield", coreMetric: "Customers/creator", kitModeByDefault: false },
  pr: { label: "PR", line: "midfield", coreMetric: "Coverage, referral visits", kitModeByDefault: false },
  events: { label: "Event marketing", line: "midfield", coreMetric: "Pipeline from events", kitModeByDefault: false },
  seo: { label: "SEO", line: "defence", coreMetric: "Organic signups", kitModeByDefault: false },
  geo: { label: "GEO", line: "defence", coreMetric: "AI answer share", kitModeByDefault: false },
  content: { label: "Content marketing", line: "defence", coreMetric: "Leads from content", kitModeByDefault: false },
  direct_mail: { label: "Direct mail", line: "wings", coreMetric: "Response rate", kitModeByDefault: false },
  print: { label: "Print", line: "wings", coreMetric: "Code redemptions", kitModeByDefault: false },
  broadcast: { label: "Broadcast", line: "wings", coreMetric: "Vanity URL visits, lift", kitModeByDefault: false },
  outdoor: { label: "Outdoor", line: "wings", coreMetric: "QR scans, geo-lift", kitModeByDefault: false },
};

export const CAMPAIGN_STATUSES = ["draft", "pending_approval", "scheduled", "live", "paused", "ended"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const ASSET_KINDS = ["email", "post", "ad", "video", "article", "mailer", "print", "script"] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

export const APPROVAL_STATES = ["draft", "pending", "approved", "rejected"] as const;
export type ApprovalState = (typeof APPROVAL_STATES)[number];

export const CONVERSION_KINDS = ["signup", "activation", "payment"] as const;
export type ConversionKind = (typeof CONVERSION_KINDS)[number];

export const MATCHDAY_LEVELS = ["friendly", "league", "cup"] as const;
export type MatchdayLevel = (typeof MATCHDAY_LEVELS)[number];
export const MATCHDAY_LEVEL_FOR_KIND: Record<ConversionKind, MatchdayLevel> = { signup: "friendly", activation: "league", payment: "cup" };

export const MILESTONE_KINDS = ["customer", "revenue", "release", "decision", "incorporation", "funding", "launch", "trophy"] as const;
export type MilestoneKind = (typeof MILESTONE_KINDS)[number];

export const ENTITY_KINDS = ["person", "organisation", "agent", "team_member", "platform_member", "community", "venue"] as const;
export type EntityKind = (typeof ENTITY_KINDS)[number];

export const VISIBILITY = ["public", "connections", "community", "private"] as const;
export type Visibility = (typeof VISIBILITY)[number];

export const INTERACTION_KINDS = ["email", "meeting", "call", "message", "note"] as const;
export type InteractionKind = (typeof INTERACTION_KINDS)[number];

export const SOURCE_KINDS = ["doc", "issue", "feedback", "transcript", "competitor", "legal", "finance"] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

/**
 * Door B (BUILD §11.1): the one read-only gateway call that reads each import source, keyed by the import source key
 * (apps/api `IMPORT_SOURCE_KEYS`). apps/api words the Import report from it and the orchestrator's `importSource` makes
 * the call; a source without a reader (null) is reported as not read, never as imported.
 */
export const IMPORT_READERS: Readonly<Record<string, { connector: string; tool: string } | null>> = IMPORT_TOOLS;

export const PROPOSAL_STATUSES = ["open", "accepted", "partially_accepted", "rejected"] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const HUNK_DECISIONS = ["pending", "accepted", "rejected", "edited"] as const;
export type HunkDecision = (typeof HUNK_DECISIONS)[number];

export const SEVERITIES = ["low", "normal", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const ROADMAP_HORIZONS = ["now", "next", "later"] as const;
export type RoadmapHorizon = (typeof ROADMAP_HORIZONS)[number];

/**
 * A business's foundations (vision, specification, roadmap; BUILD §11.1, §11.5): pending at commit, drafting from the
 * first open, then ready or failed (a failed draft can be retried).
 */
export const FOUNDATIONS_STATUSES = ["pending", "drafting", "ready", "failed"] as const;
export type FoundationsStatus = (typeof FOUNDATIONS_STATUSES)[number];

/** Which door the business came through: the Ideation Studio (Door A) or Import (Door B). */
export const FOUNDATIONS_DOORS = ["ideation", "import"] as const;
export type FoundationsDoor = (typeof FOUNDATIONS_DOORS)[number];

/**
 * Where a business stands in its first days (founder, 2026-10-18: the product comes first). Derived, never stored:
 * `drafting` while the foundations are pending, drafting or failed; `awaiting_signoff` until the founder has approved
 * both the specification and the roadmap; `building` once both are approved and before distribution has started;
 * `selling` once `businesses.distribution_started_at` is set (every business committed before sign-offs existed).
 */
export const PRODUCT_STAGES = ["drafting", "awaiting_signoff", "building", "selling"] as const;
export type ProductStage = (typeof PRODUCT_STAGES)[number];

/** What the founder signs off (`product_signoffs.kind`): the specification, the roadmap, and the step that starts distribution. */
export const SIGNOFF_KINDS = ["spec", "roadmap", "ready_to_sell"] as const;
export type SignoffKind = (typeof SIGNOFF_KINDS)[number];

/** A sign-off round's state: asked, approved, sent back with the founder's notes, or declined (a "Not yet" on Ready to sell). */
export const SIGNOFF_STATUSES = ["pending", "approved", "changes_requested", "declined"] as const;
export type SignoffStatus = (typeof SIGNOFF_STATUSES)[number];

/** Where the drafting runs: the orchestrator's `businessFoundations` workflow, or in the api when Temporal is unreachable. */
export const FOUNDATIONS_RUNNERS = ["temporal", "local"] as const;
export type FoundationsRunner = (typeof FOUNDATIONS_RUNNERS)[number];

/**
 * Product research (BUILD §11.5 Research tab; the Product Researcher agent): the research plan a new business gets as
 * soon as its foundations are ready, drafted once by the api (`product_research`, one row per business): pending until
 * the foundations are ready, drafting while the plan is written, then ready or failed (a failed draft can be retried).
 */
export const RESEARCH_STATUSES = ["pending", "drafting", "ready", "failed"] as const;
export type ResearchStatus = (typeof RESEARCH_STATUSES)[number];

/** What the Product Researcher produces (`research_artifacts.kind`): the plan's parts first, then what the tests yield. */
export const RESEARCH_ARTIFACT_KINDS = ["interview_plan", "interview_script", "smoke_test", "survey", "demo_script", "demo", "findings"] as const;
export type ResearchArtifactKind = (typeof RESEARCH_ARTIFACT_KINDS)[number];

/** An artifact's state: drafted by the agent, marked ready by the team, shared with participants (by the founder, never by an agent). */
export const RESEARCH_ARTIFACT_STATUSES = ["draft", "ready", "shared"] as const;
export type ResearchArtifactStatus = (typeof RESEARCH_ARTIFACT_STATUSES)[number];

export const INTEGRATION_STATUSES = ["connected", "degraded", "expired", "disconnected", "mock"] as const;
export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[number];

export const CONNECTOR_AUTH_KINDS = ["oauth", "api_key", "app", "none"] as const;
export type ConnectorAuthKind = (typeof CONNECTOR_AUTH_KINDS)[number];

export const INCORPORATION_ROUTES = ["stripe_atlas", "companies_house_web", "kit"] as const;
export type IncorporationRoute = (typeof INCORPORATION_ROUTES)[number];
/** Each route by the name a founder knows it ("companies_house_web" is "Companies House"), never the stored key. */
export const INCORPORATION_ROUTE_LABELS: Record<IncorporationRoute, string> = { stripe_atlas: "Stripe Atlas", companies_house_web: "Companies House", kit: "Document pack" };

export const SECURITY_KINDS = ["common", "preferred", "option", "warrant", "safe", "note"] as const;
export type SecurityKind = (typeof SECURITY_KINDS)[number];

/**
 * Bank transaction category keys that are not operating cash flow (BUILD §11.8: net burn is "operating outflows −
 * operating inflows, financing excluded"), normalized (lower case, `_` and `-` read as spaces). One list for both
 * readers: packages/db `netBurn` leaves these out of burn, and the finance module's chart of accounts files exactly
 * these under Financing and Transfers, so the burn tiles and the P&L agree on what a raise is.
 */
export const NON_OPERATING_CATEGORY_KEYS = {
  financing: ["financing", "funding", "investment", "equity", "safe", "loan", "loan repayment", "grant", "founder loan", "director loan", "share capital"],
  transfers: ["transfer", "transfers", "internal transfer", "between accounts"],
} as const satisfies Record<string, readonly string[]>;

export const USAGE_KINDS = ["tokens", "sandbox", "tool", "training"] as const;
export type UsageKind = (typeof USAGE_KINDS)[number];

export const ACTOR_KINDS = ["user", "agent", "system", "webhook"] as const;
export type ActorKind = (typeof ACTOR_KINDS)[number];

export const DECISION_TYPES = [
  "spend_above_threshold", "publish_content", "merge_to_main", "sign_contracts", "message_customers", "hire_agents", "change_models",
] as const;
export type DecisionType = (typeof DECISION_TYPES)[number];

/** Event types (BUILD §8.1 plus platform-internal ones). Payload schemas live in packages/events. */
export const EVENT_TYPES = [
  "idea.committed", "spec.proposal_created", "spec.version_published",
  "source.added", "source.scored",
  "task.started", "task.progressed", "task.completed", "task.blocked", "task.design_checked",
  "pr.merged", "deploy.succeeded",
  "lead.created", "lead.replied", "campaign.launched", "channel.threshold_breached",
  "signup.created", "activation.reached", "payment.received", "customer.converted",
  "bank.balance_updated", "runway.threshold_crossed",
  "agent.health_changed", "credential.expiring", "training.completed", "agent.promoted",
  "approval.requested", "approval.resolved",
  "mode.changed", "holiday.started", "holiday.ended", "business.updated",
  "filing.due", "contract.signed",
  "connection.requested", "message.received", "negotiation.message",
  "cycle.started", "cycle.completed", "cycle.run_started", "cycle.run_ended", "inbox.item_created", "inbox.item_updated", "decision.made",
  "autopilot.changed", "autopilot.cycle_started",
  "foundations.progressed",
  "conversation.message_posted",
  "membership.changed",
  "agent.message_sent",
  "product.signoff_decided",
  "distribution.started",
  "product.research_drafted",
  "goal.proposed", "goal.approved", "goal.change_requested", "goal.achieved",
  "page.published", "page.unpublished", "page.followed",
  "booking.confirmed", "booking.canceled", "booking.rescheduled", "booking.no_show",
  "site.release_created", "site.published", "site.unpublished",
  "guidance.tour_completed", "guidance.tour_skipped", "guidance.explainer_dismissed", "guidance.term_opened", "guidance.turned_off",
  "push.sent",
  "mail.sent",
  "notify.email_sent",
  "operator.alert_sent",
  "team_call.started", "team_call.ended",
  "founder.session_started",
  "profile.published", "profile.unpublished",
  "signup.attributed",
  "milestone.shown", "milestone.hidden",
  "share.opened",
  "referral.arrived",
  "post.drafted",
  "post.published",
  "page.change_proposed",
  "quiz.approved", "quiz.published", "quiz.unpublished",
  "positioning.approved",
  "update.drafted", "update.sent",
  "invitation.sent", "invitation.accepted", "invitation.declined",
  "showcase.requested", "showcase.approved", "showcase.withdrawn", "showcase.asked", "showcase.settled",
  "visit.attributed", "post.outcome_attributed",
  "customer_update.shared", "customer_update.unshared",
  "founder_notice.sent",
  // The funnel's four account facts (WP-02 T9): admitted, profile created, a card kept, a first deck drafted.
  "account.admitted", "profile.created", "idea.kept", "idea.drafted",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/**
 * The guided layer's product signals (docs/UX_AUDIT_AND_PLAN.md §11): how founders use the tours, the explainers, the
 * definitions and the switch. Written by `founder.preferences.signal` into the business the founder was in, for the
 * metrics consumer; never narrated, and walled to the readers of Settings on the business stream.
 */
export const GUIDANCE_EVENT_TYPES = ["guidance.tour_completed", "guidance.tour_skipped", "guidance.explainer_dismissed", "guidance.term_opened", "guidance.turned_off"] as const satisfies readonly EventType[];
export type GuidanceEventType = (typeof GUIDANCE_EVENT_TYPES)[number];
/** Where a founder turned guidance off: Settings › Preferences, a tour's card, or the first-week checklist. */
export const GUIDANCE_OFF_SOURCES = ["settings", "tour", "checklist"] as const;
export type GuidanceOffSource = (typeof GUIDANCE_OFF_SOURCES)[number];

/**
 * Events addressed to one person, never to a business (audit FU-S-2). A connection request or a message from another
 * founder is about its RECIPIENT, and a business's event log, its Inbox and its `ev:` stream are read by every member and
 * advisor with access to the sections they feed, so writing the sender's words there made a founder's private network
 * messages readable by their staff. These types stay in the vocabulary (the playbook words, the stream's walls table),
 * but they are never written to `events` (`repos.events.write` refuses them and a check constraint, 0060, holds the table
 * to it) and never delivered on a business stream (apps/stream drops them). The recipient gets a content-free signal on
 * their own `u:{userId}` channel and reads the rest through `live.*`, which only the people in the thread can call.
 */
export const PERSON_ADDRESSED_EVENT_TYPES = ["connection.requested", "message.received"] as const satisfies readonly EventType[];
export const isPersonAddressedEvent = (type: string | null | undefined): boolean => (PERSON_ADDRESSED_EVENT_TYPES as readonly string[]).includes(type ?? "");

/**
 * Where an event belongs (founder, 2026-11-12). A `business` event is a fact about a project: it is stored in `events`,
 * read by the project's members under their section walls and published on `ev:{businessId}`. An `account` event is a
 * fact about one person (their profile went public; a public page or profile brought them; someone arrived through
 * theirs; later a follow, an ask, an answer): it is stored in
 * `account_events`, keyed by the person's account, read by that person and nobody else, and published on
 * `ae:{userId}`. A fact about a person never goes into a business's events, where every member could read it.
 *
 * The event catalog (packages/events `catalogue.ts`) states the scope of every declaration; this tuple is the same
 * fact for the packages below it (packages/db refuses these types in `repos.events.write`, apps/stream never delivers
 * them on a business stream), and the catalog fails to compile, and to load, when the two disagree. Append only.
 *
 * The database holds the same list (`fm_account_event_types()`, migration `account_events`, redefined by `attributions`
 * for the two sign-up attribution types): `account_events` takes only
 * these types and `events` refuses them, whoever writes. A new account-scoped type therefore needs a migration that
 * redefines that function; packages/db `rls/account-events.test.ts` fails until the two lists are the same.
 */
export const EVENT_SCOPES = ["business", "account"] as const;
export type EventScope = (typeof EVENT_SCOPES)[number];
export const ACCOUNT_EVENT_TYPES = ["profile.published", "profile.unpublished", "signup.attributed", "referral.arrived", "founder_notice.sent", "account.admitted", "profile.created", "idea.kept", "idea.drafted"] as const satisfies readonly EventType[];
export type AccountEventType = (typeof ACCOUNT_EVENT_TYPES)[number];
/** Every event type that belongs to a project: all of `EVENT_TYPES` but the account-scoped ones. */
export type BusinessEventType = Exclude<EventType, AccountEventType>;
export const isAccountEventType = (type: string | null | undefined): type is AccountEventType => (ACCOUNT_EVENT_TYPES as readonly string[]).includes(type ?? "");
export const eventScopeOf = (type: EventType): EventScope => (isAccountEventType(type) ? "account" : "business");

/** Entity mention markup written by agents: [[ent:<uuid>|Display]] */
export const ENTITY_MARKUP_RE = /\[\[ent:([0-9a-f-]{36})\|([^\]]+)\]\]/g;

export type Uuid = string;
export type IsoDate = string;

/**
 * Founder ↔ agent conversations (the agent's "desk"; audit-conversation §4). A thread is about one subject: an Inbox
 * item, the agent itself, or one task. Messages are written by the founder or by the agent; quick replies are the 2–4
 * buttons under an agent message so the founder never has to type.
 */
export const CONVERSATION_SUBJECT_KINDS = ["inbox_item", "agent", "task"] as const;
export type ConversationSubjectKind = (typeof CONVERSATION_SUBJECT_KINDS)[number];

export const CONVERSATION_AUTHOR_KINDS = ["founder", "agent"] as const;
export type ConversationAuthorKind = (typeof CONVERSATION_AUTHOR_KINDS)[number];

/** What pressing a quick reply means: ask a question, acknowledge, hand work off, pick a decision option, decline, or open the text field. */
export const QUICK_REPLY_KINDS = ["ask", "acknowledge", "hand_off", "choose_option", "decline", "write"] as const;
export type QuickReplyKind = (typeof QUICK_REPLY_KINDS)[number];

/** How an agent reacts to the founder's message (an icon disc in the UI, never an emoji). */
export const AGENT_REACTIONS = ["none", "noted", "thinking", "concerned", "pleased"] as const;
export type AgentReaction = (typeof AGENT_REACTIONS)[number];

/** Where an agent is, for the conversation header: in a session, free, paused, or down. */
export const AGENT_PRESENCES = ["working", "available", "away", "down"] as const;
export type AgentPresence = (typeof AGENT_PRESENCES)[number];

/**
 * How a signed-in person reads dates and times (founder, 2026-10-11): a personal preference of the account, applied in
 * every business. The date format is US (the default, "Oct 7, 2026"), day first or ISO; the time is 12-hour (the
 * default, "3:45 PM") or 24-hour. The patterns behind each live in @foundmill/dugout (lib/date-preferences.ts).
 */
export const DATE_FORMAT_PREFERENCES = ["us", "day_first", "iso"] as const;
export type DateFormatPreference = (typeof DATE_FORMAT_PREFERENCES)[number];

export const TIME_FORMAT_PREFERENCES = ["12h", "24h"] as const;
export type TimeFormatPreference = (typeof TIME_FORMAT_PREFERENCES)[number];

/** One person's choice of date and time format. */
export interface DateFormatPrefs {
  date: DateFormatPreference;
  time: TimeFormatPreference;
}

/** What everyone reads until they choose: US dates, 12-hour times (also the signed-out pages). */
export const DEFAULT_DATE_FORMAT_PREFS: Readonly<DateFormatPrefs> = Object.freeze({ date: "us", time: "12h" });

/**
 * The guided layer's one switch (docs/UX_AUDIT_AND_PLAN.md §6.3; `account_preferences.guidance`, 0064): "on" shows
 * tutoring (explainers, the first-week checklist, coach marks, term underlines), "off" hides it and never hides
 * information (consequences, provenance, Estimate). Keyboard caps on buttons go the other way: they show only when it is
 * off. A personal preference of the account, applied in every business, like the date format.
 */
export const GUIDANCE_MODES = ["on", "off"] as const;
export type GuidanceMode = (typeof GUIDANCE_MODES)[number];

/**
 * The mobile companion app (docs/mobile, founder 2026-11-08). A signed-in person's phones register for push
 * (`founder_devices`, 0074): the platform, the push provider the app ships with and the provider's subscription id.
 */
export const DEVICE_PLATFORMS = ["ios", "android"] as const;
export type DevicePlatform = (typeof DEVICE_PLATFORMS)[number];
export const PUSH_PROVIDERS = ["onesignal"] as const;
export type PushProvider = (typeof PUSH_PROVIDERS)[number];
/**
 * What a phone may be told about (Settings › Preferences › Notifications in the app; `account_preferences.notifications`,
 * 0074): a note that needs an answer, a go-ahead request, a customer won, an agent down, a runway threshold, a run of
 * cycles finished, the goal reached. Every kind is on until the person turns it off.
 */
export const NOTIFICATION_KINDS = ["decision", "approval", "customer", "agent_down", "runway", "run_finished", "goal"] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];
export type NotificationPrefs = Record<NotificationKind, boolean>;
export const DEFAULT_NOTIFICATION_PREFS: Readonly<NotificationPrefs> = Object.freeze({ decision: true, approval: true, customer: true, agent_down: true, runway: true, run_finished: true, goal: true });
/**
 * What Foundmill may email a person about (the `email` channel beside push in `account_preferences.notifications`,
 * docs/THESIS_REVIEW.md packages 1.5 and 5.1; the retention plan's kinds joined it, founder 2026-11-12: one sender, one
 * preference): a note that needs their answer, a customer won, a milestone, a run they started and left finishing,
 * used-up credits, and the morning brief and the Monday weekly review. Every kind is on until the person turns it off
 * (Settings › Preferences, or the link in the email). WP-04 T11 and T12 add the lifecycle kinds (`LIFECYCLE_EMAIL_KINDS`).
 */
export const EMAIL_NOTIFICATION_KINDS = ["decision_waiting", "win", "milestone", "run_finished", "credits", "daily_brief", "weekly_review", "invitation_accepted", "getting_started", "checkin"] as const;
export type EmailNotificationKind = (typeof EMAIL_NOTIFICATION_KINDS)[number];
export type EmailNotificationPrefs = Record<EmailNotificationKind, boolean>;
export const DEFAULT_EMAIL_NOTIFICATION_PREFS: Readonly<EmailNotificationPrefs> = Object.freeze({ decision_waiting: true, win: true, milestone: true, run_finished: true, credits: true, daily_brief: true, weekly_review: true, invitation_accepted: true, getting_started: true, checkin: true });
/**
 * The kinds the daily limits count; the morning brief and the weekly review are on their own schedule (founder,
 * 2026-11-12), and the note that someone a person invited joined is the answer to something they did, so it never uses up
 * the three a day their own project's news has.
 */
export const LIMITED_EMAIL_KINDS: readonly EmailNotificationKind[] = ["decision_waiting", "win", "milestone", "run_finished", "credits", "getting_started", "checkin"];
/**
 * The lifecycle kinds (WP-04 T11, T12, T16): `getting_started` in a project's first week (its page is ready to check,
 * then five people and one question) and, with no project yet, for a saved card; `checkin` after 14, 30 and 60 days
 * away, and the held win-back letters for projects that went quiet before these emails existed. Both count toward the
 * three a day, and each may only be one of the first two of a person's day, so a decision that holds up work always has
 * room (`LIFECYCLE_PER_PERSON_PER_DAY`).
 */
export const LIFECYCLE_EMAIL_KINDS = ["getting_started", "checkin"] as const satisfies readonly EmailNotificationKind[];
export const LIFECYCLE_PER_PERSON_PER_DAY = 2;
/**
 * What Foundmill may email to an address rather than to an account (`POST /v1/notify/email`, the same sender): an
 * invitation to a project, sent to the address the inviter typed. Nobody holds a preference for it: it is one message
 * the inviter asked for, with a "Don't send me invitations" link that stops every invitation to the address. It counts
 * toward three a day per address, five emailed invitations a day per inviter (`INVITATION_EMAILS_PER_INVITER_PER_DAY`)
 * and its own share of the daily ceiling (`ADDRESS_EMAIL_CEILING_SHARE`), never toward an account's own three a day.
 */
export const ADDRESS_EMAIL_KINDS = ["invitation"] as const;
export type AddressEmailKind = (typeof ADDRESS_EMAIL_KINDS)[number];
/**
 * Account-safety notices (security review P2-3, Nov 13, 2026): Foundmill's email to the founders of a project when its
 * founders change or its deletion is asked for or canceled. Classed apart from both lists above, like the security mail
 * of any service: nobody holds a switch for it, the pause does not hold it, no daily limit, no project outreach room and
 * no "Don't send me invitations" stops it; only a hard suppression of the address (a bounce or a spam report) does.
 * Never sent to the person who did the thing.
 */
export const ACCOUNT_SAFETY_EMAIL_KINDS = ["founder_notice"] as const;
/**
 * Email to an account about the account itself, with no project (`POST /v1/notify/email`, the same sender; WP-03 T2):
 * `waitlist_admitted`, once per waitlist entry, when the person's place opens; `continue_link` (WP-03 T3), the link a
 * person asks for from a small screen. Each answers something the person did (joined the waitlist, pressed a button), so
 * no preference holds it and it never uses up the person's own three a day; it counts toward three a day per address
 * and Foundmill's daily ceiling, and an address suppressed platform-wide is never mailed.
 */
export const ACCOUNT_EMAIL_KINDS = ["waitlist_admitted", "continue_link", "operator_alert"] as const;
/**
 * What an `operator_alert` email is about (Launch S31): the api's alert check sends it to the operator (OPERATOR_USER_IDS)
 * at most once an hour per kind. `model_billing`: Anthropic refused to bill a call on the platform key; `platform_spend`:
 * today's platform model spend passed PLATFORM_SPEND_ALERT_USD; `worker_queues`: the orchestrator's queues have been stuck
 * for 15 minutes.
 */
export const OPERATOR_ALERT_KINDS = ["model_billing", "platform_spend", "worker_queues"] as const;
export type OperatorAlertKind = (typeof OPERATOR_ALERT_KINDS)[number];
export type AccountEmailKind = (typeof ACCOUNT_EMAIL_KINDS)[number];
export type AccountSafetyEmailKind = (typeof ACCOUNT_SAFETY_EMAIL_KINDS)[number];
/** What a founder notice is about: a founder's role went below a founder's, a founder was removed, deletion asked for or canceled. */
export const FOUNDER_NOTICES = ["role_changed", "removed", "deletion_requested", "deletion_canceled"] as const;
export type FounderNotice = (typeof FOUNDER_NOTICES)[number];
/**
 * A former founder (security review P2-3, second review): someone whose founder's standing someone else took away
 * (demoted or removed) within this long before a deletion request, or at any time after it, hears about that request
 * and may cancel it until its scheduled day, from Foundmill's email or the card on their home. Counted from the request,
 * never from the departure alone, so waiting does not wear the right away.
 */
export const FORMER_FOUNDER_LOOKBACK_MS = 30 * 86_400_000;
/**
 * The limits on founder notices and on the steps that send them (security review P2-3, second, third and final reviews):
 *   - `perRecipientHour` / `perRecipientDay`: ordinary founder notices one person gets about one project; above either,
 *     one "more changes" email for the window and nothing more until it ends (`folded` on the record);
 *   - `perProjectDay`: every ordinary founder notice about one project in a UTC day (`pn:safety:project:<id>:day`), under
 *     the platform's ceiling;
 *   - `safetyCeilingDefault`: every ordinary founder notice together in a UTC day (`pn:safety:day`,
 *     PLATFORM_SAFETY_DAILY_CEILING), enforced, and apart from the ceiling of every other email to people (`pn:all:day`);
 *   - essential notices (`isEssentialFounderNotice`) skip those three and are bounded on their own:
 *     `essentialPerRecipientDay` a day per person across every project (`pn:safety:essential:<user>:day`), and every
 *     essential notice together under `reservedCeilingDefault` a day (`pn:safety:reserved:day`,
 *     PLATFORM_SAFETY_RESERVED_DAILY_CEILING), a circuit breaker; past either, until the end of the UTC day, one email per
 *     deletion that person may cancel (with its link) and one for none;
 *   - `formerPerRequest`: beyond a request's 30-day window, the most recent people taken out that one deletion request
 *     (or its cancel) emails; the former founders for the request itself are never capped;
 *   - past the breaker, `perRequestPastBreakerDay` (3) emails per person a day for a deletion of their own, then the one
 *     fold that carries the latest cancel; and a hard stop at `reservedHardFactor` (2) times the reserved ceiling, past
 *     which an essential notice is recorded and not sent (the card on the person's home still shows a deletion they may
 *     cancel), so the day's essential mail has a fixed ceiling whatever the number of accounts;
 *   - `actorPerDay`: how many times one person may lower a founder's role, or ask for a deletion, in one project in a
 *     day, and `actorPerDayAll`: both together, across every project, in a day;
 *   - `projectRequestsPerDay` (3) and `projectLowersPerDay` (10): deletion requests, and founders' roles lowered, in one
 *     project in a day, whoever asks (verification of the final review: per-actor limits alone let each extra account
 *     add its own).
 */
export const FOUNDER_NOTICE_LIMITS = { perRecipientHour: 10, perRecipientDay: 30, perProjectDay: 500, safetyCeilingDefault: 5_000, essentialPerRecipientDay: 10, reservedCeilingDefault: 20_000, reservedHardFactor: 2, perRequestPastBreakerDay: 3, formerPerRequest: 50, actorPerDay: 5, actorPerDayAll: 10, projectRequestsPerDay: 3, projectLowersPerDay: 10 } as const;
/** How a founder's standing ended (`founder_departures.how`, 0097): by another founder's change, by removal, or by their own. */
export const FOUNDER_DEPARTURE_KINDS = ["demoted", "removed", "left"] as const;
export type FounderDepartureKind = (typeof FOUNDER_DEPARTURE_KINDS)[number];

/** The account's type size (`account_preferences.text_size`, 0064): comfortable grows body and small text; the structure keeps its sizes. */
export const TEXT_SIZES = ["standard", "comfortable"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
/** The person's skin (`account_preferences.skin`, 0179): which token set the signed-in product is drawn in. Classic is today's look. */
export const SKINS = ["classic", "pastel"] as const;
export type Skin = (typeof SKINS)[number];
