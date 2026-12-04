// Tests for src/World.ts - run on every save by "deno task dev", results in test_output/.

import { assertEquals } from "@std/assert";
import { makeCreature } from "./helpers.ts";
import { Food } from "../src/model/Food.ts";
import { HEIGHT, WIDTH, World } from "../src/model/World.ts";
import { CountingObserver } from "./CountingObserver.ts";

Deno.test("the grid is 20 wide by 12 high", () => {
  const world = new World();
  assertEquals(world.grid.length, 12);
  assertEquals(world.grid[0].length, 20);
  assertEquals(WIDTH, 20);
  assertEquals(HEIGHT, 12);
});

Deno.test("a new world is all empty squares", () => {
  const world = new World();
  assertEquals(world.getSquare(0, 0), null);
  assertEquals(world.getSquare(11, 19), null);
});

Deno.test("a creature can be added to the grid", () => {
  const world = new World();
  const ant = makeCreature("ant", 3, 4);
  world.addCreature(ant);
  assertEquals(world.getSquare(3, 4), ant);
});

Deno.test("food can be added to the grid", () => {
  const world = new World();
  const food = new Food("heart.png");
  world.addFood(food, 5, 6);
  assertEquals(world.getSquare(5, 6), food);
});

Deno.test("moving a creature updates its position and the grid", () => {
  const world = new World();
  const ant = makeCreature("ant", 3, 4);
  world.addCreature(ant);

  world.moveCreature(ant, 0, 1);

  assertEquals(ant.row, 3);
  assertEquals(ant.col, 5);
  assertEquals(world.getSquare(3, 5), ant);
  assertEquals(world.getSquare(3, 4), null);
});

Deno.test("a creature cannot move off the edge of the grid", () => {
  const world = new World();
  const ant = makeCreature("ant", 0, 0);
  world.addCreature(ant);

  world.moveCreature(ant, -1, 0);
  world.moveCreature(ant, 0, -1);

  assertEquals(ant.row, 0);
  assertEquals(ant.col, 0);
  assertEquals(world.getSquare(0, 0), ant);
});

Deno.test("a creature cannot move into another creature", () => {
  const world = new World();
  const ant = makeCreature("ant", 3, 4);
  const rabbit = makeCreature("rabbit", 3, 5);
  world.addCreature(ant);
  world.addCreature(rabbit);

  world.moveCreature(ant, 0, 1);

  assertEquals(ant.col, 4);
  assertEquals(world.getSquare(3, 4), ant);
  assertEquals(world.getSquare(3, 5), rabbit);
});

Deno.test("a creature that moves onto food eats it", () => {
  const world = new World();
  const ant = makeCreature("ant", 3, 4);
  world.addCreature(ant);
  world.addFood(new Food("heart.png"), 3, 5);

  world.moveCreature(ant, 0, 1);

  assertEquals(world.getSquare(3, 5), ant);
});

Deno.test("a new world has nothing selected", () => {
  const world = new World();
  assertEquals(world.getSelected(), null);
});

Deno.test("selectCreature() selects the creature, and notifies the observers", () => {
  const world = new World();
  const ant = makeCreature("ant", 3, 4);
  world.addCreature(ant);
  const observer = new CountingObserver();
  world.attach(observer);

  world.selectCreature(ant);

  assertEquals(world.getSelected(), ant);
  assertEquals(observer.count, 1);
  assertEquals(observer.lastSubject, world);
});

Deno.test("adding a creature or food notifies the observers", () => {
  const world = new World();
  const observer = new CountingObserver();
  world.attach(observer);

  world.addCreature(makeCreature("ant", 3, 4));
  world.addFood(new Food("heart.png"), 5, 6);

  assertEquals(observer.count, 2);
});

Deno.test("moving a creature notifies the observers", () => {
  const world = new World();
  const ant = makeCreature("ant", 3, 4);
  world.addCreature(ant);
  const observer = new CountingObserver();
  world.attach(observer);

  world.moveCreature(ant, 0, 1);

  assertEquals(observer.count, 1);
});

Deno.test("a move that is blocked by the edge, or another creature, does not notify", () => {
  const world = new World();
  const ant = makeCreature("ant", 0, 0);
  const rabbit = makeCreature("rabbit", 0, 1);
  world.addCreature(ant);
  world.addCreature(rabbit);
  const observer = new CountingObserver();
  world.attach(observer);

  world.moveCreature(ant, -1, 0); // off the top edge
  world.moveCreature(ant, 0, 1); // into the rabbit

  assertEquals(observer.count, 0);
});

