/**
 * Deterministic seeded PRNG (Mulberry32 + FNV-1a 32-bit string hash).
 * Used exclusively on the server so delivery outcomes are reproducible from
 * (matchSeed, inningsNumber, sequenceNumber) without ever running in the browser.
 */
export function hashSeedString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class SeededRng {
  private state: number;

  constructor(seedInput: string | number) {
    this.state =
      typeof seedInput === "number"
        ? seedInput >>> 0
        : hashSeedString(seedInput);
    if (this.state === 0) {
      this.state = 0x6d2b79f5;
    }
  }

  /** Returns a float in [0, 1). */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Picks a weighted key from a positive-weight map. */
  pickWeighted<T extends string>(weights: Record<T, number>): T {
    const entries = Object.entries(weights) as Array<[T, number]>;
    let total = 0;
    for (const [, w] of entries) {
      if (w > 0) total += w;
    }
    if (total <= 0) {
      return entries[0][0];
    }
    let roll = this.next() * total;
    for (const [key, w] of entries) {
      if (w <= 0) continue;
      roll -= w;
      if (roll <= 0) return key;
    }
    return entries[entries.length - 1][0];
  }
}
