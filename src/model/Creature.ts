// A creature that lives on the grid. It knows its name, its species, where it is, and how hungry it is.
// It is also the CONTEXT in the State pattern: it holds its current state, and each tick (update()) it hands
// the work to that state. Changing state changes how it behaves - as if it had changed its class.

import type { Species } from "../factory/Species.ts";
import type { CreatureState } from "../state/CreatureState.ts";
import type { MovementStrategy } from "../strategy/MovementStrategy.ts";
import { Food } from "./Food.ts";
import type { World } from "./World.ts";

/** The ways a creature can move: the CreatureFactory gives each creature its own set. */
export interface CreatureStrategies {
  wander: MovementStrategy;
  seekFood: MovementStrategy;
  flee: MovementStrategy;
}

export class Creature {
  public readonly name: string;
  public readonly species: Species;
  public row: number;
  public col: number;
  public hunger = 0;
  public strategies: CreatureStrategies;
  private state: CreatureState;
  private ticks = 0; // how many ticks it has lived - used to move only every species.moveEvery ticks
  private stateListener: ((creature: Creature, from: CreatureState, to: CreatureState) => void) | null = null;

  constructor(
    name: string,
    species: Species,
    row: number,
    col: number,
    strategies: CreatureStrategies,
    state: CreatureState,
  ) {
    this.name = name;
    this.species = species;
    this.row = row;
    this.col = col;
    this.strategies = strategies;
    this.state = state;
  }

  /** The state it is in now. */
  public getState(): CreatureState {
    return this.state;
  }

  /** Switches to another state (and tells the listener, if there is one). */
  public setState(state: CreatureState): void {
    const from = this.state;
    this.state = state;
    this.stateListener?.(this, from, state);
  }

  /** Something to call every time it changes state (the World uses this to publish an event). */
  public onStateChange(listener: ((creature: Creature, from: CreatureState, to: CreatureState) => void) | null): void {
    this.stateListener = listener;
  }

  /** One tick of the simulation: the current state decides what happens. */
  public update(world: World): void {
    this.ticks++;
    this.state.update(this, world);
  }

  /** True on the ticks when it may take a step (every species.moveEvery ticks). */
  public isReadyToMove(): boolean {
    return this.ticks % this.species.moveEvery === 0;
  }

  public get image(): string {
    return this.species.image;
  }

  /** True if this creature eats what is in that square: food for a plant eater, prey for a meat eater. */
  public canEat(square: Creature | Food | null): boolean {
    if (square instanceof Food) return this.species.diet === "plants";
    if (square instanceof Creature) return this.species.diet === "meat" && this.species.prey.includes(square.species.name);
    return false;
  }

  /** True if the other creature hunts this one. */
  public isThreatenedBy(other: Creature): boolean {
    return other !== this && other.canEat(this);
  }

  /** Eating a meal takes this much hunger away (never below 0). */
  public eatMeal(): void {
    this.hunger = Math.max(0, this.hunger - this.species.mealValue);
  }
}
