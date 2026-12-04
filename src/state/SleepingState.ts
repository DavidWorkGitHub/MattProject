// STATE (concrete): sleeping - stays still for a while, and gets hungry at half the speed. A predator right
// next to it wakes it up. This state keeps data of its own (how long is left to sleep), so every sleep needs
// a new SleepingState object.

import type { Creature } from "../model/Creature.ts";
import type { World } from "../model/World.ts";
import type { CreatureState } from "./CreatureState.ts";
import { FleeingState } from "./FleeingState.ts";
import { LivingState } from "./LivingState.ts";
import { WanderingState } from "./WanderingState.ts";

export class SleepingState extends LivingState {
  public readonly name = "sleeping";
  public readonly badge = "z";
  private ticksLeft: number;

  constructor(ticks: number) {
    super();
    this.ticksLeft = ticks;
  }

  protected override hungerPerTick(creature: Creature): number {
    return creature.species.hungerPerTick / 2;
  }

  protected override nextState(creature: Creature, world: World): CreatureState | null {
    if (this.isThreatened(creature, world, 1)) return new FleeingState();
    if (this.ticksLeft <= 0) return new WanderingState();
    return null;
  }

  protected act(): void {
    this.ticksLeft--;
  }

  public clone(): SleepingState {
    return new SleepingState(this.ticksLeft);
  }
}
