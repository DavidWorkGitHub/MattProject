// SINGLETON: the settings for the whole simulation - how fast it runs, how much food grows back, how many
// creatures there are at the start, and the random number generator everything shares.
//
// There must be exactly ONE set of settings: the game loop, the Game, the CreatureFactory and the keyboard
// commands that change the speed all read and write the same object. The constructor is private, so the only
// way to get it is SimulationConfig.getInstance(), which creates it the first time and returns the same one
// after that.
//
// Settings can be changed from the page's address (the query string), e.g.
//   dist/index.html?seed=42&rabbits=4&lizards=1&snakes=2&speed=8
// - see applyQueryString().

import { RandomSource, SeededRandom } from "../model/Random.ts";

export class SimulationConfig {
  private static instance: SimulationConfig | null = null;

  /** The browser draws about 60 frames a second; the simulation takes one step ("tick") every this many. */
  public framesPerTick = 12;
  /** A new piece of food grows every this many ticks (0 = never)... */
  public foodRegrowEvery = 8;
  /** ...as long as there are fewer than this many on the grid. */
  public maxFood = 15;

  /** How many of each creature, and food, there are at the start. */
  public startAnts = 3;
  public startRabbits = 3;
  public startLizards = 2;
  public startSnakes = 1;
  public startFood = 8;

  /** The seed for the random number generator. The same seed gives the same simulation every time. */
  public seed: number = Date.now() % 100000;
  private random: RandomSource;

  private constructor() {
    this.random = new SeededRandom(this.seed);
  }

  /** The one and only SimulationConfig - created the first time it is asked for. */
  public static getInstance(): SimulationConfig {
    if (SimulationConfig.instance === null) {
      SimulationConfig.instance = new SimulationConfig();
    }
    return SimulationConfig.instance;
  }

  /** Throws the instance away, so the next getInstance() starts from the defaults. For the tests only. */
  public static resetForTests(): void {
    SimulationConfig.instance = null;
  }

  /** The random number generator the whole simulation shares. */
  public getRandom(): RandomSource {
    return this.random;
  }

  /** Changes the seed, and restarts the random numbers from it. */
  public setSeed(seed: number): void {
    this.seed = seed;
    this.random = new SeededRandom(seed);
  }

  /** Uses another source of random numbers (e.g. a predictable one in a test). */
  public setRandom(random: RandomSource): void {
    this.random = random;
  }

  /**
   * Reads settings from a query string such as "?seed=42&rabbits=4&speed=8". Unknown names, and values that
   * are not whole numbers of 0 or more, are ignored.
   *
   * | name     | setting          |
   * |----------|------------------|
   * | seed     | seed             |
   * | speed    | framesPerTick    |
   * | ants     | startAnts        |
   * | rabbits  | startRabbits     |
   * | lizards  | startLizards     |
   * | snakes   | startSnakes      |
   * | food     | startFood        |
   * | regrow   | foodRegrowEvery  |
   * | maxfood  | maxFood          |
   */
  public applyQueryString(query: string): void {
    const params = new URLSearchParams(query);
    const read = (name: string): number | null => {
      const text = params.get(name);
      if (text === null || !/^\d+$/.test(text)) return null;
      return Number(text);
    };

    const seed = read("seed");
    if (seed !== null) this.setSeed(seed);
    const speed = read("speed");
    if (speed !== null && speed > 0) this.framesPerTick = speed;
    this.startAnts = read("ants") ?? this.startAnts;
    this.startRabbits = read("rabbits") ?? this.startRabbits;
    this.startLizards = read("lizards") ?? this.startLizards;
    this.startSnakes = read("snakes") ?? this.startSnakes;
    this.startFood = read("food") ?? this.startFood;
    this.foodRegrowEvery = read("regrow") ?? this.foodRegrowEvery;
    this.maxFood = read("maxfood") ?? this.maxFood;
  }

  /** Runs the simulation faster: fewer frames between ticks (at least 1). */
  public speedUp(): void {
    this.framesPerTick = Math.max(1, Math.round(this.framesPerTick / 1.5));
  }

  /** Runs the simulation slower: more frames between ticks (at most 120 - two seconds a tick). */
  public slowDown(): void {
    this.framesPerTick = Math.min(120, Math.round(this.framesPerTick * 1.5) + 1);
  }
}
