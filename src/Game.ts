// The CONTROLLER: sets up the world, runs the simulation one tick at a time, and turns key presses into
// changes to it. No DOM in here either - main.ts passes in the name of each key that is pressed.
// It doesn't tell the Display about changes: the World does that itself, by notifying its observers.

import { SimulationConfig } from "./config/SimulationConfig.ts";
import { CreatureFactory } from "./factory/CreatureFactory.ts";
import { Creature } from "./model/Creature.ts";
import { Food } from "./model/Food.ts";
import { World } from "./model/World.ts";
import { PlayerControlledState } from "./state/PlayerControlledState.ts";
import { WanderingState } from "./state/WanderingState.ts";
import { EventLog } from "./view/EventLog.ts";
import { PopulationCounter } from "./view/PopulationCounter.ts";

export const FOOD_IMAGE = "images/sprites/carrot.png";

export class Game {
  public readonly world: World;
  public readonly factory: CreatureFactory;
  public readonly config: SimulationConfig;
  public readonly log: EventLog;
  public readonly population: PopulationCounter;
  public paused = false;
  private tickCount = 0;

  constructor(config: SimulationConfig = SimulationConfig.getInstance()) {
    this.config = config;
    this.world = new World();
    this.factory = new CreatureFactory(config.getRandom());
    // subscribe BEFORE the creatures are added, so they are counted
    this.log = new EventLog(this.world.events);
    this.population = new PopulationCounter(this.world.events);

    const start: [string, number][] = [
      ["ant", config.startAnts],
      ["rabbit", config.startRabbits],
      ["snake", config.startSnakes],
    ];
    for (const [species, count] of start) {
      for (let i = 0; i < count; i++) {
        this.factory.spawn(species, this.world);
      }
    }
    for (let i = 0; i < config.startFood; i++) {
      this.growFood();
    }
  }

  /** How many ticks the simulation has run. */
  public getTickCount(): number {
    return this.tickCount;
  }

  /** Puts a piece of food in a random empty square. Returns where, or null if the grid is full. */
  public growFood(): { row: number; col: number } | null {
    const square = this.world.randomEmptySquare(this.config.getRandom());
    if (square) {
      this.world.addFood(new Food(FOOD_IMAGE), square.row, square.col);
    }
    return square;
  }

  /**
   * One tick of the simulation: every creature acts (its STATE decides how), and now and then food grows
   * back. It is all done in one batch, so the observers are told once, at the end.
   */
  public tick(): void {
    this.tickCount++;
    this.log.setTick(this.tickCount);
    this.world.batch(() => {
      for (const creature of this.world.getCreatures()) {
        if (this.world.contains(creature)) { // it may have been eaten earlier in this tick
          creature.update(this.world);
        }
      }
      const regrow = this.config.foodRegrowEvery;
      if (regrow > 0 && this.tickCount % regrow === 0 && this.world.countFood() < this.config.maxFood) {
        this.growFood();
      }
      this.world.markChanged(); // hunger has changed, even if nothing moved
    });
  }

  /**
   * Gives the player control of a creature (or of none, with null). The creature that was selected before
   * goes back to living on its own.
   */
  public selectCreature(creature: Creature | null): void {
    const previous = this.world.getSelected();
    if (previous && previous.getState() instanceof PlayerControlledState) {
      previous.setState(new WanderingState());
    }
    if (creature) {
      creature.setState(new PlayerControlledState());
    }
    this.world.selectCreature(creature);
  }

  /** Handles one key press, e.g. "1", "2", "ArrowUp". */
  public handleKey(key: string): void {
    const creatures = this.world.getCreatures();
    if (key >= "1" && key <= "9") {
      const creature = creatures[Number(key) - 1];
      if (creature) this.selectCreature(creature);
    } else if (key === "Escape") {
      this.selectCreature(null);
    } else if (key === " ") {
      this.paused = !this.paused;
    } else if (key === "ArrowUp") {
      this.moveSelected(-1, 0);
    } else if (key === "ArrowDown") {
      this.moveSelected(1, 0);
    } else if (key === "ArrowLeft") {
      this.moveSelected(0, -1);
    } else if (key === "ArrowRight") {
      this.moveSelected(0, 1);
    }
  }

  /** Moves the selected creature one step (if one is selected, and under the player's control). */
  private moveSelected(dRow: number, dCol: number): void {
    const selected = this.world.getSelected();
    if (selected && selected.getState() instanceof PlayerControlledState) {
      const result = this.world.moveCreature(selected, dRow, dCol);
      if (result?.eaten) selected.eatMeal();
    }
  }
}
