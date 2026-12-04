// STATE (concrete): eating - stays still for a few ticks while its hunger goes down, then wanders again.
// Not a LivingState: nothing interrupts a meal, and a creature can't starve while it is eating.

import type { Creature } from "../model/Creature.ts";
import type { Food } from "../model/Food.ts";
import type { World } from "../model/World.ts";
import type { CreatureState } from "./CreatureState.ts";
import { WanderingState } from "./WanderingState.ts";

export class EatingState implements CreatureState {
  public readonly name = "eating";
  public readonly badge = "*";
  /** What it is eating - food, or another creature. */
  public readonly meal: Creature | Food;
  private readonly totalTicks: number;
  private ticksLeft: number;

  constructor(ticks: number, meal: Creature | Food) {
    this.totalTicks = Math.max(1, ticks);
    this.ticksLeft = this.totalTicks;
    this.meal = meal;
  }

  public clone(): EatingState {
    const copy = new EatingState(this.totalTicks, this.meal);
    copy.ticksLeft = this.ticksLeft;
    return copy;
  }

  public update(creature: Creature, _world: World): void {
    creature.hunger = Math.max(0, creature.hunger - creature.species.mealValue / this.totalTicks);
    this.ticksLeft--;
    if (this.ticksLeft <= 0) {
      creature.setState(new WanderingState());
    }
  }
}
