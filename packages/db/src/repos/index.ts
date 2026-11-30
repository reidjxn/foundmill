/**
 * Repositories (docs/ARCHITECTURE.md §4). Every function takes `(db, businessId, …)` with the business id first
 * and filters on `business_id` in SQL; account-scoped repos (founders, preferences, ideas before commit, memberships-by-user,
 * social connections/messages) take `userId` first instead. Service code reaches the database only through
 * `repos` (ESLint `fm/no-raw-db`).
 */
import { agentsRepo } from "./agents";
import { approvalsRepo } from "./approvals";
import { auditRepo } from "./audit";
import { autopilotRepo } from "./autopilot";
import { businessesRepo } from "./businesses";
import { campaignsRepo } from "./campaigns";
import { capTableRepo } from "./capTable";
import { channelsRepo } from "./channels";
import { checkoutsRepo } from "./checkouts";
import { credentialsRepo } from "./credentials";
import { dashboardsRepo } from "./dashboards";
import { departmentsRepo } from "./departments";
import { entitiesRepo } from "./entities";
import { eventsRepo } from "./events";
import { financeRepo } from "./finance";
import { foundationsRepo } from "./foundations";
import { foundersRepo } from "./founders";
import { goalsRepo } from "./goals";
import { pagesRepo } from "./pages";
import { pageQuizzesRepo } from "./page-quizzes";
import { positioningRepo } from "./positioning";
import { personProfilesRepo } from "./person-profiles";
import { mailRepo } from "./mail";
import { projectDomainsRepo } from "./project-domains";
import { domainRegistrantsRepo } from "./domain-registrants";
import { postalAddressRepo } from "./postal-address";
import { repliesRepo } from "./replies";
import { updatesRepo } from "./updates";
import { updateCardsRepo } from "./update-cards";
import { followersRepo } from "./followers";
import { notifyEmailRepo } from "./notify-email";
import { holidaysRepo } from "./holidays";
import { ideasRepo } from "./ideas";
import { inboxRepo } from "./inbox";
import { integrationsRepo } from "./integrations";
import { mockResultsRepo } from "./mock-results";
import { journeysRepo } from "./journeys";
import { legalRepo } from "./legal";
import { logosRepo } from "./logos";
import { membershipsRepo } from "./memberships";
import { plansRepo } from "./plans";
import { playbooksRepo } from "./playbooks";
import { policiesRepo } from "./policies";
import { productRepo } from "./product";
import { productSignoffsRepo } from "./product-signoffs";
import { recordingsRepo } from "./recordings";
import { researchRepo } from "./research";
import { screensRepo } from "./screens";
import { skillsRepo } from "./skills";
import { socialRepo } from "./social";
import { tasksRepo } from "./tasks";
import { trainingRepo } from "./training";
import { usageRepo } from "./usage";
import { workspacesRepo } from "./workspaces";
import { conversationsRepo } from "./conversations";
import { emailPrefsRepo, preferencesRepo } from "./preferences";
import { devicesRepo } from "./devices";
import { dayOneNotesRepo } from "./day-one-notes";
import { accountEventsRepo } from "./account-events";
import { portabilityRepo } from "./portability";
import { tableViewsRepo } from "./table-views";
import { personaPortraitsRepo } from "./persona-portraits";
import { siteTermsChecksRepo } from "./site-terms-checks";
import { pageVisitsRepo } from "./page-visits";
import { teamCallsRepo } from "./team-calls";
import { presenceRepo } from "./presence";
import { costReportRepo } from "./cost-report";
import { notificationsRepo } from "./notifications";
import { notifyFactsRepo } from "./notify-facts";
import { attributionsRepo } from "./attributions";
import { teamPostsRepo } from "./team-posts";
import { postMediaRepo } from "./post-media";
import { postAttributionsRepo, postLinksRepo } from "./post-attributions";
import { ideaDraftsRepo, waitlistRepo } from "./idea-drafts";
import { accountUsageRepo } from "./account-usage";
import { accountPlansRepo } from "./account-plans";
import { admissionsRepo, invitationsRepo } from "./people";
import { showcaseRepo } from "./showcase";
import { adultsRepo } from "./adults";
import { founderCancelLinksRepo, founderDeparturesRepo } from "./founder-departures";
import { metricsRepo } from "./metrics";
import { operatorMonitorRepo } from "./operator-monitor";
import { taskReportsRepo } from "./task-reports";
import { reportsRepo } from "./reports";
import { sitesRepo } from "./sites";
export { AddPayLinkInput } from "./pay-links";
export { OwnDomainTakenError, projectDomainsStore, type ProjectDomainView } from "./project-domains";
export { domainOrdersStore } from "./domain-registrants";
import { payLinksRepo } from "./pay-links";
import { toolNeedsRepo } from "./tool-needs";
import { bookingRepo } from "./booking";
export { BookingServiceInput, BookingSetupInput, type BookingSetup, type PublicBookingPage } from "./booking";
import { founderActionsRepo } from "./founder-actions";
export { PrepareFounderActionInput } from "./founder-actions";
import { browserStepsRepo } from "./browser-steps";
export { RecordBrowserStepInput, type BrowserStepListed } from "./browser-steps";
export { RaiseToolNeedInput, RecommendToolInput, ToolPickInput, toolNeedTask, type RaiseToolNeedResult, type ToolNeedHeld } from "./tool-needs";
import { ownerPlansRepo, partnerWaitlistRepo } from "./owner-plans";

