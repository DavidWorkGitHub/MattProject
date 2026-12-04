// STRATEGY: a way of choosing the next step. Each strategy is a small class with one method, nextStep(); a
// creature (or its state) holds one and asks it where to go, without knowing how it decides. Strategies can
// be swapped at any time - a rabbit's state swaps "wander" for "seek food" when it gets hungry, and
// "run away" when a snake comes near - and a new way of moving is a new class, not another "if".

import type { Creature } from "../model/Creature.ts";
import type { World } from "../model/World.ts";

/** One step on the grid: dRow and dCol are each -1, 0 or 1 (and only one of them is not 0). */
export interface Step {
  readonly dRow: number;
  readonly dCol: number;
}

export const UP: Step = { dRow: -1, dCol: 0 };
export const DOWN: Step = { dRow: 1, dCol: 0 };
export const LEFT: Step = { dRow: 0, dCol: -1 };
export const RIGHT: Step = { dRow: 0, dCol: 1 };
export const ALL_STEPS: readonly Step[] = [UP, DOWN, LEFT, RIGHT];

export interface MovementStrategy {
  /** A short description, shown on the page, e.g. "random walk". */
  readonly name: string;
  /** The step to take next, or null to stay put. */
  nextStep(creature: Creature, world: World): Step | null;
}

/** The steps the creature could take right now (on the grid, and not into something it can't eat). */
export function possibleSteps(creature: Creature, world: World): Step[] {
  return ALL_STEPS.filter((step) => world.canMoveTo(creature, creature.row + step.dRow, creature.col + step.dCol));
}
