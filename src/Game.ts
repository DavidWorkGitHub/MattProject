// The CONTROLLER: sets up the world, and runs the simulation one tick at a time. Key presses are turned into
// COMMANDS by the InputHandler (see command/). No DOM in here either.
// It doesn't tell the Display about changes: the World does that itself, by notifying its observers.

import { SimulationConfig } from "./config/SimulationConfig.ts";
import { CreatureFactory } from "./factory/CreatureFactory.ts";
import { Creature } from "./model/Creature.ts";
import { Food } from "./model/Food.ts";
import { World } from "./model/World.ts";
import { PlayerControlledState } from "./state/PlayerControlledState.ts";
import { WanderingState } from "./state/WanderingState.ts";
import { CreatureRecord, GameMemento } from "./memento/GameMemento.ts";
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
      ["lizard", config.startLizards],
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
   * MEMENTO (the Originator makes one): a snapshot of everything needed to come back to this moment. States
   * are cloned, so the snapshot shares nothing with the live creatures.
   */
  public createMemento(): GameMemento {
    const selected = this.world.getSelected();
    const creatures: CreatureRecord[] = this.world.getCreatures().map((c) => ({
      name: c.name,
      species: c.species.name,
      row: c.row,
      col: c.col,
      hunger: c.hunger,
      state: c.getState().clone(),
      selected: c === selected,
    }));
    const food: { row: number; col: number }[] = [];
    this.world.grid.forEach((squares, row) =>
      squares.forEach((square, col) => {
        if (square instanceof Food) food.push({ row, col });
      })
    );
    return new GameMemento(this.tickCount, creatures, food, this.factory.getCounts());
  }

  /**
   * MEMENTO (the Originator goes back to one): empties the world and rebuilds it exactly as the snapshot
   * says - in one batch, so the Display redraws once. The memento itself is not changed, so it can be
   * restored again later.
   */
  public restore(memento: GameMemento): void {
    this.world.batch(() => {
      this.world.clear();
      for (const { row, col } of memento.food) {
        this.world.addFood(new Food(FOOD_IMAGE), row, col);
      }
      for (const record of memento.creatures) {
        const creature = this.factory.rebuild(
          record.name, record.species, record.row, record.col, record.hunger, record.state.clone(),
        );
        this.world.addCreature(creature);
        if (record.selected) this.world.selectCreature(creature);
      }
    });
    this.factory.setCounts(memento.factoryCounts);
    this.tickCount = memento.tick;
    this.log.setTick(this.tickCount);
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
}
