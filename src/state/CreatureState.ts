// STATE: what a creature does on each tick depends on the state it is in. Creature (the "Context") holds its
// current state and passes each tick to it - creature.update() just calls state.update(). Each state is a
// class of its own that does only its own behaviour, and decides for itself when to switch to another state
// (by calling creature.setState(...)). A new state is a new class: the existing ones don't change, apart
// from the ones that switch to it.
//
//   Wandering --hungry--> Hungry --reaches food--> Eating --finished--> Wandering
//   Wandering --tired--> Sleeping --rested--> Wandering
//   any living state --predator close--> Fleeing --safe--> Wandering / Hungry
//   any living state --starved--> Dead --> removed from the world
//   (selected by the player) PlayerControlled --released--> Wandering

import type { Creature } from "../model/Creature.ts";
import type { World } from "../model/World.ts";

export interface CreatureState {
  /** The state's name, shown on the page, e.g. "hungry". */
  readonly name: string;
  /** A one-character badge for the grid, e.g. "?" for hungry. */
  readonly badge: string;
  /** One tick of the simulation, for a creature in this state. */
  update(creature: Creature, world: World): void;
  /**
   * A copy of this state, with its own data (e.g. how long is left to sleep). Used by the Memento: a saved
   * snapshot must not share a state object with a live creature, or the snapshot would change as it runs.
   */
  clone(): CreatureState;
}
