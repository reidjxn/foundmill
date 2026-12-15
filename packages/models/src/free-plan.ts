/**
 * Who pays decides the model (WP-13; founder, Nov 16 and Dec 4, 2026). Each service wraps the client on Foundmill's
 * Anthropic key with `enforceModelFunding` and a `fundingOf` that reads who pays for a call from its attribution: the
 * business's plan and billing, else the person's (the highest tier among the projects they own), else nobody (signed out).
 *
 * - `paid_plan`: the call runs as its route says, on the Anthropic client.
 * - `free_plan`: the call runs on GLM-5.3 Flash through the free-plan client (Z.ai, `createFreePlanModelClient`), every
 *   route included (`ResolveOptions.freePlan`; founder, Dec 4, 2026: "everything moves to GLM for Try; Foundmill pays
 *   Anthropic nothing for Try users"). Web search alone stays on Haiku 5.5 with Anthropic's server search (founder, the
 *   same day). Without a free-plan client a live call is refused, never moved to Anthropic; a mock client serves it
 *   itself, so `MODEL_MODE=mock` runs the whole path.
 * - `own_key`: refused before it leaves. A business on its own Anthropic key is served by a client built on that key.
 *
 * The refusal happens before the request leaves, so nothing is spent and nothing is booked; callers keep naming a route
 * and never a model.
 */
import { createModelClient, type CreateModelClientOptions } from "./client";
import { ModelNotFundedError } from "./errors";
import { MODEL_ENDPOINTS } from "./routing";
import { streamStructured } from "./structured-stream";
import type { z } from "zod";
import type { BatchItem, BatchItemResult, CompleteRequest, CompleteResult, CompleteResultWithJson, ModelClient, ModelMode, StreamStructuredRequest, StreamStructuredResult, UsageAttribution, WebSearchRequest, WebSearchResult } from "./types";

/** Who pays for a call (packages/config `modelFundingFor`, the same three values). */
export type ModelFunding = "paid_plan" | "free_plan" | "own_key";

/** Reads who pays from a call's attribution. Each service supplies its own, cached per business. */
export type FundingOf = (attribution: UsageAttribution | undefined) => Promise<ModelFunding>;

const OWN_KEY_ROUTE = "This call is for a business on its own Anthropic key and must run on that key.";
const FREE_UNAVAILABLE = "The team's AI is not available right now. Please try again in a little while.";
const FREE_BATCH = "The half-price check is not available on this plan. Run the check now instead.";

/**
 * The month's cap on what the free plan costs Foundmill (WP-13 T6; packages/db `cachedFreeCap`): while it is `held`,
 * every free call, web search included, is refused with its message before anything is spent. A paid plan never asks.
 */
export type FreeCapCheck = () => Promise<{ state: "open" | "slow" | "held"; heldMessage: string }>;

export interface EnforceModelFundingOptions {
  freeCap?: FreeCapCheck;
  /**
   * The client free calls run on: Foundmill's Z.ai key (`createFreePlanModelClient`), gated like the Anthropic client.
   * Null or unset: a live free call is refused (`free_unavailable`); a mock Anthropic client serves it itself.
   */
  freePlan?: ModelClient | null;
}

/**
 * The client on Foundmill's Z.ai key (WP-13 T10), or null when it cannot run live (MODEL_MODE=live and no
 * `ZAI_API_KEY`): free calls are then refused, never sent to Anthropic. Mock mode gives the mock client.
 */
export function createFreePlanModelClient(opts: CreateModelClientOptions & { mode: ModelMode }): ModelClient | null {
  if (opts.mode === "live" && !opts.apiKey) return null;
  return createModelClient({ ...opts, baseURL: MODEL_ENDPOINTS.zai.baseURL, auth: MODEL_ENDPOINTS.zai.auth });
}

export function enforceModelFunding(client: ModelClient, fundingOf: FundingOf, options: EnforceModelFundingOptions = {}): ModelClient {
  return new FundedModelClient(client, fundingOf, options);
}

