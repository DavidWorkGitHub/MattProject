// STRATEGY (concrete): run away - take the step that ends up furthest from the nearest predator. Steps the
// same number of moves away are split by the straight-line distance, so it runs directly away when it can.

import type { Creature } from "../model/Creature.ts";
import { World } from "../model/World.ts";
import { MovementStrategy, possibleSteps, Step } from "./MovementStrategy.ts";

export class FleeStrategy implements MovementStrategy {
  public readonly name = "flee";

  public nextStep(creature: Creature, world: World): Step | null {
    const threat = FleeStrategy.nearestThreat(creature, world, Infinity);
    if (!threat) return null;

    const score = (row: number, col: number): number =>
      World.distance(row, col, threat.row, threat.col) * 1000 + (row - threat.row) ** 2 + (col - threat.col) ** 2;

    let best: Step | null = null;
    let bestScore = score(creature.row, creature.col);
    for (const step of possibleSteps(creature, world)) {
      const row = creature.row + step.dRow;
      const col = creature.col + step.dCol;
      if (world.getSquare(row, col) !== null) continue; // a runaway doesn't stop to eat
      if (score(row, col) > bestScore) {
        best = step;
        bestScore = score(row, col);
      }
    }
    return best;
  }

  /** The nearest creature that hunts this one, within maxDistance steps - or null. */
  public static nearestThreat(
    creature: Creature,
    world: World,
    maxDistance: number,
  ): { row: number; col: number; distance: number } | null {
    return world.findNearest(
      creature,
      (square) => square !== null && "species" in square && creature.isThreatenedBy(square),
      maxDistance,
    );
  }
}
