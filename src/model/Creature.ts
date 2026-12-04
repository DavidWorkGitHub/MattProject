// A creature that lives on the grid. It knows its name, its species, where it is, and how hungry it is.

import type { Species } from "../factory/Species.ts";
import type { MovementStrategy } from "../strategy/MovementStrategy.ts";
import { Food } from "./Food.ts";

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

  constructor(name: string, species: Species, row: number, col: number, strategies: CreatureStrategies) {
    this.name = name;
    this.species = species;
    this.row = row;
    this.col = col;
    this.strategies = strategies;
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
