// COMMAND (concrete): give the player control of a creature - or of none (null), which lets the selected
// creature go back to living on its own. Undo gives control back to whoever had it before.

import type { Game } from "../Game.ts";
import type { Creature } from "../model/Creature.ts";
import type { Command } from "./Command.ts";

export class SelectCreatureCommand implements Command {
  public readonly description: string;
  private readonly game: Game;
  private readonly creature: Creature | null;
  private previous: Creature | null = null;

  constructor(game: Game, creature: Creature | null) {
    this.game = game;
    this.creature = creature;
    this.description = creature ? `take control of ${creature.name}` : "let go of the creature";
  }

  public execute(): boolean {
    this.previous = this.game.world.getSelected();
    if (this.creature === this.previous) return false;
    if (this.creature && this.creature.getState().name.startsWith("dead")) return false;
    this.game.selectCreature(this.creature);
    return true;
  }

  public undo(): boolean {
    if (this.previous && !this.game.world.contains(this.previous)) return false;
    // a creature that died after the selection is still on the grid for a few ticks: don't bring it back to life
    if (this.previous && this.previous.getState().name.startsWith("dead")) return false;
    this.game.selectCreature(this.previous);
    return true;
  }
}
