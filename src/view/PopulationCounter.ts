// A SUBSCRIBER to the world's event bus: counts how many creatures of each species are alive, from the
// "creatureAdded" and "creatureRemoved" events alone - it never looks at the grid.

import type { EventBus } from "../observer/EventBus.ts";
import type { WorldEvents } from "../model/WorldEvents.ts";

export class PopulationCounter {
  private readonly counts = new Map<string, number>();

  constructor(events: EventBus<WorldEvents>) {
    events.subscribe("creatureAdded", ({ creature }) => this.change(creature.species.name, 1));
    events.subscribe("creatureRemoved", ({ creature }) => this.change(creature.species.name, -1));
  }

  /** How many of that species are alive. */
  public count(species: string): number {
    return this.counts.get(species) ?? 0;
  }

  /** e.g. "ant 3 | rabbit 2 | snake 1" (species that have never been seen are left out). */
  public summary(): string {
    return [...this.counts.entries()].map(([species, count]) => `${species} ${count}`).join(" | ");
  }

  private change(species: string, by: number): void {
    this.counts.set(species, this.count(species) + by);
  }
}
