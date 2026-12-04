// Tests for src/memento/ - the MEMENTO pattern: saving a snapshot of the whole simulation and going back to it.

import { assert, assertEquals, assertInstanceOf } from "@std/assert";
import { SimulationConfig } from "../src/config/SimulationConfig.ts";
import { Game } from "../src/Game.ts";
import { InputHandler } from "../src/command/InputHandler.ts";
import { RestoreSnapshotCommand, SaveSnapshotCommand } from "../src/command/SnapshotCommands.ts";
import { SnapshotHistory } from "../src/memento/SnapshotHistory.ts";
import { HungryState } from "../src/state/HungryState.ts";
import { SleepingState } from "../src/state/SleepingState.ts";
import { WanderingState } from "../src/state/WanderingState.ts";
import { CountingObserver } from "./CountingObserver.ts";

function newGame(): Game {
  SimulationConfig.resetForTests();
  const config = SimulationConfig.getInstance();
  config.setSeed(11);
  return new Game(config);
}

/** Where everything is, as text - to compare two moments of a game. */
function picture(game: Game): string {
  return game.world.grid.map((row) =>
    row.map((square) => square === null ? "." : "species" in square ? square.name : "food").join(",")
  ).join("\n");
}

Deno.test("a memento records every creature, carrot and the tick", () => {
  const game = newGame();
  for (let i = 0; i < 5; i++) game.tick();
  const memento = game.createMemento();
  assertEquals(memento.tick, 5);
  assertEquals(memento.creatures.length, game.world.getCreatures().length);
  assertEquals(memento.food.length, game.world.countFood());
  assertEquals(memento.description, `tick 5: ${memento.creatures.length} creatures, ${memento.food.length} carrots`);
});

Deno.test("restore() puts the world back exactly as it was", () => {
  const game = newGame();
  for (let i = 0; i < 10; i++) game.tick();
  const before = picture(game);
  const hungers = game.world.getCreatures().map((c) => c.hunger);
  const memento = game.createMemento();

  for (let i = 0; i < 30; i++) game.tick();
  assert(picture(game) !== before);

  game.restore(memento);
  assertEquals(picture(game), before);
  assertEquals(game.world.getCreatures().map((c) => c.hunger), hungers);
  assertEquals(game.getTickCount(), 10);
});

Deno.test("a memento is not changed by the simulation running on", () => {
  const game = newGame();
  const creature = game.world.getCreatures()[0];
  creature.setState(new SleepingState(5));
  const memento = game.createMemento();
  for (let i = 0; i < 20; i++) game.tick();
  // the saved state is a clone, so it still has all 5 ticks of sleep left
  const restored = new Game(SimulationConfig.getInstance());
  restored.restore(memento);
  const copy = restored.world.getCreatures()[0];
  assertInstanceOf(copy.getState(), SleepingState);
  assert(copy.getState() !== creature.getState());
});

Deno.test("the same memento can be restored more than once", () => {
  const game = newGame();
  const memento = game.createMemento();
  const start = picture(game);
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 15; i++) game.tick();
    game.restore(memento);
    assertEquals(picture(game), start);
  }
});

Deno.test("restore() keeps the player's selection and the creatures' states", () => {
  const game = newGame();
  const [first, second] = game.world.getCreatures();
  game.selectCreature(first);
  second.setState(new HungryState());
  const memento = game.createMemento();
  game.selectCreature(null);
  second.setState(new WanderingState());

  game.restore(memento);
  assertEquals(game.world.getSelected()?.name, first.name);
  assertEquals(game.world.getCreatures()[1].getState().name, "hungry");
});

Deno.test("restore() redraws just once", () => {
  const game = newGame();
  const memento = game.createMemento();
  const observer = new CountingObserver();
  game.world.attach(observer);
  game.restore(memento);
  assertEquals(observer.count, 1);
});

Deno.test("the caretaker keeps the newest snapshots, up to its limit", () => {
  const game = newGame();
  const snapshots = new SnapshotHistory(2);
  assertEquals(snapshots.latest(), null);
  const a = game.createMemento();
  game.tick();
  const b = game.createMemento();
  game.tick();
  const c = game.createMemento();
  snapshots.save(a);
  snapshots.save(b);
  snapshots.save(c);
  assertEquals(snapshots.size(), 2);
  assertEquals(snapshots.latest(), c);
});

Deno.test("going back to a snapshot can be undone (Command + Memento)", () => {
  const game = newGame();
  const snapshots = new SnapshotHistory();
  new SaveSnapshotCommand(game, snapshots).execute();
  const saved = picture(game);
  for (let i = 0; i < 20; i++) game.tick();
  const later = picture(game);

  const restore = new RestoreSnapshotCommand(game, snapshots);
  assertEquals(restore.execute(), true);
  assertEquals(picture(game), saved);
  restore.undo();
  assertEquals(picture(game), later);
});

Deno.test("going back with no snapshot saved does nothing", () => {
  const game = newGame();
  assertEquals(new RestoreSnapshotCommand(game, new SnapshotHistory()).execute(), false);
});

Deno.test("K saves and O goes back, through the key bindings", () => {
  const game = newGame();
  const input = new InputHandler(game);
  input.handleKey("k");
  const saved = picture(game);
  for (let i = 0; i < 20; i++) game.tick();
  input.handleKey("o");
  assertEquals(picture(game), saved);
  assertEquals(input.snapshots.size(), 1);
});

Deno.test("names carry on from the right number after a restore", () => {
  const game = newGame();
  const memento = game.createMemento();
  game.factory.spawn("rabbit", game.world);
  game.factory.spawn("rabbit", game.world);
  game.restore(memento);
  const next = game.factory.spawn("rabbit", game.world);
  assertEquals(next?.name, `rabbit ${SimulationConfig.getInstance().startRabbits + 1}`);
});
