// STRATEGY (concrete): head for the nearest square that passes a test - food for a plant eater, prey for a
// meat eater. Each step goes along the direction with the bigger gap first, and the other one if that is
// blocked.

import type { Creature } from "../model/Creature.ts";
import type { Square, World } from "../model/World.ts";
import { MovementStrategy, Step } from "./MovementStrategy.ts";

export class SeekStrategy implements MovementStrategy {
  public readonly name: string;
  private readonly isTarget: (creature: Creature, square: Square) => boolean;

  constructor(name: string, isTarget: (creature: Creature, square: Square) => boolean) {
    this.name = name;
    this.isTarget = isTarget;
  }

  /** Seeks whatever the creature eats. */
  public static food(): SeekStrategy {
    return new SeekStrategy("seek food", (creature, square) => creature.canEat(square));
  }

  public nextStep(creature: Creature, world: World): Step | null {
    const target = world.findNearest(creature, (square) => this.isTarget(creature, square));
    if (!target) return null;

    const dRow = Math.sign(target.row - creature.row);
    const dCol = Math.sign(target.col - creature.col);
    const rowFirst = Math.abs(target.row - creature.row) >= Math.abs(target.col - creature.col);
    const candidates: Step[] = rowFirst
      ? [{ dRow, dCol: 0 }, { dRow: 0, dCol }]
      : [{ dRow: 0, dCol }, { dRow, dCol: 0 }];

    for (const step of candidates) {
      if ((step.dRow !== 0 || step.dCol !== 0) && world.canMoveTo(creature, creature.row + step.dRow, creature.col + step.dCol)) {
        return step;
      }
    }
    return null;
  }
}