type Target = { client: ModelClient; freePlan: boolean };

/** Methods live on the prototype, as on the gated client, so `{ ...client, complete }` overrides behave the same. */
class FundedModelClient implements ModelClient {
  readonly mode: ModelMode;
  /** Which client took a batch, so it is read and collected there. */
  private readonly batches = new Map<string, ModelClient>();

  constructor(
    private readonly anthropic: ModelClient,
    private readonly fundingOf: FundingOf,
    private readonly options: EnforceModelFundingOptions,
  ) {
    this.mode = anthropic.mode;
    // A client that cannot search or batch stays one that cannot: callers check for the method before offering it.
    if (!anthropic.searchWeb) Object.defineProperty(this, "searchWeb", { value: undefined });
    if (!anthropic.submitBatch) for (const m of ["submitBatch", "batchEnded", "collectBatch"]) Object.defineProperty(this, m, { value: undefined });
  }

  private async target(attribution: UsageAttribution | undefined, webSearch = false): Promise<Target> {
    const funding = await this.fundingOf(attribution);
    if (funding === "paid_plan") return { client: this.anthropic, freePlan: false };
    if (funding === "own_key") throw new ModelNotFundedError(OWN_KEY_ROUTE, "own_key_route");
    const cap = this.options.freeCap ? await this.options.freeCap() : null;
    if (cap?.state === "held") throw new ModelNotFundedError(cap.heldMessage, "free_cap");
    if (webSearch) return { client: this.anthropic, freePlan: true };
    const free = this.options.freePlan ?? (this.anthropic.mode === "mock" ? this.anthropic : null);
    if (!free) throw new ModelNotFundedError(FREE_UNAVAILABLE, "free_unavailable");
    return { client: free, freePlan: true };
  }

  complete<T>(req: CompleteRequest<T> & { schema: z.ZodType<T> }): Promise<CompleteResultWithJson<T>>;
  complete(req: CompleteRequest<unknown> & { schema?: undefined }): Promise<CompleteResult<unknown>>;
  async complete(req: CompleteRequest<unknown>): Promise<CompleteResult<unknown>> {
    const t = await this.target(req.attribution);
    return t.client.complete((t.freePlan ? { ...req, freePlan: true } : req) as CompleteRequest<unknown> & { schema?: undefined });
  }

  async streamStructured<T, E>(req: StreamStructuredRequest<T, E>): Promise<StreamStructuredResult<T, E>> {
    const t = await this.target(req.attribution);
    return streamStructured(t.client, t.freePlan ? { ...req, freePlan: true } : req);
  }

  async searchWeb(req: WebSearchRequest): Promise<WebSearchResult> {
    const t = await this.target(req.attribution, true);
    return this.anthropic.searchWeb!(t.freePlan ? { ...req, freePlan: true } : req);
  }

  /** All items of a batch belong to one business (batch.ts). Z.ai has no batch API, so a live free batch is refused. */
  async submitBatch(items: readonly BatchItem[]): Promise<{ batchId: string; count: number }> {
    const t = await this.target(items[0]?.request.attribution);
    if (t.freePlan && (t.client.mode === "live" || !t.client.submitBatch)) throw new ModelNotFundedError(FREE_BATCH, "free_batch");
    const submitted = await t.client.submitBatch!(t.freePlan ? items.map((i) => ({ ...i, request: { ...i.request, freePlan: true } })) : items);
    this.batches.set(submitted.batchId, t.client);
    return submitted;
  }

  batchEnded(batchId: string, businessId?: string): Promise<boolean> {
    return (this.batches.get(batchId) ?? this.anthropic).batchEnded!(batchId, businessId);
  }

  collectBatch<T>(batchId: string, items: readonly BatchItem<T>[]): Promise<BatchItemResult<T>[]> {
    return (this.batches.get(batchId) ?? this.anthropic).collectBatch!(batchId, items);
  }
}
