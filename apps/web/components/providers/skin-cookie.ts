/**
 * The signed-in person's skin (Settings › Preferences › Skins, `account_preferences.skin`, 0179), mirrored into a cookie
 * the same way as the text size (text-size-cookie.ts), so the root layout's head script (`SKIN_HEAD_SCRIPT`) stamps
 * `<html data-skin="pastel">` before the first paint. The account's row is the truth; GuidanceHost writes the cookie
 * whenever the preference is read or changed, naming its owner, and rewrites one that is someone else's.
 *
 * A skin is for the signed-in product only (founder, Nov 30, 2026): the head script stamps it on the signed-in paths
 * (`isSignedInPath`), never on the landing page, a project's public page or a person's public page, which keep their
 * own look. Shared by the server and the browser; no secrets, no "use client".
 */
import type { Skin } from "@foundmill/shared/constants";
import { COOKIE_MAX_AGE_SECONDS } from "@/lib/auth/constants";

export const SKIN_COOKIE = "fm_skin";

export function encodeSkinCookie(skin: Skin, owner: string): string {
  return `${skin}.${owner}`;
}

/** The `document.cookie` assignment that stores `skin` for `owner` for a year (browser only). */
export function skinCookieString(skin: Skin, owner: string, secure: boolean): string {
  return `${SKIN_COOKIE}=${encodeSkinCookie(skin, owner)}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; samesite=lax${secure ? "; secure" : ""}`;
}

/** The cookie's current value in this browser, or null. */
export function readSkinCookie(cookieHeader: string): string | null {
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SKIN_COOKIE) return rest.join("=");
  }
  return null;
}

/** The signed-in paths, as a regular expression the head script can carry (the same set as `isSignedInPath`). */
export const SKIN_PATH_SOURCE = "^/(?:home|onboarding|businesses|public-profile)$|^/new|^/b/|^/(?:network|communities|profiles)(?:/|$)";

/**
 * The inline script app/layout.tsx puts in <head>: before the first paint, on a signed-in path, it sets
 * `data-skin="pastel"` when the cookie holds that choice. Classic is the absence of the attribute. A failure leaves Classic.
 */
export const SKIN_HEAD_SCRIPT = `try{if(new RegExp(${JSON.stringify(SKIN_PATH_SOURCE)}).test(location.pathname)&&/(?:^|;\\s*)${SKIN_COOKIE}=pastel\\./.test(document.cookie))document.documentElement.setAttribute("data-skin","pastel")}catch(e){}`;
