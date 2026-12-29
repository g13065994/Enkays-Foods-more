export type IntroDecision = "show-intro" | "remember" | "nothing";

const BOTS = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|lighthouse/i;

/**
 * The intro is shown once: only when the very first page a device opens is the
 * plain home page. Landing anywhere else in the shop also counts as a visit.
 */
export function introDecision(input: { pathname: string; hasQuery: boolean; seen: boolean; userAgent: string; prefetch: boolean }): IntroDecision {
  if (input.seen || input.prefetch || BOTS.test(input.userAgent)) return "nothing";
  if (input.pathname === "/" && !input.hasQuery) return "show-intro";
  return "remember";
}
