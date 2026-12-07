import { describe, expect, it } from "vitest";
import { outwardTool } from "../activities/session";

describe("the tools whose text leaves the project get the copied-text check", () => {
  it("are those whose policy hints contact a third party, never the hosted browser's or the platform's own", () => {
    for (const [c, t] of [["resend", "send_mail"], ["platform_mail", "send_mail"], ["buffer", "queue_post"], ["sendgrid", "schedule_campaign"], ["hubspot_mcp", "manage_social_posts"], ["gmail", "send_message"]]) expect(outwardTool(c!, t!), `${c}.${t}`).toBe(true);
    for (const [c, t] of [["gmail", "create_draft"], ["buffer", "list_channels"], ["web", "fetch_page"], ["browser_web_1", "fill"], ["no_such_connector", "send"]]) expect(outwardTool(c!, t!), `${c}.${t}`).toBe(false);
  });
});
