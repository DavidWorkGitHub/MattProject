// The common base of every state a living creature can be in - and an example of the TEMPLATE METHOD
// pattern: update() is the "template", the fixed outline of a tick that every living state follows:
//
//   1. get hungrier          - hungerPerTick() is a hook: a sleeping creature overrides it to get hungry slower
//   2. starve?               - the same for every state, so it is written once, here
//   3. switch state?         - nextState() is a hook: each state says when it changes, and to what
//   4. do this state's thing - act() is abstract: every state must say what it does
//
// The subclasses fill in the steps; they never change the order.

import type { Creature } from "../model/Creature.ts";
import type { Food } from "../model/Food.ts";
import type { World } from "../model/World.ts";
import { FleeStrategy } from "../strategy/FleeStrategy.ts";
import type { MovementStrategy } from "../strategy/MovementStrategy.ts";
import type { CreatureState } from "./CreatureState.ts";
import { DeadState } from "./DeadState.ts";

// LivingState must not import any of its own subclasses (or EatingState, which imports one): the states
// import each other in a circle, and a subclass can only be defined ("extends LivingState") once this file
// has finished loading.

export abstract class LivingState implements CreatureState {
  public abstract readonly name: string;
  public abstract readonly badge: string;

  /** The template method: the outline of one tick, the same for every living state. */
  public update(creature: Creature, world: World): void {
    creature.hunger += this.hungerPerTick(creature);
    if (creature.hunger >= creature.species.starveAt) {
      creature.setState(new DeadState("starved"));
      return;
    }
    const next = this.nextState(creature, world);
    if (next !== null) {
      creature.setState(next);
      return;
    }
    this.act(creature, world);
  }

  /** Every state can make a copy of itself (see CreatureState.clone()). */
  public abstract clone(): CreatureState;

  /** Hook: how much hungrier the creature gets this tick. */
  protected hungerPerTick(creature: Creature): number {
    return creature.species.hungerPerTick;
  }

  /** Hook: the state to switch to now, or null to stay in this one. */
  protected nextState(_creature: Creature, _world: World): CreatureState | null {
    return null;
  }

  /** What a creature in this state does on a tick (when it isn't switching state). */
  protected abstract act(creature: Creature, world: World): void;

  /** True if a predator is within the creature's fear distance. */
  protected isThreatened(creature: Creature, world: World, distance = creature.species.fearDistance): boolean {
    return distance > 0 && FleeStrategy.nearestThreat(creature, world, distance) !== null;
  }

  /**
   * Takes one step chosen by the strategy - if it is the creature's turn to move. Returns what it ate (or
   * null), or "no step" if the strategy had nowhere to go.
   */
  protected moveUsing(strategy: MovementStrategy, creature: Creature, world: World): Creature | Food | null | "no step" {
    if (!creature.isReadyToMove()) return null;
    const step = strategy.nextStep(creature, world);
    if (step === null) return "no step";
    return world.moveCreature(creature, step.dRow, step.dCol)?.eaten ?? null;
  }
}