export const repos = {
  businesses: businessesRepo,
  autopilot: autopilotRepo,
  memberships: membershipsRepo,
  founders: foundersRepo,
  ideas: ideasRepo,
  ideaDrafts: ideaDraftsRepo,
  accountUsage: accountUsageRepo,
  accountPlans: accountPlansRepo,
  waitlist: waitlistRepo,
  product: productRepo,
  productSignoffs: productSignoffsRepo,
  goals: goalsRepo,
  pages: pagesRepo,
  pageQuizzes: pageQuizzesRepo,
  positioning: positioningRepo,
  personProfiles: personProfilesRepo,
  projectMail: mailRepo,
  projectDomains: projectDomainsRepo,
  domainRegistrants: domainRegistrantsRepo,
  postalAddress: postalAddressRepo,
  replies: repliesRepo,
  updates: updatesRepo,
  updateCards: updateCardsRepo,
  followers: followersRepo,
  notifyEmail: notifyEmailRepo,
  departments: departmentsRepo,
  screens: screensRepo,
  dashboards: dashboardsRepo,
  agents: agentsRepo,
  skills: skillsRepo,
  training: trainingRepo,
  tasks: tasksRepo,
  playbooks: playbooksRepo,
  holidays: holidaysRepo,
  inbox: inboxRepo,
  plans: plansRepo,
  channels: channelsRepo,
  campaigns: campaignsRepo,
  mockResults: mockResultsRepo,
  journeys: journeysRepo,
  entities: entitiesRepo,
  finance: financeRepo,
  capTable: capTableRepo,
  usage: usageRepo,
  legal: legalRepo,
  integrations: integrationsRepo,
  credentials: credentialsRepo,
  policies: policiesRepo,
  approvals: approvalsRepo,
  audit: auditRepo,
  events: eventsRepo,
  social: socialRepo,
  workspaces: workspacesRepo,
  logos: logosRepo,
  foundations: foundationsRepo,
  research: researchRepo,
  conversations: conversationsRepo,
  preferences: preferencesRepo,
  devices: devicesRepo,
  tableViews: tableViewsRepo,
  checkouts: checkoutsRepo,
  portability: portabilityRepo,
  recordings: recordingsRepo,
  personaPortraits: personaPortraitsRepo,
  siteTermsChecks: siteTermsChecksRepo,
  pageVisits: pageVisitsRepo,
  teamCalls: teamCallsRepo,
  presence: presenceRepo,
  costReport: costReportRepo,
  notifications: notificationsRepo,
  emailPrefs: emailPrefsRepo,
  notifyFacts: notifyFactsRepo,
  dayOneNotes: dayOneNotesRepo,
  accountEvents: accountEventsRepo,
  attributions: attributionsRepo,
  teamPosts: teamPostsRepo,
  postMedia: postMediaRepo,
  admissions: admissionsRepo,
  invitations: invitationsRepo,
  showcase: showcaseRepo,
  adults: adultsRepo,
  postLinks: postLinksRepo,
  postAttributions: postAttributionsRepo,
  founderDepartures: founderDeparturesRepo,
  founderCancelLinks: founderCancelLinksRepo,
  metrics: metricsRepo,
  operatorMonitor: operatorMonitorRepo,
  taskReports: taskReportsRepo,
  reports: reportsRepo,
  sites: sitesRepo,
  payLinks: payLinksRepo,
  toolNeeds: toolNeedsRepo,
  booking: bookingRepo,
  founderActions: founderActionsRepo,
  browserSteps: browserStepsRepo,
  ownerPlans: ownerPlansRepo,
  partnerWaitlist: partnerWaitlistRepo,
} as const;
export type Repos = typeof repos;
export type RepoArea = keyof Repos;

