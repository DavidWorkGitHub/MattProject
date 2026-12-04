// DECORATOR: drawing one square of the grid. The basic renderer just draws the picture; each decorator WRAPS
// another renderer - it asks the one inside to draw the square, then adds one thing of its own (a highlight, a
// badge, a hunger bar). Decorators can be stacked in any combination, and added or removed while the
// simulation runs, without one class for every combination ("picture with badge and bar", "picture with bar",
// ...) and without an "if" for every option inside one big render method.
//
//   Component:          SquareRenderer (this interface)
//   ConcreteComponent:  BasicSquareRenderer
//   Decorator:          SquareRendererDecorator (abstract - passes the call on to the renderer it wraps)
//   ConcreteDecorators: SelectionDecorator, DeadDecorator, StateBadgeDecorator, HungerBarDecorator
//
// No DOM in here: a renderer returns a CellView (plain data), and the Display turns it into HTML.

import type { Square, World } from "../../model/World.ts";

/** What to draw in one square. */
export interface CellView {
  /** CSS classes for the <td>. */
  classes: string[];
  /** The HTML inside it. */
  content: string;
  /** The tooltip. */
  title: string;
}

export interface SquareRenderer {
  render(square: Square, world: World): CellView;
}
