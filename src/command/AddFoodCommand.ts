// COMMAND (concrete): grow a carrot in a random empty square. Undo takes it away again (if it hasn't been eaten).

import type { Game } from "../Game.ts";
import { Food } from "../model/Food.ts";
import type { Command } from "./Command.ts";

export class AddFoodCommand implements Command {
  public readonly description = "add a carrot";
  private readonly game: Game;
  private square: { row: number; col: number } | null = null;

  constructor(game: Game) {
    this.game = game;
  }

  public execute(): boolean {
    this.square = this.game.growFood();
    return this.square !== null;
  }

  public undo(): boolean {
    if (!this.square || !(this.game.world.getSquare(this.square.row, this.square.col) instanceof Food)) return false;
    this.game.world.removeFood(this.square.row, this.square.col);
    return true;
  }
}
