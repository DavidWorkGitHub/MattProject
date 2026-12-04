// Tests for src/observer/EventBus.ts (PUBLISH / SUBSCRIBE), and its subscribers EventLog and PopulationCounter.

import { assertEquals } from "@std/assert";
import { Food } from "../src/model/Food.ts";
import { World } from "../src/model/World.ts";
import { EventBus } from "../src/observer/EventBus.ts";
import { HungryState } from "../src/state/HungryState.ts";
import { EventLog } from "../src/view/EventLog.ts";
import { PopulationCounter } from "../src/view/PopulationCounter.ts";
import { makeCreature } from "./helpers.ts";

type TestEvents = { ping: { n: number }; pong: { text: string } };

Deno.test("a subscriber gets every payload published on its topic, and only its topic", () => {
  const bus = new EventBus<TestEvents>();
  const pings: number[] = [];
  bus.subscribe("ping", ({ n }) => pings.push(n));
  bus.publish("ping", { n: 1 });
  bus.publish("pong", { text: "ignored" });
  bus.publish("ping", { n: 2 });
  assertEquals(pings, [1, 2]);
});

Deno.test("several subscribers can listen to one topic", () => {
  const bus = new EventBus<TestEvents>();
  let a = 0;
  let b = 0;
  bus.subscribe("ping", () => a++);
  bus.subscribe("ping", () => b++);
  bus.publish("ping", { n: 0 });
  assertEquals([a, b], [1, 1]);
});

Deno.test("the function subscribe() returns unsubscribes", () => {
  const bus = new EventBus<TestEvents>();
  let count = 0;
  const unsubscribe = bus.subscribe("ping", () => count++);
  bus.publish("ping", { n: 0 });
  unsubscribe();
  bus.publish("ping", { n: 0 });
  assertEquals(count, 1);
});

Deno.test("publishing a topic nobody subscribed to is fine", () => {
  new EventBus<TestEvents>().publish("pong", { text: "hello?" });
});

Deno.test("the world publishes additions, meals, state changes and removals", () => {
  const world = new World();
  const seen: string[] = [];
  world.events.subscribe("creatureAdded", ({ creature }) => seen.push(`added ${creature.name}`));
  world.events.subscribe("creatureAte", ({ creature }) => seen.push(`${creature.name} ate`));
  world.events.subscribe("stateChanged", ({ to }) => seen.push(`now ${to.name}`));
  world.events.subscribe("creatureRemoved", ({ creature }) => seen.push(`removed ${creature.name}`));

  const ant = makeCreature("ant", 0, 0);
  world.addCreature(ant);
  world.addFood(new Food("carrot.png"), 0, 1);
  world.moveCreature(ant, 0, 1);
  ant.setState(new HungryState());
  world.removeCreature(ant);

  assertEquals(seen, ["added ant 1", "ant 1 ate", "now hungry", "removed ant 1"]);
});

Deno.test("PopulationCounter counts from the events alone, including creatures that are eaten", () => {
  const world = new World();
  const population = new PopulationCounter(world.events);
  const snake = makeCreature("snake", 0, 0);
  world.addCreature(snake);
  world.addCreature(makeCreature("rabbit", 0, 1));
  assertEquals(population.count("rabbit"), 1);
  world.moveCreature(snake, 0, 1); // eats the rabbit
  assertEquals(population.count("rabbit"), 0);
  assertEquals(population.summary(), "snake 1 | rabbit 0");
});

Deno.test("EventLog keeps the newest entries first, and only so many", () => {
  const world = new World();
  const log = new EventLog(world.events, 2);
  log.setTick(7);
  world.events.publish("message", { text: "one" });
  world.events.publish("message", { text: "two" });
  world.events.publish("message", { text: "three" });
  assertEquals(log.getEntries(), ["[7] three", "[7] two"]);
});
