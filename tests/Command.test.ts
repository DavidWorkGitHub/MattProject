// Tests for src/command/ - the COMMAND pattern: running, remembering and undoing what the player does.

import { assertEquals, assertInstanceOf } from "@std/assert";
import { SimulationConfig } from "../src/config/SimulationConfig.ts";
import { Game } from "../src/Game.ts";
import { Food } from "../src/model/Food.ts";
import { AddFoodCommand } from "../src/command/AddFoodCommand.ts";
import { CommandHistory } from "../src/command/CommandHistory.ts";
import { InputHandler } from "../src/command/InputHandler.ts";
import { MoveCommand } from "../src/command/MoveCommand.ts";
import { SelectCreatureCommand } from "../src/command/SelectCreatureCommand.ts";
import { SpawnCreatureCommand } from "../src/command/SpawnCreatureCommand.ts";
import { PlayerControlledState } from "../src/state/PlayerControlledState.ts";
import { WanderingState } from "../src/state/WanderingState.ts";
import { DeadState } from "../src/state/DeadState.ts";
import { RIGHT } from "../src/strategy/MovementStrategy.ts";
import { makeCreature } from "./helpers.ts";

/** A game with no creatures or food to start with, so a test can put exactly what it wants in it. */
function emptyGame(): Game {
  SimulationConfig.resetForTests();
  const config = SimulationConfig.getInstance();
  config.setSeed(3);
  config.startAnts = 0;
  config.startRabbits = 0;
  config.startSnakes = 0;
  config.startLizards = 0;
  config.startFood = 0;
  return new Game(config);
}

Deno.test("selecting a creature puts it under player control; letting go sets it free", () => {
  const game = emptyGame();
  const ant = makeCreature("ant", 2, 2);
  game.world.addCreature(ant);
  new SelectCreatureCommand(game, ant).execute();
  assertEquals(game.world.getSelected(), ant);
  assertInstanceOf(ant.getState(), PlayerControlledState);
  new SelectCreatureCommand(game, null).execute();
  assertInstanceOf(ant.getState(), WanderingState);
});

Deno.test("a move command moves the selected creature, and undo moves it back", () => {
  const game = emptyGame();
  const ant = makeCreature("ant", 2, 2);
  game.world.addCreature(ant);
  game.selectCreature(ant);
  const move = new MoveCommand(game, RIGHT, "right");
  assertEquals(move.execute(), true);
  assertEquals([ant.row, ant.col], [2, 3]);
  assertEquals(move.undo(), true);
  assertEquals([ant.row, ant.col], [2, 2]);
});

Deno.test("undoing a move that ate food puts the food back, and the hunger", () => {
  const game = emptyGame();
  const ant = makeCreature("ant", 2, 2);
  game.world.addCreature(ant);
  game.selectCreature(ant);
  game.world.addFood(new Food("carrot.png"), 2, 3);
  ant.hunger = 80;
  const move = new MoveCommand(game, RIGHT, "right");
  move.execute();
  assertEquals(ant.hunger, 20);
  move.undo();
  assertInstanceOf(game.world.getSquare(2, 3), Food);
  assertEquals(ant.hunger, 80);
});

Deno.test("a move does nothing for a creature the player doesn't control", () => {
  const game = emptyGame();
  const ant = makeCreature("ant", 2, 2);
  game.world.addCreature(ant);
  assertEquals(new MoveCommand(game, RIGHT, "right").execute(), false);
});

Deno.test("spawn and add-food commands can be undone", () => {
  const game = emptyGame();
  const spawn = new SpawnCreatureCommand(game, "rabbit");
  spawn.execute();
  assertEquals(game.world.getCreatures().length, 1);
  spawn.undo();
  assertEquals(game.world.getCreatures().length, 0);

  const food = new AddFoodCommand(game);
  food.execute();
  assertEquals(game.world.countFood(), 1);
  food.undo();
  assertEquals(game.world.countFood(), 0);
});

Deno.test("the history only remembers commands that did something and can be undone", () => {
  const game = emptyGame();
  const history = new CommandHistory();
  history.run(new MoveCommand(game, RIGHT, "right")); // nothing selected: did nothing
  history.run(new SpawnCreatureCommand(game, "ant"));
  assertEquals(history.size(), 1);
  assertEquals(history.undo(), true);
  assertEquals(history.undo(), false);
});

Deno.test("undo works backwards through several commands", () => {
  const game = emptyGame();
  const input = new InputHandler(game);
  input.handleKey("a");
  input.handleKey("r");
  input.handleKey("1"); // take control of the ant
  input.handleKey("u");
  assertEquals(game.world.getSelected(), null);
  input.handleKey("u");
  assertEquals(game.world.getCreatures().map((c) => c.species.name), ["ant"]);
});

Deno.test("the input handler maps keys to commands, and ignores keys it doesn't know", () => {
  const game = emptyGame();
  const input = new InputHandler(game);
  assertEquals(input.handleKey(" "), true);
  assertEquals(game.paused, true);
  assertEquals(input.handleKey("Q"), false);
  input.handleKey("Tab");
  assertEquals(game.world.getSelected(), null); // nobody to select
});

Deno.test("describe() lists every control, for the page", () => {
  const labels = new InputHandler(emptyGame()).describe().map((b) => b.label);
  assertEquals(labels.includes("add a snake"), true);
  assertEquals(labels.includes("undo the last move / add / selection"), true);
});

Deno.test("undo skips a command that can no longer be undone, and undoes the one before", () => {
  const game = emptyGame();
  const history = new CommandHistory();
  const spawnA = new SpawnCreatureCommand(game, "ant");
  const spawnB = new SpawnCreatureCommand(game, "rabbit");
  history.run(spawnA);
  history.run(spawnB);
  const rabbit = game.world.getCreatures()[1];
  game.world.removeCreature(rabbit); // e.g. it died, so "add a rabbit" can't be undone any more
  assertEquals(history.undo(), true); // skipped the rabbit, undid the ant
  assertEquals(game.world.getCreatures().length, 0);
});

Deno.test("speed keys change the shared SimulationConfig", () => {
  const game = emptyGame();
  const input = new InputHandler(game);
  const before = game.config.framesPerTick;
  input.handleKey("-");
  assertEquals(game.config.framesPerTick > before, true);
  assertEquals(SimulationConfig.getInstance().framesPerTick, game.config.framesPerTick);
});

Deno.test("clicking a creature takes control of it; clicking an empty square does nothing; undo works", () => {
  const game = emptyGame();
  const input = new InputHandler(game);
  const ant = makeCreature("ant", 4, 4);
  game.world.addCreature(ant);
  assertEquals(input.handleClick(0, 0), false);
  assertEquals(input.handleClick(4, 4), true);
  assertEquals(game.world.getSelected(), ant);
  input.handleKey("u");
  assertEquals(game.world.getSelected(), null);
  assertEquals(input.handleClick(-1, 99), false);
});

Deno.test("undoing a selection does not bring back a creature that has died since", () => {
  const game = emptyGame();
  const ant = makeCreature("ant", 2, 2);
  const rabbit = makeCreature("rabbit", 5, 5);
  game.world.addCreature(ant);
  game.world.addCreature(rabbit);
  game.selectCreature(ant);
  const command = new SelectCreatureCommand(game, rabbit);
  command.execute();
  ant.setState(new DeadState("starved")); // still on the grid, lying still
  assertEquals(command.undo(), false);
  assertInstanceOf(ant.getState(), DeadState);
  assertEquals(game.world.getSelected(), rabbit);
});
