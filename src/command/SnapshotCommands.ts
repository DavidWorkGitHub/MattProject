// COMMANDS (concrete) for the MEMENTO pattern: save a snapshot of the simulation, and go back to the latest
// one. Going back can itself be undone - the command takes a memento of "just before" first, and undo()
// restores that. Two patterns working together: Command for undo, Memento for what to undo to.

import type { Game } from "../Game.ts";
import type { GameMemento } from "../memento/GameMemento.ts";
import type { SnapshotHistory } from "../memento/SnapshotHistory.ts";
import type { Command } from "./Command.ts";

/** Saves a snapshot of the whole simulation. */
export class SaveSnapshotCommand implements Command {
  public readonly description = "save a snapshot";
  private readonly game: Game;
  private readonly snapshots: SnapshotHistory;

  constructor(game: Game, snapshots: SnapshotHistory) {
    this.game = game;
    this.snapshots = snapshots;
  }

  public execute(): boolean {
    const memento = this.game.createMemento();
    this.snapshots.save(memento);
    this.game.world.events.publish("message", { text: `saved snapshot (${memento.description})` });
    return true;
  }
}

/** Goes back to the latest snapshot. Undo puts the simulation back as it was just before. */
export class RestoreSnapshotCommand implements Command {
  public readonly description = "go back to the snapshot";
  private readonly game: Game;
  private readonly snapshots: SnapshotHistory;
  private before: GameMemento | null = null;

  constructor(game: Game, snapshots: SnapshotHistory) {
    this.game = game;
    this.snapshots = snapshots;
  }

  public execute(): boolean {
    const memento = this.snapshots.latest();
    if (!memento) {
      this.game.world.events.publish("message", { text: "no snapshot saved yet - press K to save one" });
      return false;
    }
    this.before = this.game.createMemento();
    this.game.restore(memento);
    this.game.world.events.publish("message", { text: `back to snapshot (${memento.description})` });
    return true;
  }

  public undo(): boolean {
    if (!this.before) return false;
    this.game.restore(this.before);
    return true;
  }
}
