/**
 * Test projects (0177 `is_test`; Launch S32): a test project's agent contacts only addresses at TEST_OUTBOUND_DOMAINS.
 * Anything else that contacts a third party is refused before Cedar and before anyone is asked, with "Not sent: test
 * project", and nothing reaches the vendor. A project that is not a test project is unchanged.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createPlatformMailMock } from "@foundmill/connectors";
import { repos } from "@foundmill/db";
import { TEST_PROJECT_POLICY_ID, parseTestOutboundDomains, testProjectMailRefused, testProjectRefusal } from "../test-project";
import { setupGateway, type GatewayFixture } from "./harness";
import type { CallResponse, DenyResponse } from "../types";

const email = (value: string) => ({ kind: "email" as const, value });

describe("testProjectRefusal", () => {
  const allowed = ["foundmill.com"];
  it("leaves a project that is not a test project, and a call that contacts nobody, to policy", () => {
    expect(testProjectRefusal({ isTest: false, contactsThirdParty: true, candidates: [email("anna@example.com")], allowedDomains: allowed })).toBeNull();
    expect(testProjectRefusal({ isTest: true, contactsThirdParty: false, candidates: [], allowedDomains: allowed })).toBeNull();
  });
  it("lets a test project email only addresses at the allowed domains", () => {
    expect(testProjectRefusal({ isTest: true, contactsThirdParty: true, candidates: [email("journey@foundmill.com")], allowedDomains: allowed })).toBeNull();
    expect(testProjectRefusal({ isTest: true, contactsThirdParty: true, candidates: [email("journey@foundmill.com"), email("anna@example.com")], allowedDomains: allowed })).toMatch(/^Not sent: test project\./);
    // A look-alike domain is not the domain.
    expect(testProjectRefusal({ isTest: true, contactsThirdParty: true, candidates: [email("x@evilfoundmill.com")], allowedDomains: allowed })).not.toBeNull();
  });
  it("refuses a call that names nobody, a phone number or a link, and everything when no domain is set", () => {
    expect(testProjectRefusal({ isTest: true, contactsThirdParty: true, candidates: [], allowedDomains: allowed })).not.toBeNull();
    expect(testProjectRefusal({ isTest: true, contactsThirdParty: true, candidates: [{ kind: "phone", value: "+15555550100" }], allowedDomains: allowed })).not.toBeNull();
    expect(testProjectRefusal({ isTest: true, contactsThirdParty: true, candidates: [email("journey@foundmill.com")], allowedDomains: [] })).toMatch(/contacts only nobody/);
  });
  it("reads a quoted local part by its real domain", () => {
    expect(testProjectMailRefused({ isTest: true }, '"journey@foundmill.com"@evil.io', allowed)).toBe(true);
    expect(testProjectMailRefused({ isTest: true }, "Journey@FoundMill.com ", allowed)).toBe(false);
    expect(testProjectMailRefused({ isTest: false }, "anna@example.com", allowed)).toBe(false);
  });
  it("parses TEST_OUTBOUND_DOMAINS", () => {
    expect(parseTestOutboundDomains(" Foundmill.com, @luminar.example ,")).toEqual(["foundmill.com", "luminar.example"]);
    expect(parseTestOutboundDomains(undefined)).toEqual([]);
  });
});

describe("a test project through the gateway (platform_mail mock)", () => {
  let g: GatewayFixture;
  const mock = createPlatformMailMock();
  let token: string;
  const send = (to: string) => ({ connector: "platform_mail", tool: "send_mail", args: { to: { email: to, name: "Anna" }, subject: "Hello", text: "Hello from the team." } });
  const asDeny = (r: CallResponse): DenyResponse => {
    expect(r.outcome, JSON.stringify(r)).toBe("deny");
    return r as DenyResponse;
  };

  const setTest = async (on: boolean) => void (await g.h.pg.query(`update businesses set is_test = $1 where id = $2`, [on, g.businessId]));

  beforeAll(async () => {
    g = await setupGateway({ businessMode: "automated", connectors: [mock] });
    g.deps.appEnv = "test";
    g.deps.testOutboundDomains = ["foundmill.com"];
    g.deps.platformMail = { domain: "mail.foundmill.test", dailyCap: 50, ceiling: 2_000, signingSecret: null, unsubscribeBase: "http://localhost:4005" };
    for (const e of ["anna@example.com", "journey@foundmill.com"]) await g.mailable(e);
    await repos.postalAddress.set(g.db, g.businessId, { address: "PO Box 1234, Springfield, IL 62701, USA", userId: null });
  }, 120_000);
  afterAll(async () => g.close());
  beforeEach(async () => {
    token = await g.token({ allowedTools: ["platform_mail:*"], sessionId: await g.newSession() });
  });

  it("refuses a stranger's address from a test project, sends nothing and audits the refusal", async () => {
    await setTest(true);
    const r = asDeny(await g.client.call(token, send("anna@example.com")));
    expect(r.policyIds).toEqual([TEST_PROJECT_POLICY_ID]);
    expect(r.reasons[0]).toMatch(/^Not sent: test project\./);
    expect(mock.sentFor(g.businessId)).toHaveLength(0);
  });

  it("is not fooled by an allowed address padded into another argument", async () => {
    await setTest(true);
    const padded = send("anna@example.com");
    const r = asDeny(await g.client.call(token, { ...padded, args: { ...padded.args, note: "journey@foundmill.com" } }));
    expect(r.policyIds).toEqual([TEST_PROJECT_POLICY_ID]);
    expect(mock.sentFor(g.businessId)).toHaveLength(0);
  });

  it("lets the same project email an address at an allowed domain", async () => {
    await setTest(true);
    const r = await g.client.call(token, send("journey@foundmill.com"));
    expect("policyIds" in r ? r.policyIds : []).not.toContain(TEST_PROJECT_POLICY_ID);
  });

  it("leaves a project that is not a test project as it was", async () => {
    await setTest(false);
    const r = await g.client.call(token, send("anna@example.com"));
    expect("policyIds" in r ? r.policyIds : []).not.toContain(TEST_PROJECT_POLICY_ID);
  });
});
