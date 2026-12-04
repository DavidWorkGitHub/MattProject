// Tests for src/Game.ts - setting up the world.

import { assertEquals } from "@std/assert";
import { SimulationConfig } from "../src/config/SimulationConfig.ts";
import { Game } from "../src/Game.ts";

function smallConfig(): SimulationConfig {
  SimulationConfig.resetForTests();
  const config = SimulationConfig.getInstance();
  config.setSeed(1);
  config.startAnts = 2;
  config.startRabbits = 1;
  config.startSnakes = 1;
  config.startFood = 5;
  return config;
}

Deno.test("the game starts with the configured creatures and food", () => {
  const game = new Game(smallConfig());
  const names = game.world.getCreatures().map((c) => c.species.name).sort();
  assertEquals(names, ["ant", "ant", "rabbit", "snake"]);
  assertEquals(game.world.countFood(), 5);
});

Deno.test("the first creature is selected to start with", () => {
  const game = new Game(smallConfig());
  assertEquals(game.world.getSelected(), game.world.getCreatures()[0]);
});

Deno.test("the same seed sets up the same world", () => {
  const a = new Game(smallConfig()).world.getCreatures().map((c) => [c.row, c.col]);
  const b = new Game(smallConfig()).world.getCreatures().map((c) => [c.row, c.col]);
  assertEquals(a, b);
});
