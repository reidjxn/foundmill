// @vitest-environment happy-dom
/**
 * `reachOf`, the page function the recipient checks read a step's reach with (security review of the gaps left by #448):
 * hidden fields, recipient chips and tel:/mailto: links are read, a long page never hides them, a clock or a drawing is
 * never taken for a phone, a press with no form reads the nearest box that holds a field, and secrets are never read.
 */
import { afterEach, describe, expect, it } from "vitest";
import { reachOf } from "./page-script";

const at = (html: string) => {
  document.body.innerHTML = html;
  return reachOf({ selector: '[data-fm-ref="s-0"]' });
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("reachOf", () => {
  it("reads a form's hidden fields, the selected option's value and a chip's address", () => {
    const r = at(`<form>
      <input type="hidden" name="to" value="gone@outside.example">
      <select name="from"><option value="pat@customer.example" selected>Pat</option><option value="other@x.example">Other</option></select>
      <span class="chip" data-hovercard-email="chip@contact.example">Chip Person</span>
      <input type="password" name="pw" value="secret@leak.example">
      <button data-fm-ref="s-0">Send</button></form>`);
    expect(r?.recipients).toEqual(["chip@contact.example", "gone@outside.example", "pat@customer.example"]);
  });

  it("reads tel: and mailto: links, cc included, and never a clock, a drawing or a style", () => {
    const r = at(`<form>
      <a href="tel:+14155550134">Call</a> <a href="mailto:a@x.example?cc=b@y.example">Mail</a>
      <p>Updated 2026-12-04 08:22, order 123456789</p>
      <svg><path d="M 1234567 8901234 L 5555555 6666666"></path></svg>
      <div style="transform: translate(1234567px, 7654321px)" data-ts="1733300000000"></div>
      <button data-fm-ref="s-0">Send</button></form>`);
    expect(r?.recipients).toEqual(["+14155550134", "a@x.example", "b@y.example"]);
  });

  it("a press in no form reads the nearest box that holds a field, and a long page never hides it", () => {
    const r = at(`<main>
      <section><p>${"Old message. ".repeat(6000)}</p><input name="to" value="gone@outside.example"></section>
      <section class="toolbar"><button data-fm-ref="s-0">Send</button></section></main>`);
    expect(r?.recipients).toEqual(["gone@outside.example"]);
    expect(r!.text.length).toBeLessThanOrEqual(20_000);
  });

  it("a pick is the option the driver would take by its label, or null", () => {
    document.body.innerHTML = `<select data-fm-ref="s-0"><option value="gone@outside.example">Gone   Person</option></select>`;
    expect(reachOf({ selector: '[data-fm-ref="s-0"]', pick: "Gone Person" })?.recipients).toEqual(["gone@outside.example"]);
    expect(reachOf({ selector: '[data-fm-ref="s-0"]', pick: "Nobody" })).toBeNull();
    expect(reachOf({ selector: '[data-fm-ref="s-9"]' })).toBeNull();
  });
});
