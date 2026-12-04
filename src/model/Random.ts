// Random numbers that can be repeated. The simulation never calls Math.random() directly: it asks a
// RandomSource. A run with the same seed gives the same creatures doing the same things - and a test can pass
// in a source that always returns the number it wants.

export interface RandomSource {
  /** A number from 0 (inclusive) up to 1 (exclusive), like Math.random(). */
  next(): number;
}

/** A small, fast, seeded generator ("mulberry32"). The same seed always gives the same numbers. */
export class SeededRandom implements RandomSource {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  public next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

/** A whole number from 0 up to (but not including) `count`. */
export function randomInt(random: RandomSource, count: number): number {
  return Math.floor(random.next() * count);
}

/** One item of a list, picked at random (the list must not be empty). */
export function randomItem<T>(random: RandomSource, items: readonly T[]): T {
  return items[randomInt(random, items.length)];
}
