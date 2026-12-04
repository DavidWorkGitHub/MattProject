// COMMAND (the invoker): turns a key press into a Command, and runs it through the CommandHistory. The table
// of key bindings is data, so the page's list of controls is made from it - it can never be out of date - and
// a new control is one new line in the table.

import type { Game } from "../Game.ts";
import { Creature } from "../model/Creature.ts";
import { DOWN, LEFT, RIGHT, UP } from "../strategy/MovementStrategy.ts";
import { AddFoodCommand } from "./AddFoodCommand.ts";
import type { Command } from "./Command.ts";
import { CommandHistory } from "./CommandHistory.ts";
import { MoveCommand } from "./MoveCommand.ts";
import { SelectCreatureCommand } from "./SelectCreatureCommand.ts";
import { ChangeSpeedCommand, StepCommand, TogglePauseCommand } from "./SimulationCommands.ts";
import { SnapshotHistory } from "../memento/SnapshotHistory.ts";
import { RestoreSnapshotCommand, SaveSnapshotCommand } from "./SnapshotCommands.ts";
import { SpawnCreatureCommand } from "./SpawnCreatureCommand.ts";

export interface KeyBinding {
  /** The keys, as KeyboardEvent.key names them (e.g. "ArrowUp", "a", " "). */
  readonly keys: readonly string[];
  /** What the keys do, for the list of controls. */
  readonly label: string;
  /** Makes the command for a key press - or null when there is nothing to do. */
  readonly command: (key: string) => Command | null;
}

export class InputHandler {
  public readonly history: CommandHistory;
  public readonly snapshots = new SnapshotHistory();
  private readonly game: Game;
  private readonly bindings: KeyBinding[] = [];

  constructor(game: Game) {
    this.game = game;
    this.history = new CommandHistory((text) => game.world.events.publish("message", { text }));

    const creatureAt = (index: number) => game.world.getCreatures()[index] ?? null;
    const nextCreature = () => {
      const creatures = game.world.getCreatures().filter((c) => !c.getState().name.startsWith("dead"));
      if (creatures.length === 0) return null;
      const selected = game.world.getSelected();
      return creatures[(selected ? creatures.indexOf(selected) + 1 : 0) % creatures.length];
    };
    const select = (creature: Creature | null) =>
      creature ? new SelectCreatureCommand(game, creature) : null;

    this.bind(["1", "2", "3", "4", "5", "6", "7", "8", "9"], "take control of creature 1 - 9", (key) =>
      select(creatureAt(Number(key) - 1)));
    this.bind(["Tab"], "take control of the next creature", () => select(nextCreature()));
    this.bind(["Escape"], "let go of the creature (it lives on its own again)", () =>
      new SelectCreatureCommand(game, null));
    this.bind(["ArrowUp"], "move up", () => new MoveCommand(game, UP, "up"));
    this.bind(["ArrowDown"], "move down", () => new MoveCommand(game, DOWN, "down"));
    this.bind(["ArrowLeft"], "move left", () => new MoveCommand(game, LEFT, "left"));
    this.bind(["ArrowRight"], "move right", () => new MoveCommand(game, RIGHT, "right"));
    this.bind(["a"], "add an ant", () => new SpawnCreatureCommand(game, "ant"));
    this.bind(["r"], "add a rabbit", () => new SpawnCreatureCommand(game, "rabbit"));
    this.bind(["l"], "add a lizard", () => new SpawnCreatureCommand(game, "lizard"));
    this.bind(["s"], "add a snake", () => new SpawnCreatureCommand(game, "snake"));
    this.bind(["f"], "add a carrot", () => new AddFoodCommand(game));
    this.bind([" "], "pause / carry on", () => new TogglePauseCommand(game));
    this.bind(["n"], "one tick (while paused)", () => new StepCommand(game));
    this.bind(["k"], "save a snapshot of everything (Memento)", () => new SaveSnapshotCommand(game, this.snapshots));
    this.bind(["o"], "go back to the last snapshot (U undoes this)", () =>
      new RestoreSnapshotCommand(game, this.snapshots));
    this.bind(["+", "="], "faster", () => new ChangeSpeedCommand(game.config, true));
    this.bind(["-"], "slower", () => new ChangeSpeedCommand(game.config, false));
  }

  /** Adds a key binding (later bindings for the same key win). */
  public bind(keys: readonly string[], label: string, command: (key: string) => Command | null): void {
    this.bindings.push({ keys, label, command });
  }

  /** Every binding, plus undo - for the list of controls on the page. */
  public describe(): { keys: readonly string[]; label: string }[] {
    return [...this.bindings, { keys: ["u"], label: "undo the last move / add / selection" }];
  }

  /**
   * Handles a click on a square: clicking a creature takes control of it (the same SelectCreatureCommand as
   * the number keys, so it can be undone). Returns true if it did something.
   */
  public handleClick(row: number, col: number): boolean {
    if (!this.game.world.isInside(row, col)) return false;
    const square = this.game.world.getSquare(row, col);
    if (!(square instanceof Creature)) return false;
    const command = new SelectCreatureCommand(this.game, square);
    const did = this.history.run(command);
    if (did) this.game.world.events.publish("message", { text: command.description });
    return did;
  }

  /** Handles one key press. Returns true if the key is one it knows. */
  public handleKey(key: string): boolean {
    const name = key.length === 1 ? key.toLowerCase() : key;
    if (name === "u") {
      this.history.undo();
      return true;
    }
    const binding = [...this.bindings].reverse().find((b) => b.keys.includes(name));
    if (!binding) return false;
    const command = binding.command(name);
    if (command) {
      const did = this.history.run(command);
      if (did && command.undo && !(command instanceof MoveCommand)) {
        this.game.world.events.publish("message", { text: command.description });
      }
    }
    return true;
  }
}
