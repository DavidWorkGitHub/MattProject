// COMMAND (concrete): move the player's creature one step. It remembers what the move did (where it came from,
// what it ate, how hungry it was), so it can be undone.

import type { Game } from "../Game.ts";
import type { Creature } from "../model/Creature.ts";
import type { MoveResult } from "../model/World.ts";
import { PlayerControlledState } from "../state/PlayerControlledState.ts";
import type { Step } from "../strategy/MovementStrategy.ts";
import type { Command } from "./Command.ts";

export class MoveCommand implements Command {
  public readonly description: string;
  private readonly game: Game;
  private readonly step: Step;
  private creature: Creature | null = null;
  private result: MoveResult | null = null;
  private hungerBefore = 0;

  constructor(game: Game, step: Step, directionName: string) {
    this.game = game;
    this.step = step;
    this.description = `move ${directionName}`;
  }

  public execute(): boolean {
    const creature = this.game.world.getSelected();
    if (!creature || !(creature.getState() instanceof PlayerControlledState)) return false;

    this.hungerBefore = creature.hunger;
    const result = this.game.world.moveCreature(creature, this.step.dRow, this.step.dCol);
    if (!result) return false;
    if (result.eaten) {
      creature.eatMeal();
      this.game.world.events.publish("message", { text: `${creature.name} (you) ate something` });
    }
    this.creature = creature;
    this.result = result;
    return true;
  }

  public undo(): boolean {
    if (!this.creature || !this.result) return false;
    if (!this.game.world.undoMove(this.creature, this.result)) return false;
    this.creature.hunger = this.hungerBefore;
    return true;
  }
}
