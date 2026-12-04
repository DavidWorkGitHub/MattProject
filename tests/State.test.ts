// Tests for src/state/ - the STATE pattern: each state on its own, and the switches between them.

import { assertEquals, assertInstanceOf } from "@std/assert";
import { SimulationConfig } from "../src/config/SimulationConfig.ts";
import { Food } from "../src/model/Food.ts";
import { World } from "../src/model/World.ts";
import { DeadState } from "../src/state/DeadState.ts";
import { EatingState } from "../src/state/EatingState.ts";
import { FleeingState } from "../src/state/FleeingState.ts";
import { HungryState } from "../src/state/HungryState.ts";
import { PlayerControlledState } from "../src/state/PlayerControlledState.ts";
import { SleepingState } from "../src/state/SleepingState.ts";
import { WanderingState } from "../src/state/WanderingState.ts";
import { FixedRandom, makeCreature } from "./helpers.ts";

/** Makes the shared random numbers predictable: 0.99 means "never falls asleep" and "never rests". */
function predictable(): void {
  SimulationConfig.resetForTests();
  SimulationConfig.getInstance().setRandom(new FixedRandom(0.99));
}

Deno.test("a new creature starts out wandering", () => {
  assertInstanceOf(makeCreature("rabbit", 0, 0).getState(), WanderingState);
});

Deno.test("wandering -> hungry when hunger reaches hungryAt", () => {
  predictable();
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  world.addCreature(rabbit);
  rabbit.hunger = rabbit.species.hungryAt - 1;
  rabbit.update(world);
  assertInstanceOf(rabbit.getState(), HungryState);
});

Deno.test("hungry -> eating when it reaches food, then -> wandering with less hunger", () => {
  predictable();
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  world.addCreature(rabbit);
  world.addFood(new Food("carrot.png"), 5, 6);
  rabbit.hunger = 60;
  rabbit.setState(new HungryState());

  rabbit.update(world);
  assertEquals([rabbit.row, rabbit.col], [5, 6]);
  assertInstanceOf(rabbit.getState(), EatingState);

  for (let i = 0; i < rabbit.species.eatingTicks; i++) rabbit.update(world);
  assertInstanceOf(rabbit.getState(), WanderingState);
  assertEquals(rabbit.hunger < 60, true);
});

Deno.test("wandering -> fleeing when a predator comes close, and back when it is safe", () => {
  predictable();
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  const snake = makeCreature("snake", 5, 3);
  world.addCreature(rabbit);
  world.addCreature(snake);
  rabbit.update(world);
  assertInstanceOf(rabbit.getState(), FleeingState);

  world.removeCreature(snake);
  rabbit.update(world);
  assertInstanceOf(rabbit.getState(), WanderingState);
});

Deno.test("wandering -> sleeping when the random number is below sleepChance", () => {
  SimulationConfig.resetForTests();
  SimulationConfig.getInstance().setRandom(new FixedRandom(0));
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  world.addCreature(rabbit);
  rabbit.update(world);
  assertInstanceOf(rabbit.getState(), SleepingState);
});

Deno.test("a sleeping creature stays put, and wakes up after its sleep", () => {
  predictable();
  const world = new World();
  const rabbit = makeCreature("rabbit", 5, 5);
  world.addCreature(rabbit);
  rabbit.setState(new SleepingState(2));
  rabbit.update(world);
  rabbit.update(world);
  assertEquals([rabbit.row, rabbit.col], [5, 5]);
  rabbit.update(world);
  assertInstanceOf(rabbit.getState(), WanderingState);
});

Deno.test("any living state -> dead when hunger reaches starveAt; then it is removed", () => {
  predictable();
  const world = new World();
  const ant = makeCreature("ant", 5, 5);
  world.addCreature(ant);
  ant.hunger = ant.species.starveAt;
  ant.update(world);
  assertInstanceOf(ant.getState(), DeadState);
  for (let i = 0; i < 10; i++) ant.update(world);
  assertEquals(world.contains(ant), false);
});

Deno.test("a player controlled creature doesn't move by itself", () => {
  predictable();
  const world = new World();
  const ant = makeCreature("ant", 5, 5);
  world.addCreature(ant);
  ant.setState(new PlayerControlledState());
  for (let i = 0; i < 5; i++) ant.update(world);
  assertEquals([ant.row, ant.col], [5, 5]);
  assertEquals(ant.hunger, 2.5); // half speed
});

Deno.test("a snake hunting a rabbit eats it", () => {
  predictable();
  const world = new World();
  const snake = makeCreature("snake", 5, 5);
  const rabbit = makeCreature("rabbit", 5, 6);
  world.addCreature(snake);
  world.addCreature(rabbit);
  snake.setState(new HungryState());
  snake.update(world);
  assertEquals(world.contains(rabbit), false);
  assertInstanceOf(snake.getState(), EatingState);
});

Deno.test("setState() tells the listener about the change", () => {
  const ant = makeCreature("ant", 0, 0);
  const seen: string[] = [];
  ant.onStateChange((_creature, from, to) => seen.push(`${from.name} -> ${to.name}`));
  ant.setState(new HungryState());
  assertEquals(seen, ["wandering -> hungry"]);
});
