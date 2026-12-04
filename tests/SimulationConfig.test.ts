// Tests for src/config/SimulationConfig.ts - the SINGLETON - and src/model/Random.ts.

import { assert, assertEquals, assertNotEquals } from "@std/assert";
import { SimulationConfig } from "../src/config/SimulationConfig.ts";
import { randomInt, SeededRandom } from "../src/model/Random.ts";

Deno.test("getInstance() always returns the same object", () => {
  SimulationConfig.resetForTests();
  const a = SimulationConfig.getInstance();
  const b = SimulationConfig.getInstance();
  assert(a === b);
});

Deno.test("a change made through one reference is seen through every other", () => {
  SimulationConfig.resetForTests();
  SimulationConfig.getInstance().startRabbits = 9;
  assertEquals(SimulationConfig.getInstance().startRabbits, 9);
});

Deno.test("resetForTests() goes back to the defaults", () => {
  SimulationConfig.getInstance().startRabbits = 9;
  SimulationConfig.resetForTests();
  assertEquals(SimulationConfig.getInstance().startRabbits, 3);
});

Deno.test("applyQueryString() reads known settings and ignores bad ones", () => {
  SimulationConfig.resetForTests();
  const config = SimulationConfig.getInstance();
  config.applyQueryString("?seed=42&rabbits=5&speed=4&snakes=abc&mystery=1&ants=-2");
  assertEquals(config.seed, 42);
  assertEquals(config.startRabbits, 5);
  assertEquals(config.framesPerTick, 4);
  assertEquals(config.startSnakes, 1); // "abc" ignored
  assertEquals(config.startAnts, 3); // "-2" ignored
});

Deno.test("speedUp() and slowDown() change framesPerTick, within limits", () => {
  SimulationConfig.resetForTests();
  const config = SimulationConfig.getInstance();
  config.framesPerTick = 1;
  config.speedUp();
  assertEquals(config.framesPerTick, 1);
  config.slowDown();
  assert(config.framesPerTick > 1);
});

Deno.test("the same seed gives the same random numbers", () => {
  const a = new SeededRandom(7);
  const b = new SeededRandom(7);
  const c = new SeededRandom(8);
  const fromA = [a.next(), a.next(), a.next()];
  assertEquals([b.next(), b.next(), b.next()], fromA);
  assertNotEquals([c.next(), c.next(), c.next()], fromA);
});

Deno.test("randomInt() stays in range", () => {
  const random = new SeededRandom(1);
  for (let i = 0; i < 200; i++) {
    const n = randomInt(random, 5);
    assert(n >= 0 && n < 5);
  }
});
