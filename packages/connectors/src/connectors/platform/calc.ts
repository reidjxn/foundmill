/**
 * The `calculate` platform tool's arithmetic (launch gate, Nov 29, 2026): an agent that adds cost lines or works out a
 * margin gets the number from code, not from its own mental arithmetic (golden `costing.landed` stated a £0.28 subtotal
 * for £0.19). Numbers, + - * /, parentheses and unary minus only: a small recursive-descent parser, never `eval`.
 */
import { PlatformToolError } from "./tools";

export function calculate(expression: string): number {
  const src = expression.replace(/[\s,]+/g, "");
  let i = 0;
  const fail = (why: string): never => {
    throw new PlatformToolError("invalid_state", `cannot calculate "${expression}": ${why}`);
  };
  const peek = (): string => src[i] ?? "";
  function number(): number {
    const m = /^\d+(?:\.\d+)?|^\.\d+/.exec(src.slice(i));
    if (!m) fail(i < src.length ? `unexpected "${peek()}"` : "it ends too soon");
    i += m![0].length;
    return Number(m![0]);
  }
  function factor(): number {
    if (peek() === "-") {
      i++;
      return -factor();
    }
    if (peek() === "(") {
      i++;
      const v = sum();
      if (peek() !== ")") fail("a parenthesis is not closed");
      i++;
      return v;
    }
    return number();
  }
  function product(): number {
    let v = factor();
    while (peek() === "*" || peek() === "/") {
      const op = src[i++];
      const r = factor();
      if (op === "/" && r === 0) fail("it divides by zero");
      v = op === "*" ? v * r : v / r;
    }
    return v;
  }
  function sum(): number {
    let v = product();
    while (peek() === "+" || peek() === "-") {
      const op = src[i++];
      const r = product();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  if (!src) fail("it is empty");
  const value = sum();
  if (i < src.length) fail(`unexpected "${peek()}"`);
  // Rounded to 10 decimal places, so 0.1 + 0.2 reads 0.3.
  return Math.round(value * 1e10) / 1e10;
}
