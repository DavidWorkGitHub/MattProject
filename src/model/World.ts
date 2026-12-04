// The MODEL: a grid of squares. Each square is empty (null), or has a creature or some food in it.
// No DOM in here - so it can be tested with Deno, away from the browser.
// It is also the SUBJECT in the Observer pattern: every change to it notifies its observers (e.g. the Display).
// And it PUBLISHES what happened (a creature ate, changed state, ...) on its event bus, `events`, for anyone
// who subscribes (e.g. the EventLog and the PopulationCounter).

import { Creature } from "./Creature.ts";
import { Food } from "./Food.ts";
import { randomItem, RandomSource } from "./Random.ts";
import { EventBus } from "../observer/EventBus.ts";
import { Subject } from "../observer/Subject.ts";
import type { WorldEvents } from "./WorldEvents.ts";

export const WIDTH = 20;
export const HEIGHT = 12;

export type Square = Creature | Food | null;

/** What happened in a move: where the creature came from, and what it ate (if anything). */
export interface MoveResult {
  readonly fromRow: number;
  readonly fromCol: number;
  readonly eaten: Creature | Food | null;
}

export class World extends Subject {
  public readonly grid: Square[][];
  public readonly events = new EventBus<WorldEvents>();
  private readonly creatures: Creature[] = []; // every creature on the grid, in the order they were added
  private selected: Creature | null = null; // the creature the player controls - null if none
  private batchDepth = 0; // > 0 while inside batch(): changes are counted, not notified
  private changedInBatch = false;

  constructor() {
    super();
    this.grid = [];
    for (let row = 0; row < HEIGHT; row++) {
      const squares: Square[] = [];
      for (let col = 0; col < WIDTH; col++) {
        squares.push(null);
      }
      this.grid.push(squares);
    }
  }

  /**
   * Runs `work`, notifying the observers just ONCE at the end (if anything changed) instead of after every
   * single change. A tick moves every creature: without this, the Display would redraw once per creature.
   */
  public batch(work: () => void): void {
    this.batchDepth++;
    try {
      work();
    } finally {
      this.batchDepth--;
    }
    if (this.batchDepth === 0 && this.changedInBatch) {
      this.changedInBatch = false;
      super.notify();
    }
  }

  /** Tells the observers something changed that the world can't see by itself (e.g. a creature got hungrier). */
  public markChanged(): void {
    this.notify();
  }

  /** Notifies the observers now - or, inside batch(), once the batch has finished. */
  protected override notify(): void {
    if (this.batchDepth > 0) {
      this.changedInBatch = true;
    } else {
      super.notify();
    }
  }

  /** True if the creature is (still) in the world. */
  public contains(creature: Creature): boolean {
    return this.creatures.includes(creature);
  }

  /** Returns what is in a square (null if it is empty). */
  public getSquare(row: number, col: number): Square {
    return this.grid[row][col];
  }

  /** True if (row, col) is on the grid. */
  public isInside(row: number, col: number): boolean {
    return row >= 0 && row < HEIGHT && col >= 0 && col < WIDTH;
  }

  /** True if (row, col) is on the grid and has nothing in it. */
  public isEmpty(row: number, col: number): boolean {
    return this.isInside(row, col) && this.grid[row][col] === null;
  }

  /** Every creature on the grid (a copy, so changing the list doesn't change the world). */
  public getCreatures(): Creature[] {
    return [...this.creatures];
  }

  /** How many pieces of food are on the grid. */
  public countFood(): number {
    let count = 0;
    for (const row of this.grid) {
      for (const square of row) {
        if (square instanceof Food) count++;
      }
    }
    return count;
  }

  /** Returns the selected creature (null if none is selected). */
  public getSelected(): Creature | null {
    return this.selected;
  }

  /** Selects a creature - the one the player controls - or nothing (null). */
  public selectCreature(creature: Creature | null): void {
    this.selected = creature;
    this.notify();
  }

  /** Puts a creature on the grid, at its own row and col. */
  public addCreature(creature: Creature): void {
    this.grid[creature.row][creature.col] = creature;
    this.creatures.push(creature);
    creature.onStateChange((c, from, to) => {
      this.events.publish("stateChanged", { creature: c, from, to });
      this.notify();
    });
    this.events.publish("creatureAdded", { creature });
    this.notify();
  }

  /** Takes a creature off the grid (if it is still on it). */
  public removeCreature(creature: Creature): void {
    const index = this.creatures.indexOf(creature);
    if (index === -1) return;
    this.creatures.splice(index, 1);
    if (this.grid[creature.row][creature.col] === creature) {
      this.grid[creature.row][creature.col] = null;
    }
    if (this.selected === creature) {
      this.selected = null;
    }
    creature.onStateChange(null);
    this.events.publish("creatureRemoved", { creature });
    this.notify();
  }

