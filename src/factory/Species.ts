// The kinds of creature, and what makes each one different. A Species is plain data: the CreatureFactory
// reads it to build a creature. Adding a new kind of creature means adding one entry to SPECIES - none of the
// code that creates creatures (Game, the keyboard commands) has to change.

export interface Species {
  readonly name: string;
  readonly image: string;
  /** "plants": eats the carrots. "meat": eats the creatures named in `prey`. */
  readonly diet: "plants" | "meat";
  readonly prey: readonly string[];
  /** How much hungrier it gets every tick. */
  readonly hungerPerTick: number;
  /** It starts looking for food when hunger reaches this... */
  readonly hungryAt: number;
  /** ...and starves when hunger reaches this. */
  readonly starveAt: number;
  /** How many ticks a meal takes, and how much hunger one meal takes away. */
  readonly eatingTicks: number;
  readonly mealValue: number;
  /** It takes one step every this many ticks: 1 is fastest. */
  readonly moveEvery: number;
  /** The chance, each tick while wandering, that it falls asleep. */
  readonly sleepChance: number;
  /** It runs away from a predator that comes this close (0 = it never runs away). */
  readonly fearDistance: number;
  /** How it wanders: "random" steps, or "patrol" - straight lines, turning only when blocked. */
  readonly wander: "random" | "patrol";
}

export const SPECIES: Readonly<Record<string, Species>> = {
  ant: {
    name: "ant",
    image: "images/sprites/ant.png",
    diet: "plants",
    prey: [],
    hungerPerTick: 1,
    hungryAt: 50,
    starveAt: 160,
    eatingTicks: 3,
    mealValue: 60,
    moveEvery: 2,
    sleepChance: 0,
    fearDistance: 2,
    wander: "random",
  },
  rabbit: {
    name: "rabbit",
    image: "images/sprites/rabbit.png",
    diet: "plants",
    prey: [],
    hungerPerTick: 1,
    hungryAt: 40,
    starveAt: 140,
    eatingTicks: 5,
    mealValue: 50,
    moveEvery: 1,
    sleepChance: 0.02,
    fearDistance: 3,
    wander: "random",
  },
  lizard: {
    name: "lizard",
    image: "images/sprites/lizard.png",
    diet: "meat",
    prey: ["ant"],
    hungerPerTick: 1,
    hungryAt: 60,
    starveAt: 220,
    eatingTicks: 6,
    mealValue: 90,
    moveEvery: 1,
    sleepChance: 0.01,
    fearDistance: 3,
    wander: "patrol",
  },
  snake: {
    name: "snake",
    image: "images/sprites/snake.png",
    diet: "meat",
    prey: ["rabbit", "lizard"],
    hungerPerTick: 1,
    hungryAt: 70,
    starveAt: 300,
    eatingTicks: 10,
    mealValue: 150,
    moveEvery: 1,
    sleepChance: 0.03,
    fearDistance: 0,
    wander: "patrol",
  },
};
