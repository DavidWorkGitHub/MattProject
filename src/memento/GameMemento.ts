// MEMENTO: a snapshot of the whole simulation at one moment - every creature (name, species, place, hunger,
// state), every carrot, who the player controls, and the tick. The Game (the "Originator") makes one with
// createMemento() and can go back to it with restore(). Nobody else looks inside: the SnapshotHistory (the
// "Caretaker") only keeps mementos and hands them back, through the small public face of `description`.
//
// A memento is never changed after it is made (everything is readonly), and it shares no objects with the
// live simulation: creatures are stored as plain records, and each state is a clone - so the simulation can
// keep running without changing the snapshot.

import type { CreatureState } from "../state/CreatureState.ts";

/** One creature, as saved in a memento. */
export interface CreatureRecord {
  readonly name: string;
  readonly species: string;
  readonly row: number;
  readonly col: number;
  readonly hunger: number;
  readonly state: CreatureState;
  readonly selected: boolean;
}

export class GameMemento {
  public readonly tick: number;
  public readonly creatures: readonly CreatureRecord[];
  public readonly food: readonly { readonly row: number; readonly col: number }[];
  public readonly factoryCounts: ReadonlyMap<string, number>;

  constructor(
    tick: number,
    creatures: readonly CreatureRecord[],
    food: readonly { row: number; col: number }[],
    factoryCounts: ReadonlyMap<string, number>,
  ) {
    this.tick = tick;
    this.creatures = creatures;
    this.food = food;
    this.factoryCounts = factoryCounts;
  }

  /** e.g. "tick 120: 7 creatures, 9 carrots" - all the Caretaker needs to know. */
  public get description(): string {
    return `tick ${this.tick}: ${this.creatures.length} creatures, ${this.food.length} carrots`;
  }
}
