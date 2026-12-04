// COMMAND (concrete): add a new creature of a species, in a random empty square (made by the CreatureFactory).
// Undo takes it away again.

import type { Game } from "../Game.ts";
import type { Creature } from "../model/Creature.ts";
import type { Command } from "./Command.ts";

export class SpawnCreatureCommand implements Command {
  public readonly description: string;
  private readonly game: Game;
  private readonly species: string;
  private creature: Creature | null = null;

  constructor(game: Game, species: string) {
    this.game = game;
    this.species = species;
    this.description = `add a ${species}`;
  }

  public execute(): boolean {
    this.creature = this.game.factory.spawn(this.species, this.game.world);
    return this.creature !== null;
  }

  public undo(): boolean {
    if (!this.creature || !this.game.world.contains(this.creature)) return false;
    this.game.world.removeCreature(this.creature);
    return true;
  }
}
