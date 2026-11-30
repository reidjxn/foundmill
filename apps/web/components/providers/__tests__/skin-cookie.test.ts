/**
 * The skin cookie (components/providers/skin-cookie.ts): names its owner, round-trips through document.cookie, and the
 * head script stamps Pastel before the first paint on a signed-in path only, never on the landing page or a public page.
 */
import { describe, expect, it } from "vitest";
import { isSignedInPath } from "../guidance-context";
import { encodeSkinCookie, readSkinCookie, SKIN_COOKIE, SKIN_HEAD_SCRIPT, SKIN_PATH_SOURCE, skinCookieString } from "../skin-cookie";

/** Runs the head script against a fake document and location; answers the attribute it left, or null. */
function stamp(cookie: string, pathname: string): string | null {
  let attr: string | null = null;
  const document = { cookie, documentElement: { setAttribute: (_: string, v: string) => (attr = v) } };
  new Function("document", "location", SKIN_HEAD_SCRIPT)(document, { pathname });
  return attr;
}

describe("skin cookie", () => {
  it("writes a year-long, lax, path-wide cookie naming its owner, which the reader finds among others", () => {
    expect(encodeSkinCookie("pastel", "dev")).toBe("pastel.dev");
    const s = skinCookieString("pastel", "dev", true);
    expect(s).toMatch(new RegExp(`^${SKIN_COOKIE}=pastel\\.dev; path=/; max-age=\\d+; samesite=lax; secure$`));
    expect(readSkinCookie(`a=1; ${SKIN_COOKIE}=pastel.dev; b=2`)).toBe("pastel.dev");
    expect(readSkinCookie("a=1")).toBeNull();
  });

  it("stamps Pastel on signed-in paths only, and only for a pastel cookie", () => {
    const pastel = `${SKIN_COOKIE}=pastel.dev`;
    for (const path of ["/b/abc/today", "/b/abc/settings/preferences", "/home", "/new", "/network", "/profiles/x", "/onboarding"]) expect(stamp(pastel, path), path).toBe("pastel");
    // The landing page, a project's public page, a person's page, an invitation, an email page: never.
    for (const path of ["/", "/p/northwind", "/u/ada", "/i/token", "/a/token", "/email/pause", "/login", "/examples/x"]) expect(stamp(pastel, path), path).toBeNull();
    expect(stamp(`${SKIN_COOKIE}=classic.dev`, "/home")).toBeNull();
    expect(stamp(`x${SKIN_COOKIE}=pastel.dev`, "/home")).toBeNull();
    expect(stamp("", "/home")).toBeNull();
  });

  it("matches the same paths as isSignedInPath", () => {
    const re = new RegExp(SKIN_PATH_SOURCE);
    for (const path of ["/", "/home", "/b/x", "/new", "/new/idea", "/businesses", "/public-profile", "/network", "/communities/a", "/profiles", "/p/x", "/u/x", "/login", "/homes"]) {
      expect(re.test(path), path).toBe(isSignedInPath(path));
    }
  });
});
