// DECORATORS (concrete): each adds one thing to the square drawn by the renderer it wraps.

import { Creature } from "../../model/Creature.ts";
import type { Square, World } from "../../model/World.ts";
import type { CellView, SquareRenderer } from "./SquareRenderer.ts";
import { SquareRendererDecorator } from "./SquareRendererDecorator.ts";

/** Outlines the creature the player controls. */
export class SelectionDecorator extends SquareRendererDecorator {
  public override render(square: Square, world: World): CellView {
    const view = super.render(square, world);
    if (square instanceof Creature && square === world.getSelected()) {
      view.classes.push("selected");
    }
    return view;
  }
}

/** Greys out a dead creature. */
export class DeadDecorator extends SquareRendererDecorator {
  public override render(square: Square, world: World): CellView {
    const view = super.render(square, world);
    if (square instanceof Creature && square.getState().name.startsWith("dead")) {
      view.classes.push("dead");
    }
    return view;
  }
}

/** Adds a small badge in the corner with the creature's state (? hungry, z sleeping, ! fleeing, ...). */
export class StateBadgeDecorator extends SquareRendererDecorator {
  public override render(square: Square, world: World): CellView {
    const view = super.render(square, world);
    if (square instanceof Creature) {
      const state = square.getState();
      if (state.badge !== "") {
        view.content += `<span class="badge badge-${state.badge === "?" ? "q" : state.badge}">${state.badge}</span>`;
      }
    }
    return view;
  }
}

/** Adds a bar along the bottom showing how hungry the creature is: green when full, red when starving. */
export class HungerBarDecorator extends SquareRendererDecorator {
  public override render(square: Square, world: World): CellView {
    const view = super.render(square, world);
    if (square instanceof Creature) {
      const fraction = Math.min(1, square.hunger / square.species.starveAt);
      const percent = Math.round((1 - fraction) * 100);
      const colour = fraction < 0.5 ? "#2e9e44" : fraction < 0.8 ? "#e0a100" : "#d33";
      view.content += `<span class="hunger"><span style="width:${percent}%;background:${colour}"></span></span>`;
      view.title += `, hunger ${Math.round(square.hunger)} / ${square.species.starveAt}`;
    }
    return view;
  }
}

/**
 * Builds the stack of renderers for the options that are switched on. The order is the order the extras are
 * added: the basic picture first, then each decorator wrapped around the last.
 */
export function buildRenderer(options: { badges: boolean; hunger: boolean }, basic: SquareRenderer): SquareRenderer {
  let renderer: SquareRenderer = basic;
  renderer = new SelectionDecorator(renderer);
  renderer = new DeadDecorator(renderer);
  if (options.badges) renderer = new StateBadgeDecorator(renderer);
  if (options.hunger) renderer = new HungerBarDecorator(renderer);
  return renderer;
}
