// The topics the World publishes on its event bus, and what each one carries.

import type { CreatureState } from "../state/CreatureState.ts";
import type { Creature } from "./Creature.ts";
import type { Food } from "./Food.ts";

export type WorldEvents = {
  /** A creature was put on the grid. */
  creatureAdded: { creature: Creature };
  /** A creature was taken off the grid (it died, was eaten, or a command removed it). */
  creatureRemoved: { creature: Creature };
  /** A creature ate some food, or another creature. */
  creatureAte: { creature: Creature; meal: Creature | Food };
  /** A creature changed state. */
  stateChanged: { creature: Creature; from: CreatureState; to: CreatureState };
  /** Something worth showing in the log that isn't one of the above (e.g. a command the player ran). */
  message: { text: string };
};
