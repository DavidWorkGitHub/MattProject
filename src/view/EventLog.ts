// A SUBSCRIBER to the world's event bus: keeps the last few things that happened, as sentences, for the
// Display to show. No DOM in here, so it can be tested.

import type { EventBus } from "../observer/EventBus.ts";
import { Creature } from "../model/Creature.ts";
import type { WorldEvents } from "../model/WorldEvents.ts";

export class EventLog {
  private readonly entries: string[] = [];
  private readonly size: number;
  private tick = 0;

  constructor(events: EventBus<WorldEvents>, size = 12) {
    this.size = size;
    events.subscribe("stateChanged", ({ creature, to }) => {
      if (to.name !== "wandering") this.add(`${creature.name} is ${to.name}`);
    });
    events.subscribe("creatureAte", ({ creature, meal }) => {
      this.add(`${creature.name} ate ${meal instanceof Creature ? meal.name : "a carrot"}`);
    });
    events.subscribe("creatureAdded", ({ creature }) => this.add(`${creature.name} was born`));
    events.subscribe("message", ({ text }) => this.add(text));
  }

  /** Tells the log which tick it is, so each entry can show when it happened. */
  public setTick(tick: number): void {
    this.tick = tick;
  }

  /** The newest entries, newest first. */
  public getEntries(): readonly string[] {
    return this.entries;
  }

  private add(text: string): void {
    this.entries.unshift(`[${this.tick}] ${text}`);
    if (this.entries.length > this.size) this.entries.pop();
  }
}
