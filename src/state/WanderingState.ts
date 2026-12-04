// STATE (concrete): wandering - moving about using the creature's "wander" strategy, getting hungrier.

import { SimulationConfig } from "../config/SimulationConfig.ts";
import type { Creature } from "../model/Creature.ts";
import type { World } from "../model/World.ts";
import type { CreatureState } from "./CreatureState.ts";
import { EatingState } from "./EatingState.ts";
import { FleeingState } from "./FleeingState.ts";
import { HungryState } from "./HungryState.ts";
import { LivingState } from "./LivingState.ts";
import { SleepingState } from "./SleepingState.ts";

export class WanderingState extends LivingState {
  public readonly name = "wandering";
  public readonly badge = "";

  protected override nextState(creature: Creature, world: World): CreatureState | null {
    if (this.isThreatened(creature, world)) return new FleeingState();
    if (creature.hunger >= creature.species.hungryAt) return new HungryState();
    if (SimulationConfig.getInstance().getRandom().next() < creature.species.sleepChance) {
      return new SleepingState(20);
    }
    return null;
  }

  protected act(creature: Creature, world: World): void {
    const eaten = this.moveUsing(creature.strategies.wander, creature, world);
    if (eaten !== null && eaten !== "no step") {
      creature.setState(new EatingState(creature.species.eatingTicks, eaten)); // stumbled onto something to eat
    }
  }

  public clone(): WanderingState {
    return new WanderingState(); // no data of its own, so a new one is an exact copy
  }
}