Deno.test("a meat eater that moves onto its prey eats it, and the prey leaves the world", () => {
  const world = new World();
  const snake = makeCreature("snake", 3, 4);
  const rabbit = makeCreature("rabbit", 3, 5);
  world.addCreature(snake);
  world.addCreature(rabbit);

  const result = world.moveCreature(snake, 0, 1);

  assertEquals(result?.eaten, rabbit);
  assertEquals(world.getSquare(3, 5), snake);
  assertEquals(world.getCreatures(), [snake]);
});

Deno.test("a plant eater cannot eat a creature, and a meat eater cannot eat food", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 3, 4);
  const snake = makeCreature("snake", 5, 5);
  world.addCreature(rabbit);
  world.addCreature(snake);
  world.addFood(new Food("carrot.png"), 5, 6);

  assertEquals(world.canMoveTo(rabbit, 4, 4), true);
  assertEquals(world.canMoveTo(snake, 5, 6), false); // food
  assertEquals(world.moveCreature(snake, 0, 1), null);
});

Deno.test("findNearest() finds the closest matching square", () => {
  const world = new World();
  const ant = makeCreature("ant", 0, 0);
  world.addCreature(ant);
  world.addFood(new Food("carrot.png"), 5, 5);
  world.addFood(new Food("carrot.png"), 1, 2);

  const nearest = world.findNearest(ant, (square) => square instanceof Food);
  assertEquals(nearest, { row: 1, col: 2, distance: 3 });
  assertEquals(world.findNearest(ant, (square) => square instanceof Food, 2), null);
});

Deno.test("removeCreature() takes it off the grid and clears the selection", () => {
  const world = new World();
  const ant = makeCreature("ant", 2, 2);
  world.addCreature(ant);
  world.selectCreature(ant);
  world.removeCreature(ant);
  assertEquals(world.getSquare(2, 2), null);
  assertEquals(world.getSelected(), null);
  assertEquals(world.getCreatures(), []);
});

Deno.test("batch() notifies once at the end, and not at all if nothing changed", () => {
  const world = new World();
  const observer = new CountingObserver();
  world.attach(observer);
  world.batch(() => {
    world.addCreature(makeCreature("ant", 0, 0));
    world.addCreature(makeCreature("ant", 0, 1));
    world.addFood(new Food("carrot.png"), 1, 1);
  });
  assertEquals(observer.count, 1);
  world.batch(() => {});
  assertEquals(observer.count, 1);
});

Deno.test("nested batches notify only when the outermost one finishes", () => {
  const world = new World();
  const observer = new CountingObserver();
  world.attach(observer);
  world.batch(() => {
    world.batch(() => world.addCreature(makeCreature("ant", 0, 0)));
    assertEquals(observer.count, 0);
    world.addFood(new Food("carrot.png"), 1, 1);
  });
  assertEquals(observer.count, 1);
});

Deno.test("undoMove() puts the creature back and returns the eaten prey to the world", () => {
  const world = new World();
  const snake = makeCreature("snake", 3, 4);
  const rabbit = makeCreature("rabbit", 3, 5);
  world.addCreature(snake);
  world.addCreature(rabbit);
  const result = world.moveCreature(snake, 0, 1)!;
  assertEquals(world.undoMove(snake, result), true);
  assertEquals(world.getSquare(3, 4), snake);
  assertEquals(world.getSquare(3, 5), rabbit);
  assertEquals(world.contains(rabbit), true);
});

Deno.test("undoMove() refuses, and changes nothing, if the old square has been taken", () => {
  const world = new World();
  const ant = makeCreature("ant", 3, 4);
  world.addCreature(ant);
  const result = world.moveCreature(ant, 0, 1)!;
  const intruder = makeCreature("rabbit", 3, 4);
  world.addCreature(intruder);
  assertEquals(world.undoMove(ant, result), false);
  assertEquals(world.getSquare(3, 5), ant);
  assertEquals(world.getSquare(3, 4), intruder);
});

Deno.test("clear() empties the grid and the creature list", () => {
  const world = new World();
  world.addCreature(makeCreature("ant", 0, 0));
  world.addFood(new Food("carrot.png"), 1, 1);
  world.clear();
  assertEquals(world.getCreatures(), []);
  assertEquals(world.countFood(), 0);
});
