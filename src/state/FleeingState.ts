// STATE (concrete): fleeing - running away from a predator with the "flee" strategy, until it is safe.

import type { Creature } from "../model/Creature.ts";
import type { World } from "../model/World.ts";
import type { CreatureState } from "./CreatureState.ts";
import { HungryState } from "./HungryState.ts";
import { LivingState } from "./LivingState.ts";
import { WanderingState } from "./WanderingState.ts";

export class FleeingState extends LivingState {
  public readonly name = "fleeing";
  public readonly badge = "!";

  protected override nextState(creature: Creature, world: World): CreatureState | null {
    if (this.isThreatened(creature, world)) return null;
    return creature.hunger >= creature.species.hungryAt ? new HungryState() : new WanderingState();
  }

  protected act(creature: Creature, world: World): void {
    this.moveUsing(creature.strategies.flee, creature, world);
  }

  public clone(): FleeingState {
    return new FleeingState(); // no data of its own, so a new one is an exact copy
  }
}
