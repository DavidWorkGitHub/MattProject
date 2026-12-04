// Tests for src/view/render/ - the DECORATOR pattern: each decorator adds its own bit to the square drawn by
// the renderer it wraps. They need no DOM: a renderer returns plain data (a CellView).

import { assertEquals, assertStringIncludes } from "@std/assert";
import { Food } from "../src/model/Food.ts";
import { World } from "../src/model/World.ts";
import { DeadState } from "../src/state/DeadState.ts";
import { HungryState } from "../src/state/HungryState.ts";
import { BasicSquareRenderer } from "../src/view/render/BasicSquareRenderer.ts";
import {
  buildRenderer,
  DeadDecorator,
  HungerBarDecorator,
  SelectionDecorator,
  StateBadgeDecorator,
} from "../src/view/render/Decorators.ts";
import { makeCreature } from "./helpers.ts";

Deno.test("the basic renderer draws just the picture", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 0, 0);
  const view = new BasicSquareRenderer().render(rabbit, world);
  assertEquals(view.classes, []);
  assertEquals(view.content, `<img src="images/sprites/rabbit.png" alt="rabbit">`);
  assertEquals(new BasicSquareRenderer().render(null, world).content, "");
  assertEquals(new BasicSquareRenderer().render(new Food("c.png"), world).classes, ["food"]);
});

Deno.test("the selection decorator outlines only the selected creature", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 0, 0);
  const ant = makeCreature("ant", 0, 1);
  world.addCreature(rabbit);
  world.addCreature(ant);
  world.selectCreature(rabbit);
  const renderer = new SelectionDecorator(new BasicSquareRenderer());
  assertEquals(renderer.render(rabbit, world).classes, ["selected"]);
  assertEquals(renderer.render(ant, world).classes, []);
});

Deno.test("the badge decorator adds the state's badge, and adds nothing for a wandering creature", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 0, 0);
  const renderer = new StateBadgeDecorator(new BasicSquareRenderer());
  assertEquals(renderer.render(rabbit, world).content.includes("badge"), false);
  rabbit.setState(new HungryState());
  assertStringIncludes(renderer.render(rabbit, world).content, `>?</span>`);
});

Deno.test("the hunger bar decorator draws a bar that shrinks as hunger grows", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 0, 0);
  rabbit.hunger = rabbit.species.starveAt / 2;
  const view = new HungerBarDecorator(new BasicSquareRenderer()).render(rabbit, world);
  assertStringIncludes(view.content, "width:50%");
});

Deno.test("decorators stack: each adds its own bit to what the one inside drew", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 0, 0);
  world.addCreature(rabbit);
  world.selectCreature(rabbit);
  rabbit.setState(new DeadState("starved"));
  const renderer = new HungerBarDecorator(
    new StateBadgeDecorator(new DeadDecorator(new SelectionDecorator(new BasicSquareRenderer()))),
  );
  const view = renderer.render(rabbit, world);
  assertEquals(view.classes, ["selected", "dead"]);
  assertStringIncludes(view.content, "<img");
  assertStringIncludes(view.content, "badge");
  assertStringIncludes(view.content, "hunger");
});

Deno.test("buildRenderer() leaves out the extras that are switched off", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 0, 0);
  rabbit.setState(new HungryState());
  const plain = buildRenderer({ badges: false, hunger: false }, new BasicSquareRenderer()).render(rabbit, world);
  assertEquals(plain.content, `<img src="images/sprites/rabbit.png" alt="rabbit">`);
  const full = buildRenderer({ badges: true, hunger: true }, new BasicSquareRenderer()).render(rabbit, world);
  assertStringIncludes(full.content, "badge");
  assertStringIncludes(full.content, "hunger");
});
