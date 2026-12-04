// STATE (concrete): player controlled - the selected creature does nothing on its own; it only moves when the
// player presses an arrow key. It still gets hungry (at half the speed), and can still starve.

import type { Creature } from "../model/Creature.ts";
import { LivingState } from "./LivingState.ts";

export class PlayerControlledState extends LivingState {
  public readonly name = "player controlled";
  public readonly badge = "P";

  protected override hungerPerTick(creature: Creature): number {
    return creature.species.hungerPerTick / 2;
  }

  protected act(): void {
    // nothing: the player moves it
  }

  public clone(): PlayerControlledState {
    return new PlayerControlledState(); // no data of its own, so a new one is an exact copy
  }
}
