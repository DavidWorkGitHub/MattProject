// The VIEW: the only class that talks to the page (the DOM). render() loops over the grid and rebuilds the
// whole HTML table.
// It is also an OBSERVER in the Observer pattern: attached to the World, it is told every time the world
// changes - and redraws.

import { Creature } from "../model/Creature.ts";
import { Food } from "../model/Food.ts";
import { Observer } from "../observer/Observer.ts";
import { Subject } from "../observer/Subject.ts";
import { World } from "../model/World.ts";
import type { Game } from "../Game.ts";

export class Display implements Observer {
  private readonly game: Game;
  private readonly world: World;
  private readonly table: HTMLTableElement | null;
  private readonly status: HTMLParagraphElement | null;
  private readonly counters: HTMLParagraphElement | null;
  private readonly population: HTMLElement | null;
  private readonly log: HTMLElement | null;
  private renderCount = 0; // how many times render() has been called

  constructor(game: Game) {
    this.game = game;
    this.world = game.world;
    this.table = document.querySelector<HTMLTableElement>("#grid");
    this.status = document.querySelector<HTMLParagraphElement>("#status");
    this.counters = document.querySelector<HTMLParagraphElement>("#counters");
    this.population = document.querySelector<HTMLElement>("#population");
    this.log = document.querySelector<HTMLElement>("#log");
  }

  /** Called by the World (via notify()) every time it changes. */
  public update(subject: Subject): void {
    if (subject === this.world) {
      this.render();
    }
  }

  /** Shows the frame count and the render() count. Called every frame, so it is kept cheap. */
  public showCounters(frameCount: number): void {
    if (!this.counters) return;
    const paused = this.game.paused ? " | PAUSED" : "";
    this.counters.textContent =
      `Tick: ${this.game.getTickCount()} | Frames: ${frameCount} | render() calls: ${this.renderCount}${paused}`;
  }

  /** Redraws the grid and the status line from the current state of the world. */
  public render(): void {
    this.renderCount++;
    if (!this.table || !this.status) return;

    const selectedCreature = this.world.getSelected();
    let html = "";
    for (const row of this.world.grid) {
      html += "<tr>";
      for (const square of row) {
        if (square instanceof Creature) {
          const selected = square === selectedCreature ? " class=\"selected\"" : "";
          html += `<td${selected}><img src="${square.image}" alt="${square.species.name}" title="${square.name}"></td>`;
        } else if (square instanceof Food) {
          html += `<td><img src="${square.image}" alt="food"></td>`;
        } else {
          html += "<td></td>";
        }
      }
      html += "</tr>";
    }
    this.table.innerHTML = html;

    this.status.textContent = selectedCreature
      ? `Selected: ${selectedCreature.name} - ${selectedCreature.getState().name}, ` +
        `hunger ${Math.round(selectedCreature.hunger)} / ${selectedCreature.species.starveAt}`
      : "Selected: nothing";

    if (this.population) {
      this.population.textContent = this.game.population.summary() || "everyone has died";
    }
    if (this.log) {
      this.log.innerHTML = this.game.log.getEntries().map((entry) => `<li>${entry}</li>`).join("");
    }
  }
}
