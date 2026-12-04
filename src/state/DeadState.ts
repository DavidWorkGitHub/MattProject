// STATE (concrete): dead - lies still for a few ticks (so you can see it), then is taken off the grid.

import type { Creature } from "../model/Creature.ts";
import type { World } from "../model/World.ts";
import type { CreatureState } from "./CreatureState.ts";

export class DeadState implements CreatureState {
  public readonly name: string;
  public readonly badge = "x";
  private readonly cause: string;
  private ticksLeft: number;

  constructor(cause: string, ticks = 10) {
    this.cause = cause;
    this.name = `dead (${cause})`;
    this.ticksLeft = ticks;
  }

  public clone(): DeadState {
    return new DeadState(this.cause, this.ticksLeft);
  }

  public update(creature: Creature, world: World): void {
    this.ticksLeft--;
    if (this.ticksLeft <= 0) {
      world.removeCreature(creature);
    }
  }
}
