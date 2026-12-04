// STRATEGY (concrete): patrol - keep going in a straight line, and only turn (at random) when blocked.
// Unlike the other strategies, it remembers something between steps (its heading), so each creature needs a
// PatrolStrategy of its own - the CreatureFactory makes one for each.

import type { Creature } from "../model/Creature.ts";
import { randomItem, RandomSource } from "../model/Random.ts";
import type { World } from "../model/World.ts";
import { MovementStrategy, possibleSteps, RIGHT, Step } from "./MovementStrategy.ts";

export class PatrolStrategy implements MovementStrategy {
  public readonly name = "patrol";
  private readonly random: RandomSource;
  private heading: Step = RIGHT;

  constructor(random: RandomSource) {
    this.random = random;
  }

  public nextStep(creature: Creature, world: World): Step | null {
    const ahead = world.canMoveTo(creature, creature.row + this.heading.dRow, creature.col + this.heading.dCol);
    if (ahead) return this.heading;

    const steps = possibleSteps(creature, world);
    if (steps.length === 0) return null;
    this.heading = randomItem(this.random, steps);
    return this.heading;
  }
}