  /** Takes every creature and every piece of food off the grid. */
  public clear(): void {
    this.batch(() => {
      for (const creature of [...this.creatures]) {
        this.removeCreature(creature);
      }
      for (let row = 0; row < HEIGHT; row++) {
        for (let col = 0; col < WIDTH; col++) {
          this.grid[row][col] = null;
        }
      }
      this.selected = null;
      this.notify();
    });
  }

  /** Puts some food in a square. */
  public addFood(food: Food, row: number, col: number): void {
    this.grid[row][col] = food;
    this.notify();
  }

  /** Takes the food out of a square (if there is food there). */
  public removeFood(row: number, col: number): void {
    if (this.grid[row][col] instanceof Food) {
      this.grid[row][col] = null;
      this.notify();
    }
  }

  /** A random empty square, or null if the grid is full. */
  public randomEmptySquare(random: RandomSource): { row: number; col: number } | null {
    const empty: { row: number; col: number }[] = [];
    for (let row = 0; row < HEIGHT; row++) {
      for (let col = 0; col < WIDTH; col++) {
        if (this.grid[row][col] === null) empty.push({ row, col });
      }
    }
    return empty.length > 0 ? randomItem(random, empty) : null;
  }

  /** How many steps apart two squares are, moving only up, down, left and right. */
  public static distance(rowA: number, colA: number, rowB: number, colB: number): number {
    return Math.abs(rowA - rowB) + Math.abs(colA - colB);
  }

  /**
   * The nearest square (to `from`) whose contents pass the test, as { row, col, distance } - or null if
   * there is none within `maxDistance` steps.
   */
  public findNearest(
    from: Creature,
    test: (square: Square) => boolean,
    maxDistance = Infinity,
  ): { row: number; col: number; distance: number } | null {
    let best: { row: number; col: number; distance: number } | null = null;
    for (let row = 0; row < HEIGHT; row++) {
      for (let col = 0; col < WIDTH; col++) {
        const square = this.grid[row][col];
        if (square === from || !test(square)) continue;
        const distance = World.distance(from.row, from.col, row, col);
        if (distance <= maxDistance && (best === null || distance < best.distance)) {
          best = { row, col, distance };
        }
      }
    }
    return best;
  }

  /** True if the creature could step to (row, col): on the grid, and empty or holding something it eats. */
  public canMoveTo(creature: Creature, row: number, col: number): boolean {
    if (!this.isInside(row, col)) return false;
    const square = this.grid[row][col];
    return square === null || creature.canEat(square);
  }

  /**
   * Undoes a move made by moveCreature(): puts the creature back where it came from, and whatever it ate
   * back where it was. Returns false (and changes nothing) if that is no longer possible - the creature has
   * gone, or something else has moved into the square it came from.
   */
  public undoMove(creature: Creature, result: MoveResult): boolean {
    if (!this.contains(creature) || !this.isEmpty(result.fromRow, result.fromCol)) return false;
    this.batch(() => {
      const row = creature.row;
      const col = creature.col;
      this.grid[row][col] = null;
      creature.row = result.fromRow;
      creature.col = result.fromCol;
      this.grid[result.fromRow][result.fromCol] = creature;
      if (result.eaten instanceof Creature) {
        this.addCreature(result.eaten); // its row and col never changed
      } else if (result.eaten instanceof Food) {
        this.addFood(result.eaten, row, col);
      }
      this.notify();
    });
    return true;
  }

  /**
   * Moves a creature one step (dRow, dCol). It stays where it is - and null is returned - if that would take
   * it off the grid, or into a creature it doesn't eat. If there is food (or prey) there, it eats it: the
   * eaten thing is taken off the grid, and returned in the result.
   */
  public moveCreature(creature: Creature, dRow: number, dCol: number): MoveResult | null {
    const newRow = creature.row + dRow;
    const newCol = creature.col + dCol;
    if (!this.canMoveTo(creature, newRow, newCol)) {
      return null; // nothing changed, so nobody is notified
    }

    const eaten = this.grid[newRow][newCol];
    if (eaten instanceof Creature) {
      this.creatures.splice(this.creatures.indexOf(eaten), 1);
      if (this.selected === eaten) this.selected = null;
      eaten.onStateChange(null);
    }

    const result: MoveResult = { fromRow: creature.row, fromCol: creature.col, eaten };
    this.grid[creature.row][creature.col] = null;
    creature.row = newRow;
    creature.col = newCol;
    this.grid[newRow][newCol] = creature;
    if (eaten) {
      this.events.publish("creatureAte", { creature, meal: eaten });
      if (eaten instanceof Creature) this.events.publish("creatureRemoved", { creature: eaten });
    }
    this.notify();
    return result;
  }
}
