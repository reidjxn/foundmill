/**
 * The two functions the hosted browser runs inside a page (the sandbox's Chrome, through Playwright's `page.evaluate`):
 * `readPage` reads the page's text, its controls and its forms and stamps each control with this read's stamp, and
 * `stampedLabel` reads back the one element a stamp names, so a step presses only what was classified. They reach the
 * sandbox as source text (`PAGE_FUNCTIONS`), so they use nothing but the page's own DOM.
 */
import type { PageElement, PageForm } from "./classify";
import type { RawSnapshot } from "./sessions";

/* v8 ignore start -- runs inside the hosted page, not in Node */
export function readPage({ max, stamp }: { max: number; stamp: string }): Omit<RawSnapshot, "url"> {
  const SECRET = /pass|pwd|card|cvv|cvc|otp|code|pin|secret|token|ssn|iban|routing|account.?num|sort.?code|tax.?id/i;
  // Stamps of an earlier read are removed first, so a ref can only ever find the element it was given for.
  for (const old of Array.from(document.querySelectorAll("[data-fm-ref]"))) old.removeAttribute("data-fm-ref");
  const visible = (el: Element) => {
    const r = (el as HTMLElement).getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  const text = (v: string | null | undefined, n: number) => (v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  const labelOf = (el: Element): string => {
    const input = el as HTMLInputElement;
    const byLabel = input.labels && input.labels.length > 0 ? input.labels[0]!.innerText : "";
    const submit = input.tagName === "INPUT" && /^(submit|button|reset)$/.test(input.type) ? input.value : "";
    return text(el.getAttribute("aria-label") || byLabel || submit || (el as HTMLElement).innerText || input.placeholder || el.getAttribute("title") || el.getAttribute("alt") || input.name, 120);
  };
  const fieldOf = (el: Element) => {
    const input = el as HTMLInputElement;
    return { type: (input.type || el.tagName).toLowerCase(), name: text(input.name || input.id, 80), autocomplete: text(el.getAttribute("autocomplete"), 40), label: labelOf(el) };
  };
  // A field's current value, or "" for anything else and for a password, a file, a card or a code.
  const valueOf = (el: Element): string => {
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return "";
    const input = el as HTMLInputElement;
    const f = fieldOf(el);
    if (f.type === "password" || f.type === "file" || SECRET.test(`${f.name} ${f.autocomplete} ${f.label}`)) return "";
    return f.type === "checkbox" || f.type === "radio" ? (input.checked ? "on" : "off") : el.tagName === "SELECT" ? ((el as unknown as HTMLSelectElement).selectedOptions[0]?.text ?? "") : input.value;
  };
  const forms = Array.from(document.forms);
  const controls = Array.from(document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], [role=checkbox], [role=switch], [contenteditable=true]")).filter(visible).slice(0, max);
  const elements = controls.map((el, i) => {
    el.setAttribute("data-fm-ref", `${stamp}-${i}`);
    const input = el as HTMLInputElement;
    const tag = el.tagName;
    const type = (input.type || "").toLowerCase();
    const aria = el.getAttribute("role");
    const role = tag === "A" || aria === "link" ? "link" : tag === "SELECT" ? "select" : type === "checkbox" || aria === "checkbox" || aria === "switch" ? "checkbox" : type === "radio" ? "radio" : type === "file" ? "file" : tag === "BUTTON" || aria === "button" || /^(submit|button|reset|image)$/.test(type) ? "button" : tag === "INPUT" || tag === "TEXTAREA" || el.getAttribute("contenteditable") === "true" ? "textbox" : "other";
    const form = input.form ? forms.indexOf(input.form) : -1;
    const around = el.closest("form, section, article, dialog, [role=dialog], main") ?? el.parentElement;
    return { ...fieldOf(el), role, near: text((around as HTMLElement | null)?.innerText, 400), ...(tag === "A" ? { href: (el as HTMLAnchorElement).href } : {}), ...(form >= 0 ? { form } : {}) };
  });
  const values = controls
    .map((el) => {
      const value = valueOf(el);
      const label = fieldOf(el).label;
      return label && value ? `${label}: ${text(value, 200)}` : "";
    })
    .filter(Boolean);
  const body = document.body?.innerText ?? "";
  const captcha = Boolean(document.querySelector("iframe[src*='recaptcha'], iframe[src*='hcaptcha'], iframe[src*='challenges.cloudflare'], iframe[src*='turnstile'], .g-recaptcha, .h-captcha, [data-sitekey]")) || /verify (that )?you('| a)re (a )?human|are you a robot|unusual traffic/i.test(body.slice(0, 4000));
  const password = controls.some((el) => (el as HTMLInputElement).type === "password" && el.getAttribute("autocomplete") !== "new-password");
  // A page that asks for a code it sent (two-step sign-in) is the founder's too, with or without a password field.
  const codePage = controls.length <= 12 && /(enter|type) (the|your) (\d-digit )?(verification |security |login |sign-in )?code|we (just )?(sent|emailed|texted) (you )?a (\d-digit )?(verification |security |login )?code|two[- ]step verification|authenticator app/i.test(body.slice(0, 4000));
  const signIn = codePage || (password && (controls.length <= 12 || /\/(login|log-in|signin|sign-in|sign_in|auth|sso)(\/|\?|$)/i.test(location.pathname)));
  return {
    title: text(document.title, 200),
    text: [body.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim(), ...values].join("\n"),
    elements: elements as PageElement[],
    forms: forms.map((f) => ({ ...(f.getAttribute("action") ? { action: f.action } : {}), fields: Array.from(f.elements).slice(0, 40).map(fieldOf) })) as PageForm[],
    needsFounder: captcha ? "captcha" : signIn ? "sign_in" : null,
  };
}
/* v8 ignore stop */

/** Runs in the page: the role-independent words of the one element a stamp names, or null when it names none or several. */
/* v8 ignore start -- runs inside the hosted page, not in Node */
/**
 * What the stamped element would reach, read from the live page for the gateway's recipient checks (never shown to the
 * agent): `recipients`, every email and phone it could send to, in full; `text`, the box's text (at most 20,000
 * characters). With `pick` on a select: the option the driver would pick by that label, or null when there is none.
 * Otherwise, for a press: its form (with the fields tied to it from outside), else its dialog, else the whole page.
 * Recipients come from field values (hidden ones too; phones never from a password, card or code field), the
 * selected options, and the attributes that carry addresses (mailto:, tel: and sms: links, titles, labels, contact
 * data); the text adds emails only, so a clock or a chart on the page never reads as a phone. Null when the element is gone.
 */
export function reachOf({ selector, pick }: { selector: string; pick?: string }): { recipients: string[]; text: string; capped?: boolean } | null {
  const el = document.querySelector(selector);
  if (!el) return null;
  const found = new Set<string>();
  // More than 5,000 cannot all be checked: the reach is then marked capped, and the step is refused, never run half-checked.
  let capped = false;
  const add = (r: string) => (found.size < 5000 ? found.add(r) : (capped = !found.has(r) || capped));
  const take = (v: string | null | undefined, phones: boolean) => {
    if (!v) return;
    for (const e of v.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? []) add(e.toLowerCase());
    if (!phones) return;
    for (const p of v.match(/\+?\d[\d\s().-]{6,}\d/g) ?? []) {
      const n = p.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
      if (n.replace(/\D/g, "").length >= 8) add(n);
    }
  };
  const done = (text: string) => ({ recipients: [...found].sort(), text: text.slice(0, 20_000), ...(capped ? { capped } : {}) });
  const squash = (v: string) => v.replace(/\s+/g, " ").trim();
  // An option's label, as Playwright picks by it: the label attribute, else its text.
  const labelOf = (o: HTMLOptionElement) => o.label || o.text || "";
  if (pick !== undefined) {
    if (el.tagName !== "SELECT") return done("");
    const option = Array.from((el as HTMLSelectElement).options).find((o) => squash(labelOf(o)) === squash(pick));
    if (!option) return null;
    take(`${labelOf(option)}\n${option.value}`, true);
    return done(`${labelOf(option)}\n${option.value}`);
  }
  const SECRET = /pass|pwd|card|cvv|cvc|otp|code|pin|secret|token|ssn|iban|routing|account.?num|sort.?code|tax.?id/i;
  const form = (el as HTMLButtonElement).form ?? el.closest("form");
  // Its form, else its dialog, else the whole page: a compose screen with no form keeps its To anywhere on it.
  const box: Element = form ?? el.closest("dialog, [role=dialog]") ?? document.body;
  const nodes = new Set<Element>([...Array.from(box.querySelectorAll("*")), ...(form ? Array.from(form.elements) : [])]);
  for (const node of nodes) {
    if (node.closest("svg")) continue;
    const field = node as HTMLInputElement;
    if (/^(INPUT|TEXTAREA)$/.test(node.tagName)) {
      const named = `${field.name ?? ""} ${field.type ?? ""} ${node.getAttribute("autocomplete") ?? ""} ${node.id} ${field.labels?.[0]?.innerText ?? ""}`;
      // Emails from every field, whatever it is called ("Gift card recipient"); phones only from a field that is no secret.
      if (field.type !== "file") take(field.value, field.type !== "password" && !SECRET.test(named));
    }
    if (node.tagName === "SELECT") for (const o of Array.from((node as HTMLSelectElement).selectedOptions)) take(`${labelOf(o)}\n${o.value}`, true);
    for (const a of Array.from(node.attributes)) {
      const carries = a.name === "title" || a.name === "aria-label" || (a.name === "href" && /^(mailto|tel|sms):/i.test(a.value)) || (a.name.startsWith("data-") && /email|phone|recipient|contact|hovercard|address/i.test(a.name));
      // A mailto: link's whole address, its cc and bcc too, decoded where it can be.
      if (carries) take(a.name === "href" ? ` ${a.value.replace(/^[a-z]+:/i, " ").replace(/[?&=,;]/g, " ")} ${(() => { try { return decodeURIComponent(a.value).replace(/[:?&=,;]/g, " "); } catch { return ""; } })()}` : a.value, true);
    }
  }
  const text = (box as HTMLElement).innerText ?? "";
  take(text, false);
  return done(text);
}

export function stampedLabel(selector: string): string | null {
  const found = document.querySelectorAll(selector);
  if (found.length !== 1) return null;
  const el = found[0] as HTMLInputElement;
  const byLabel = el.labels && el.labels.length > 0 ? el.labels[0]!.innerText : "";
  const submit = el.tagName === "INPUT" && /^(submit|button|reset)$/.test(el.type) ? el.value : "";
  return (el.getAttribute("aria-label") || byLabel || submit || el.innerText || el.placeholder || el.getAttribute("title") || el.getAttribute("alt") || el.name || "").replace(/\s+/g, " ").trim().slice(0, 120);
}
/* v8 ignore stop */

/** The source of both functions, for the script that runs in the sandbox. */
// `__name`: a bundler that keeps function names (tsx, esbuild `keepNames`) wraps them in calls to it.
/** The emails and phone numbers in a text, lower case and phones as digits: the set a press is checked, and re-checked, against. */
export function recipientsIn(text: string): string[] {
  const emails = (text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? []).map((e) => e.toLowerCase());
  // Phones as the gateway normalizes them (digits, and a leading "+"), so the suppression hash matches.
  const phones = (text.match(/\+?\d[\d\s().-]{6,}\d/g) ?? []).map((p) => p.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "")).filter((d) => d.replace(/\D/g, "").length >= 8);
  return [...new Set([...emails, ...phones])].sort();
}

export const PAGE_FUNCTIONS = `const __name = (f) => f;\nconst readPage = ${readPage.toString()};\nconst stampedLabel = ${stampedLabel.toString()};\nconst reachOf = ${reachOf.toString()};\nconst recipientsIn = ${recipientsIn.toString()};`;
