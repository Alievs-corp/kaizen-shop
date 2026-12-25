export type Opening = { phase: "suspense" | "open"; animated: boolean };

export const suspenseDuration = 1400;

const flightGap = 130;
const longestQueue = 900;

export function startOpening(reducedMotion: boolean): Opening {
  return reducedMotion ? { phase: "open", animated: false } : { phase: "suspense", animated: true };
}

export function flightDelay(index: number, count: number): number {
  return index * Math.min(flightGap, longestQueue / Math.max(count, 1));
}
