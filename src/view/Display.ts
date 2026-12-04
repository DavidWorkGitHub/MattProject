// The VIEW: the only class that talks to the page (the DOM). render() loops over the grid and rebuilds the
// whole HTML table, and the status line, population and event log beside it.
// It is an OBSERVER in the Observer pattern: attached to the World, it is told every time the world
// changes - and redraws.
// Each square is drawn by a stack of DECORATORS (see render/): which extras are drawn (state badges, hunger
// bars) can be switched on and off while it runs - toggleOption() just builds a new stack.

import { World } from "../model/World.ts";
import { Observer } from "../observer/Observer.ts";
import { Subject } from "../observer/Subject.ts";
import type { Game } from "../Game.ts";
import { BasicSquareRenderer } from "./render/BasicSquareRenderer.ts";
import { buildRenderer } from "./render/Decorators.ts";
import type { SquareRenderer } from "./render/SquareRenderer.ts";

export type DisplayOption = "badges" | "hunger";

export class Display implements Observer {
  private readonly game: Game;
  private readonly world: World;
  private readonly table: HTMLTableElement | null;
  private readonly status: HTMLElement | null;
  private readonly counters: HTMLElement | null;
  private readonly population: HTMLElement | null;
  private readonly log: HTMLElement | null;
  private readonly options = { badges: true, hunger: true };
  private renderer: SquareRenderer;
  private renderCount = 0; // how many times render() has been called

  constructor(game: Game) {
    this.game = game;
    this.world = game.world;
    this.table = document.querySelector<HTMLTableElement>("#grid");
    this.status = document.querySelector<HTMLElement>("#status");
    this.counters = document.querySelector<HTMLElement>("#counters");
    this.population = document.querySelector<HTMLElement>("#population");
    this.log = document.querySelector<HTMLElement>("#log");
    this.renderer = buildRenderer(this.options, new BasicSquareRenderer());
  }

  /** Called by the World (via notify()) every time it changes. */
  public update(subject: Subject): void {
    if (subject === this.world) {
      this.render();
    }
  }

  /** Switches an extra (state badges, hunger bars) on or off: a new stack of decorators, then a redraw. */
  public toggleOption(option: DisplayOption): void {
    this.options[option] = !this.options[option];
    this.renderer = buildRenderer(this.options, new BasicSquareRenderer());
    this.render();
  }

  /** Shows the tick, frame and render() counts. Called every frame, so it is kept cheap. */
  public showCounters(frameCount: number): void {
    if (!this.counters) return;
    const paused = this.game.paused ? " | PAUSED" : "";
    this.counters.textContent = `Tick: ${this.game.getTickCount()} | Frames: ${frameCount} | ` +
      `render() calls: ${this.renderCount} | Speed: 1 tick every ${this.game.config.framesPerTick} frames${paused}`;
  }

  /** Redraws everything from the current state of the world. */
  public render(): void {
    this.renderCount++;
    if (!this.table) return;

    let html = "";
    this.world.grid.forEach((squares, row) => {
      html += "<tr>";
      squares.forEach((square, col) => {
        const cell = this.renderer.render(square, this.world);
        const classes = cell.classes.length > 0 ? ` class="${cell.classes.join(" ")}"` : "";
        const title = cell.title ? ` title="${cell.title}"` : "";
        html += `<td data-row="${row}" data-col="${col}"${classes}${title}>${cell.content}</td>`;
      });
      html += "</tr>";
    });
    this.table.innerHTML = html;

    const selected = this.world.getSelected();
    if (this.status) {
      this.status.textContent = selected
        ? `You control ${selected.name} - ${selected.getState().name}, ` +
          `hunger ${Math.round(selected.hunger)} / ${selected.species.starveAt}`
        : "You control nobody - press Tab or 1 - 9 to take control of a creature";
    }
    if (this.population) {
      this.population.textContent = this.game.population.summary() || "everyone has died";
    }
    if (this.log) {
      this.log.innerHTML = this.game.log.getEntries().map((entry) => `<li>${entry}</li>`).join("");
    }
  }

  /** Fills the list of controls (#controls) from the key bindings. */
  public showControls(controls: { keys: readonly string[]; label: string }[]): void {
    const list = document.querySelector<HTMLElement>("#controls");
    if (!list) return;
    const names: Record<string, string> = { " ": "Space", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" };
    const keyName = (key: string) => names[key] ?? (key.length === 1 ? key.toUpperCase() : key);
    list.innerHTML = controls.map(({ keys, label }) => {
      const shown = keys.length > 3
        ? `${keyName(keys[0])} - ${keyName(keys[keys.length - 1])}`
        : keys.map(keyName).join(" / ");
      return `<li><kbd>${shown}</kbd> ${label}</li>`;
    }).join("");
  }
}
