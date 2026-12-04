// STRATEGY (concrete): wander at random - now and then stay put, otherwise step in a random free direction.

import type { Creature } from "../model/Creature.ts";
import { randomItem, RandomSource } from "../model/Random.ts";
import type { World } from "../model/World.ts";
import { MovementStrategy, possibleSteps, Step } from "./MovementStrategy.ts";

export class RandomWalkStrategy implements MovementStrategy {
  public readonly name = "random walk";
  private readonly random: RandomSource;
  private readonly restChance: number;

  /** restChance: how likely it is to stay put on a step (0 = never, 1 = always). */
  constructor(random: RandomSource, restChance = 0.3) {
    this.random = random;
    this.restChance = restChance;
  }

  public nextStep(creature: Creature, world: World): Step | null {
    if (this.random.next() < this.restChance) return null;
    const steps = possibleSteps(creature, world);
    return steps.length > 0 ? randomItem(this.random, steps) : null;
  }
}
