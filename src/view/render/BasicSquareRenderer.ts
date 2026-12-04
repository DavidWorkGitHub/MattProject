// DECORATOR (the concrete component): draws just the picture - of a creature, of food, or nothing.

import { Creature } from "../../model/Creature.ts";
import { Food } from "../../model/Food.ts";
import type { Square, World } from "../../model/World.ts";
import type { CellView, SquareRenderer } from "./SquareRenderer.ts";

export class BasicSquareRenderer implements SquareRenderer {
  public render(square: Square, _world: World): CellView {
    if (square instanceof Creature) {
      return {
        classes: [],
        content: `<img src="${square.image}" alt="${square.species.name}">`,
        title: `${square.name}: ${square.getState().name}`,
      };
    }
    if (square instanceof Food) {
      return { classes: ["food"], content: `<img src="${square.image}" alt="food">`, title: "carrot" };
    }
    return { classes: [], content: "", title: "" };
  }
}
