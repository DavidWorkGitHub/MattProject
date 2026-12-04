// Tests for src/Game.ts - setting up the world.

import { assertEquals } from "@std/assert";
import { SimulationConfig } from "../src/config/SimulationConfig.ts";
import { Game } from "../src/Game.ts";
import { CountingObserver } from "./CountingObserver.ts";

function smallConfig(): SimulationConfig {
  SimulationConfig.resetForTests();
  const config = SimulationConfig.getInstance();
  config.setSeed(1);
  config.startAnts = 2;
  config.startRabbits = 1;
  config.startSnakes = 1;
  config.startLizards = 0;
  config.startFood = 5;
  return config;
}

Deno.test("the game starts with the configured creatures and food", () => {
  const game = new Game(smallConfig());
  const names = game.world.getCreatures().map((c) => c.species.name).sort();
  assertEquals(names, ["ant", "ant", "rabbit", "snake"]);
  assertEquals(game.world.countFood(), 5);
});

Deno.test("nothing is selected to start with: every creature lives on its own", () => {
  const game = new Game(smallConfig());
  assertEquals(game.world.getSelected(), null);
});

Deno.test("tick() notifies the observers once, however many creatures move", () => {
  const game = new Game(smallConfig());
  const observer = new CountingObserver();
  game.world.attach(observer);
  game.tick();
  assertEquals(observer.count, 1);
  assertEquals(game.getTickCount(), 1);
});

Deno.test("food grows back every foodRegrowEvery ticks", () => {
  const config = smallConfig();
  config.startAnts = 0;
  config.startRabbits = 0;
  config.startSnakes = 0;
  config.startLizards = 0;
  config.foodRegrowEvery = 2;
  const game = new Game(config);
  game.tick();
  assertEquals(game.world.countFood(), 5);
  game.tick();
  assertEquals(game.world.countFood(), 6);
});

Deno.test("the same seed sets up the same world", () => {
  const a = new Game(smallConfig()).world.getCreatures().map((c) => [c.row, c.col]);
  const b = new Game(smallConfig()).world.getCreatures().map((c) => [c.row, c.col]);
  assertEquals(a, b);
});
