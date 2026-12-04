// STATE (concrete): hungry - heading for the nearest food (or prey) with the "seekFood" strategy. If there is
// nothing to eat anywhere, it wanders while it waits for food to grow.

import type { Creature } from "../model/Creature.ts";
import type { World } from "../model/World.ts";
import type { CreatureState } from "./CreatureState.ts";
import { EatingState } from "./EatingState.ts";
import { FleeingState } from "./FleeingState.ts";
import { LivingState } from "./LivingState.ts";

export class HungryState extends LivingState {
  public readonly name = "hungry";
  public readonly badge = "?";

  protected override nextState(creature: Creature, world: World): CreatureState | null {
    return this.isThreatened(creature, world) ? new FleeingState() : null;
  }

  protected act(creature: Creature, world: World): void {
    let eaten = this.moveUsing(creature.strategies.seekFood, creature, world);
    if (eaten === "no step") {
      eaten = this.moveUsing(creature.strategies.wander, creature, world);
    }
    if (eaten !== null && eaten !== "no step") {
      creature.setState(new EatingState(creature.species.eatingTicks, eaten));
    }
  }

  public clone(): HungryState {
    return new HungryState(); // no data of its own, so a new one is an exact copy
  }
}
