import { describe, expect, it } from "vitest";
import { projectLinksIn, withProjectLinks } from "../activities/project-links";

describe("the founder's project link in a report", () => {
  it("finds a Lovable project link in a tool result's text or structured part, once", () => {
    expect(projectLinksIn({ text: "Project lov_demo_1", structured: { id: "lov_demo_1", url: "https://lovable.dev/projects/lov_demo_1" } })).toEqual(["https://lovable.dev/projects/lov_demo_1"]);
    expect(projectLinksIn("see https://lovable.dev/projects/a1 and https://lovable.dev/projects/a1")).toEqual(["https://lovable.dev/projects/a1"]);
    expect(projectLinksIn({ url: "https://lovable.dev/pricing" })).toEqual([]);
  });

  it("adds a link the report lacks and leaves a report that has it alone", () => {
    expect(withProjectLinks("## Status\n\nBuilt so far: the menu.\n", ["https://lovable.dev/projects/a1"])).toBe("## Status\n\nBuilt so far: the menu.\n\nLovable project link: https://lovable.dev/projects/a1 (unverified, from a tool result)");
    expect(withProjectLinks("Open https://lovable.dev/projects/a1 to see it.", ["https://lovable.dev/projects/a1"])).toBeNull();
    expect(withProjectLinks("Nothing read.", [])).toBeNull();
  });
});
