// Tests for src/factory/CreatureFactory.ts - the FACTORY.

import { assertEquals, assertThrows } from "@std/assert";
import { CreatureFactory } from "../src/factory/CreatureFactory.ts";
import { SPECIES } from "../src/factory/Species.ts";
import { SeededRandom } from "../src/model/Random.ts";
import { World } from "../src/model/World.ts";

Deno.test("create() makes a creature of the named species, where asked", () => {
  const factory = new CreatureFactory(new SeededRandom(1));
  const rabbit = factory.create("rabbit", 3, 4);
  assertEquals(rabbit.species, SPECIES.rabbit);
  assertEquals([rabbit.row, rabbit.col], [3, 4]);
  assertEquals(rabbit.image, SPECIES.rabbit.image);
});

Deno.test("each creature of a species gets the next number in its name", () => {
  const factory = new CreatureFactory(new SeededRandom(1));
  assertEquals(factory.create("ant", 0, 0).name, "ant 1");
  assertEquals(factory.create("ant", 0, 1).name, "ant 2");
  assertEquals(factory.create("snake", 0, 2).name, "snake 1");
});

Deno.test("create() throws for a species it doesn't know", () => {
  const factory = new CreatureFactory(new SeededRandom(1));
  assertThrows(() => factory.create("dragon", 0, 0));
});

Deno.test("spawn() adds the creature to an empty square of the world", () => {
  const factory = new CreatureFactory(new SeededRandom(1));
  const world = new World();
  const lizard = factory.spawn("lizard", world);
  assertEquals(lizard !== null, true);
  assertEquals(world.getSquare(lizard!.row, lizard!.col), lizard);
});

Deno.test("speciesNames() lists every species", () => {
  const factory = new CreatureFactory(new SeededRandom(1));
  assertEquals(factory.speciesNames(), Object.keys(SPECIES));
});
