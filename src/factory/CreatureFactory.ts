// FACTORY: the one place that knows how to build a creature. Callers ask for a species by name -
// factory.create("rabbit", row, col) - and get back a creature that is ready to go: named ("rabbit 3"), with
// its species' settings, its STRATEGIES for moving (see strategy/), and its starting STATE (see
// state/). Nobody else calls "new Creature(...)", so when building a creature gets more
// complicated (strategies, a starting STATE, ...), only this class changes.

import { Creature } from "../model/Creature.ts";
import { RandomSource } from "../model/Random.ts";
import { World } from "../model/World.ts";
import { FleeStrategy } from "../strategy/FleeStrategy.ts";
import { MovementStrategy } from "../strategy/MovementStrategy.ts";
import { PatrolStrategy } from "../strategy/PatrolStrategy.ts";
import { RandomWalkStrategy } from "../strategy/RandomWalkStrategy.ts";
import { SeekStrategy } from "../strategy/SeekStrategy.ts";
import type { CreatureState } from "../state/CreatureState.ts";
import { WanderingState } from "../state/WanderingState.ts";
import { SPECIES, Species } from "./Species.ts";

export class CreatureFactory {
  private readonly random: RandomSource;
  private readonly made = new Map<string, number>(); // how many of each species it has made, for the names

  constructor(random: RandomSource) {
    this.random = random;
  }

  /** The names of every species it can make, e.g. ["ant", "rabbit", ...]. */
  public speciesNames(): string[] {
    return Object.keys(SPECIES);
  }

  /** Makes a creature of the named species, at (row, col). Throws for a species it doesn't know. */
  public create(speciesName: string, row: number, col: number): Creature {
    const species: Species | undefined = SPECIES[speciesName];
    if (!species) {
      throw new Error(`CreatureFactory: unknown species "${speciesName}"`);
    }
    const number = (this.made.get(speciesName) ?? 0) + 1;
    this.made.set(speciesName, number);
    return this.build(`${speciesName} ${number}`, species, row, col, new WanderingState());
  }

  /**
   * Re-makes a creature from saved details (used when a Memento is restored): the same name, place, hunger
   * and state, with fresh strategies.
   */
  public rebuild(name: string, speciesName: string, row: number, col: number, hunger: number, state: CreatureState): Creature {
    const species: Species | undefined = SPECIES[speciesName];
    if (!species) {
      throw new Error(`CreatureFactory: unknown species "${speciesName}"`);
    }
    const creature = this.build(name, species, row, col, state);
    creature.hunger = hunger;
    return creature;
  }

  /** How many of each species it has made (saved in a Memento, so names carry on from the right number). */
  public getCounts(): Map<string, number> {
    return new Map(this.made);
  }

  /** Sets how many of each species it has made (when a Memento is restored). */
  public setCounts(counts: ReadonlyMap<string, number>): void {
    this.made.clear();
    for (const [species, count] of counts) this.made.set(species, count);
  }

  private build(name: string, species: Species, row: number, col: number, state: CreatureState): Creature {
    const wander: MovementStrategy = species.wander === "patrol"
      ? new PatrolStrategy(this.random)
      : new RandomWalkStrategy(this.random);
    const strategies = { wander, seekFood: SeekStrategy.food(), flee: new FleeStrategy() };

    return new Creature(name, species, row, col, strategies, state);
  }

  /** Makes a creature in a random empty square of the world, and adds it. Null if the world is full. */
  public spawn(speciesName: string, world: World): Creature | null {
    const square = world.randomEmptySquare(this.random);
    if (!square) return null;
    const creature = this.create(speciesName, square.row, square.col);
    world.addCreature(creature);
    return creature;
  }
}