export type { Executor, Page, PageInput, DateRange, DayRange } from "./_shared";
export { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, encodeCursor, decodeCursor, decodeTimeCursor, sqlState, uniqueViolation } from "./_shared";

export * from "./agents";
export * from "./positioning";
export * from "./replies";
export * from "./updates";
export * from "./update-cards";
export * from "./approvals";
export * from "./audit";
export { formerFounderSince, type FounderDepartureView } from "./founder-departures";
export * from "./autopilot";
export * from "./businesses";
export * from "./campaigns";
export * from "./capTable";
export * from "./channels";
export * from "./credentials";
export * from "./dashboards";
export * from "./departments";
export * from "./entities";
export * from "./events";
export * from "./finance";
export * from "./foundations";
export * from "./founders";
export * from "./goals";
export * from "./pages";
export * from "./page-quizzes";
export * from "./person-profiles";
export * from "./mail";
export * from "./notify-email";
export * from "./holidays";
export * from "./ideas";
export * from "./idea-drafts";
export * from "./inbox";
export * from "./integrations";
export * from "./journeys";
export * from "./legal";
export * from "./memberships";
export * from "./plans";
export * from "./playbooks";
export * from "./policies";
export * from "./product";
export * from "./product-signoffs";
export * from "./recordings";
export * from "./research";
export * from "./screens";
export * from "./skills";
export * from "./social";
export * from "./adults";
export * from "./tasks";
export * from "./training";
export { NEAR_CAP_SHARE, PLATFORM_BILLING_DETAIL, SESSION_PROBLEM_KINDS, sessionProblemKind, type OperatorMonitor, type SessionProblem, type SessionProblemKind } from "./operator-monitor";
export { boundMetricSql, FUNNEL_METRICS, METRIC_QUERIES, metricsRepo, metricWindowEnd, REAL_OUTCOME_PREDICATE, type FunnelMetric, type MetricFacts, type MetricQuery, type NorthStarWeek } from "./metrics";
export * from "./usage";
export * from "./workspaces";
export * from "./logos";
export * from "./conversations";
export * from "./preferences";
export * from "./devices";
export * from "./table-views";
export * from "./checkouts";
export * from "./portability";
export * from "./persona-portraits";
export * from "./site-terms-checks";
export * from "./team-calls";
export * from "./presence";
export * from "./cost-report";
export * from "./notifications";
export * from "./notify-facts";
export * from "./account-events";
export * from "./attributions";
export * from "./post-attributions";
export * from "./team-posts";
export * from "./post-media";
export * from "./people";
export * from "./showcase";
export { SaveTaskReportInput, TASK_REPORT_LIMITS } from "./task-reports";
export { reportsRepo, type FileReportInput, type OpenReport } from "./reports";
export { SaveSiteReleaseInput, SITE_REPORT_REASONS, siteContentHash, type SiteFile, type SiteHost, type SiteReportReason, type SiteReportResult } from "./sites";
