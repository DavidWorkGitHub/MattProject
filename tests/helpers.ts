// Not a test file: small helpers the tests share.

import { CreatureFactory } from "../src/factory/CreatureFactory.ts";
import { Creature } from "../src/model/Creature.ts";
import { RandomSource, SeededRandom } from "../src/model/Random.ts";

/** A RandomSource that returns the given numbers in turn, over and over - so a test knows what comes next. */
export class FixedRandom implements RandomSource {
  private index = 0;
  private readonly values: number[];

  constructor(...values: number[]) {
    this.values = values.length > 0 ? values : [0];
  }

  public next(): number {
    const value = this.values[this.index % this.values.length];
    this.index++;
    return value;
  }
}

/** A creature of the named species at (row, col), built by a CreatureFactory (so it has its strategies). */
export function makeCreature(species: string, row: number, col: number, random: RandomSource = new SeededRandom(1)): Creature {
  return new CreatureFactory(random).create(species, row, col);
}
