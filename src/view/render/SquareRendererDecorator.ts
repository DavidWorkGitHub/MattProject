// DECORATOR (abstract): holds the renderer it wraps, and by default just passes the call on to it. Each
// concrete decorator overrides render(): it calls super.render() first, then adds its own bit.

import type { Square, World } from "../../model/World.ts";
import type { CellView, SquareRenderer } from "./SquareRenderer.ts";

export abstract class SquareRendererDecorator implements SquareRenderer {
  protected readonly inner: SquareRenderer;

  constructor(inner: SquareRenderer) {
    this.inner = inner;
  }

  public render(square: Square, world: World): CellView {
    return this.inner.render(square, world);
  }
}
