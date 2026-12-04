// Tests for src/strategy/ - the STRATEGY pattern: each way of moving, on its own.

import { assertEquals } from "@std/assert";
import { Food } from "../src/model/Food.ts";
import { World } from "../src/model/World.ts";
import { FleeStrategy } from "../src/strategy/FleeStrategy.ts";
import { DOWN, LEFT, RIGHT, UP } from "../src/strategy/MovementStrategy.ts";
import { PatrolStrategy } from "../src/strategy/PatrolStrategy.ts";
import { RandomWalkStrategy } from "../src/strategy/RandomWalkStrategy.ts";
import { SeekStrategy } from "../src/strategy/SeekStrategy.ts";
import { FixedRandom, makeCreature } from "./helpers.ts";

Deno.test("random walk: stays put when the random number is below restChance", () => {
  const world = new World();
  const ant = makeCreature("ant", 5, 5);
  world.addCreature(ant);
  assertEquals(new RandomWalkStrategy(new FixedRandom(0.1), 0.3).nextStep(ant, world), null);
});

Deno.test("random walk: otherwise picks one of the free steps", () => {
  const world = new World();
  const ant = makeCreature("ant", 0, 0); // in the corner, only DOWN and RIGHT are possible
  world.addCreature(ant);
  const strategy = new RandomWalkStrategy(new FixedRandom(0.9, 0.0), 0.3);
  assertEquals(strategy.nextStep(ant, world), DOWN);
});

Deno.test("patrol: keeps its heading until blocked, then turns", () => {
  const world = new World();
  const snake = makeCreature("snake", 0, 18);
  world.addCreature(snake);
  const patrol = new PatrolStrategy(new FixedRandom(0));
  assertEquals(patrol.nextStep(snake, world), RIGHT);
  world.moveCreature(snake, 0, 1); // now at the right-hand edge
  const turned = patrol.nextStep(snake, world);
  assertEquals(turned === DOWN || turned === LEFT, true);
});

Deno.test("seek: heads towards the nearest food", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  world.addCreature(rabbit);
  world.addFood(new Food("carrot.png"), 1, 5);
  assertEquals(SeekStrategy.food().nextStep(rabbit, world), UP);
});

Deno.test("seek: a meat eater heads for its prey, not for food", () => {
  const world = new World();
  const snake = makeCreature("snake", 5, 5);
  world.addCreature(snake);
  world.addFood(new Food("carrot.png"), 5, 6);
  world.addCreature(makeCreature("rabbit", 5, 1));
  assertEquals(SeekStrategy.food().nextStep(snake, world), LEFT);
});

Deno.test("seek: goes round a blocked square", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  world.addCreature(rabbit);
  world.addCreature(makeCreature("ant", 4, 5)); // in the way
  world.addFood(new Food("carrot.png"), 2, 7);
  assertEquals(SeekStrategy.food().nextStep(rabbit, world), RIGHT);
});

Deno.test("seek: stays put when there is nothing to find", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  world.addCreature(rabbit);
  assertEquals(SeekStrategy.food().nextStep(rabbit, world), null);
});

Deno.test("flee: steps away from the nearest predator", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  world.addCreature(rabbit);
  world.addCreature(makeCreature("snake", 5, 3));
  assertEquals(new FleeStrategy().nextStep(rabbit, world), RIGHT);
});

Deno.test("flee: nearestThreat() ignores creatures that are not predators", () => {
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  world.addCreature(rabbit);
  world.addCreature(makeCreature("ant", 5, 6));
  assertEquals(FleeStrategy.nearestThreat(rabbit, world, 3), null);
});

Deno.test("the factory gives patrollers a patrol, and the others a random walk", () => {
  assertEquals(makeCreature("snake", 0, 0).strategies.wander.name, "patrol");
  assertEquals(makeCreature("rabbit", 0, 0).strategies.wander.name, "random walk");
});
