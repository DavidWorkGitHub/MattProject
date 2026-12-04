// MEMENTO (the Caretaker): keeps the saved snapshots, newest last, and hands back the newest when asked. It
// never looks inside a memento or changes one - it only stores them.

import type { GameMemento } from "./GameMemento.ts";

export class SnapshotHistory {
  private readonly snapshots: GameMemento[] = [];
  private readonly limit: number;

  /** limit: how many snapshots to keep (the oldest is dropped). */
  constructor(limit = 10) {
    this.limit = limit;
  }

  public save(memento: GameMemento): void {
    this.snapshots.push(memento);
    if (this.snapshots.length > this.limit) this.snapshots.shift();
  }

  /** The newest snapshot, left in place (so you can go back to it again), or null if there is none. */
  public latest(): GameMemento | null {
    return this.snapshots[this.snapshots.length - 1] ?? null;
  }

  /** How many snapshots are kept. */
  public size(): number {
    return this.snapshots.length;
  }
}
