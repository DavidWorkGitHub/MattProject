// The CONTROLLER: sets up the world, and turns key presses into changes to it.
// No DOM in here either - main.ts passes in the name of each key that is pressed.
// It doesn't tell the Display about changes: the World does that itself, by notifying its observers.

import { SimulationConfig } from "./config/SimulationConfig.ts";
import { CreatureFactory } from "./factory/CreatureFactory.ts";
import { Food } from "./model/Food.ts";
import { World } from "./model/World.ts";

export const FOOD_IMAGE = "images/sprites/carrot.png";

export class Game {
  public readonly world: World;
  public readonly factory: CreatureFactory;
  private readonly config: SimulationConfig;

  constructor(config: SimulationConfig = SimulationConfig.getInstance()) {
    this.config = config;
    this.world = new World();
    this.factory = new CreatureFactory(config.getRandom());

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

    const creatures = this.world.getCreatures();
    if (creatures.length > 0) {
      this.world.selectCreature(creatures[0]);
    }
  }

  /** Puts a piece of food in a random empty square. */
  public growFood(): void {
    const square = this.world.randomEmptySquare(this.config.getRandom());
    if (square) {
      this.world.addFood(new Food(FOOD_IMAGE), square.row, square.col);
    }
  }

  /** Handles one key press, e.g. "1", "2", "ArrowUp". */
  public handleKey(key: string): void {
    const creatures = this.world.getCreatures();
    if (key >= "1" && key <= "9") {
      const creature = creatures[Number(key) - 1];
      if (creature) this.world.selectCreature(creature);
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

  /** One "tick" of the simulation - nothing moves on its own yet. */
  public update(): void {
  }

  /** Moves the selected creature one step (if one is selected). */
  private moveSelected(dRow: number, dCol: number): void {
    const selected = this.world.getSelected();
    if (selected) {
      this.world.moveCreature(selected, dRow, dCol);
    }
  }
}
