// COMMANDS (concrete) that control the simulation itself. None of these can be undone - so they have no undo(),
// and CommandHistory doesn't remember them.

import type { SimulationConfig } from "../config/SimulationConfig.ts";
import type { Game } from "../Game.ts";
import type { Command } from "./Command.ts";

/** Pause, or carry on. */
export class TogglePauseCommand implements Command {
  public readonly description = "pause / carry on";
  private readonly game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  public execute(): boolean {
    this.game.paused = !this.game.paused;
    return true;
  }
}

/** Run exactly one tick - handy while paused, to watch what each creature does. */
export class StepCommand implements Command {
  public readonly description = "one tick";
  private readonly game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  public execute(): boolean {
    this.game.tick();
    return true;
  }
}

/** Run faster or slower - this changes the shared SimulationConfig (the Singleton). */
export class ChangeSpeedCommand implements Command {
  public readonly description: string;
  private readonly config: SimulationConfig;
  private readonly faster: boolean;

  constructor(config: SimulationConfig, faster: boolean) {
    this.config = config;
    this.faster = faster;
    this.description = faster ? "faster" : "slower";
  }

  public execute(): boolean {
    if (this.faster) this.config.speedUp();
    else this.config.slowDown();
    return true;
  }
}

/** Any command that just flips a setting on and off - doing it again undoes it. */
export class ToggleCommand implements Command {
  public readonly description: string;
  private readonly toggle: () => void;

  constructor(description: string, toggle: () => void) {
    this.description = description;
    this.toggle = toggle;
  }

  public execute(): boolean {
    this.toggle();
    return true;
  }

  public undo(): boolean {
    this.toggle();
    return true;
  }
}
