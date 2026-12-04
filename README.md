# Artificial Life: Design Patterns in TypeScript

A small artificial-life simulation on a 20 x 12 grid. Ants, rabbits, lizards and snakes wander about, get
hungry, look for food, eat, sleep, run away from predators and starve. Carrots grow back over time. You can
take control of any creature and move it yourself, add creatures and food, pause, step and undo.

The project adapts and extends Dr Matt Smith's starter project
[`artificial_life_OO_TS`](https://github.com/dr-matt-smith/artificial_life_OO_TS) (its `ex4-observer-pattern`
folder, which already had MVC and the Observer pattern). It has been extended to illustrate **ten design
patterns**, each in its own folder of `src/`.

![screenshot](README_images/screenshot.png)

---

## Contents

1. [Design patterns at a glance](#1-design-patterns-at-a-glance)
2. [The design patterns in detail](#2-the-design-patterns-in-detail)
   - [MVC](#21-model-view-controller-mvc)
   - [Observer](#22-observer)
   - [Publish / Subscribe (event bus)](#23-publish--subscribe-event-bus)
   - [Singleton](#24-singleton)
   - [Factory](#25-factory)
   - [Strategy](#26-strategy)
   - [State](#27-state)
   - [Template Method](#28-template-method)
   - [Command](#29-command)
   - [Decorator](#210-decorator)
   - [Memento](#211-memento)
3. [How the patterns work together](#3-how-the-patterns-work-together)
4. [How to configure and run the system](#4-how-to-configure-and-run-the-system)
5. [User controls](#5-user-controls)
6. [Tests](#6-tests)
7. [Project files](#7-project-files)
8. [Commit history](#8-commit-history)

---

## 1. Design patterns at a glance

| Pattern | Type (GoF) | Where it is (`src/`) | What it does in this project |
|---|---|---|---|
| **MVC** | architectural | `model/World.ts`, `view/Display.ts`, `Game.ts` | keeps the simulation rules, the drawing and the control apart |
| **Observer** | behavioural | `observer/Subject.ts`, `observer/Observer.ts`, `World`, `Display` | the Display redraws whenever the World changes |
| **Publish / Subscribe** | behavioural (Observer variant) | `observer/EventBus.ts`, `model/WorldEvents.ts`, `view/EventLog.ts`, `view/PopulationCounter.ts` | named events ("creatureAte", "stateChanged", ...) feed the event log and the population counts |
| **Singleton** | creational | `config/SimulationConfig.ts` | one shared set of settings and one shared random number generator |
| **Factory** | creational | `factory/CreatureFactory.ts`, `factory/Species.ts` | the only place creatures are built, by species name |
| **Strategy** | behavioural | `strategy/*.ts` | swappable ways of moving: random walk, patrol, seek food, flee |
| **State** | behavioural | `state/*.ts`, `model/Creature.ts` | wandering, hungry, eating, sleeping, fleeing, player controlled, dead |
| **Template Method** | behavioural | `state/LivingState.ts` (`update()`) | the fixed outline of a tick that every living state fills in |
| **Command** | behavioural | `command/*.ts` | every key press becomes a command object, and moves, additions and selections can be undone |
| **Decorator** | structural | `view/render/*.ts` | each grid square is drawn by a stack of renderers that can be switched on and off |
| **Memento** | behavioural | `memento/*.ts`, `Game.createMemento()` / `Game.restore()` | save a snapshot of the whole simulation and go back to it later |

MVC and Observer came with the starter project. They are kept, and extended (the Display now observes a much
richer World, and `World.batch()` was added so it redraws once per tick). All the other patterns are new.

---

## 2. The design patterns in detail

### 2.1 Model View Controller (MVC)

*From the starter project, kept and extended.*

| Role | Class | Responsibility |
|---|---|---|
| Model | `World` (`src/model/World.ts`), plus `Creature`, `Food` | the grid and its rules. There is no DOM in the model, so it can be tested with Deno. |
| View | `Display` (`src/view/Display.ts`) | the only class that touches the web page |
| Controller | `Game` (`src/Game.ts`), with the `InputHandler` (`src/command/InputHandler.ts`) | sets up the world, runs the simulation (`Game.tick()`) and turns key presses into changes |

`src/main.ts` wires them together and runs the game loop.

```mermaid
classDiagram
    direction LR
    class World {
        <<Model>>
        +grid
        +moveCreature()
        +addCreature()
    }
    class Display {
        <<View>>
        +render()
        +update(subject)
    }
    class Game {
        <<Controller>>
        +tick()
        +selectCreature()
    }
    class InputHandler {
        <<Controller>>
        +handleKey(key)
    }
    Game --> World : changes
    InputHandler --> Game : commands act on
    Display --> World : reads
    World ..> Display : notifies (Observer)
```

### 2.2 Observer

*From the starter project, kept and extended.*

The `Display` is told every time the `World` changes, so nobody has to poll for changes.

| GoF role | Class / method |
|---|---|
| Subject | `Subject` (`src/observer/Subject.ts`). This abstract class has `attach()`, `detach()` and `notify()`. |
| Observer | `Observer` (`src/observer/Observer.ts`). This interface has `update(subject)`. |
| ConcreteSubject | `World`. Every change (`addCreature()`, `moveCreature()`, `removeCreature()`, `selectCreature()`, ...) calls `notify()`. |
| ConcreteObserver | `Display`. Its `update()` calls `render()`. |

```mermaid
classDiagram
    class Subject {
        <<abstract>>
        -observers Observer[]
        +attach(observer) void
        +detach(observer) void
        #notify() void
    }
    class Observer {
        <<interface>>
        +update(subject) void
    }
    class World {
        -batchDepth number
        +batch(work) void
        +markChanged() void
        #notify() void
    }
    class Display {
        +update(subject) void
        +render() void
    }
    Subject <|-- World
    Observer <|.. Display
    Subject o-- "*" Observer : observers
    Display --> World : reads the grid
```

**Extension: batching notifications.** Once creatures started moving on their own, one tick could move ten
creatures and so cause ten redraws. `World.batch(work)` overrides `notify()` so that, inside a batch, changes
are only *counted*. The observers are then notified **once** when the batch ends. `Game.tick()` runs every
creature inside one batch. You can see this on the page: the `render() calls` counter goes up by one per tick,
however many creatures moved.

```mermaid
sequenceDiagram
    participant Main as main.ts game loop
    participant Game
    participant World
    participant Display
    Main->>Game: tick()
    Game->>World: batch(...)
    loop every creature
        Game->>World: creature.update() calls moveCreature()
        World-->>World: notify() is deferred (inside a batch)
    end
    World->>Display: update(world), once
    Display->>Display: render()
```

### 2.3 Publish / Subscribe (event bus)

The classic Observer can only say "I changed". The **event bus** says *what* happened, on a named **topic**,
with the details (the payload). Subscribers listen only to the topics they care about. Publishers and
subscribers never refer to each other, only to the bus.

- `EventBus<Events>` (`src/observer/EventBus.ts`) provides `subscribe(topic, handler)`, which returns an
  unsubscribe function, and `publish(topic, payload)`. The topics and their payload types are a type
  parameter, so TypeScript checks every `publish()` and every handler.
- `WorldEvents` (`src/model/WorldEvents.ts`) lists the topics: `creatureAdded`, `creatureRemoved`,
  `creatureAte`, `stateChanged` and `message`.
- **Publisher:** `World.events`. `addCreature()`, `removeCreature()` and `moveCreature()` publish events.
  `addCreature()` also hooks `Creature.onStateChange()`, so that every `Creature.setState()` is published as
  `stateChanged`. `CommandHistory` and `InputHandler` publish `message`.
- **Subscribers:**
  - `EventLog` (`src/view/EventLog.ts`) keeps the latest events as sentences for the "What happened" panel.
  - `PopulationCounter` (`src/view/PopulationCounter.ts`) counts each species from `creatureAdded` and
    `creatureRemoved` alone, without ever looking at the grid.

```mermaid
classDiagram
    class EventBus~Events~ {
        -handlers Map
        +subscribe(topic, handler) unsubscribe
        +publish(topic, payload) void
    }
    class WorldEvents {
        <<type>>
        creatureAdded
        creatureRemoved
        creatureAte
        stateChanged
        message
    }
    class World {
        +events EventBus~WorldEvents~
    }
    class EventLog {
        +getEntries() string[]
    }
    class PopulationCounter {
        +count(species) number
        +summary() string
    }
    class CommandHistory
    World *-- EventBus : publishes on
    EventBus ..> WorldEvents : topics
    CommandHistory ..> EventBus : publishes message
    EventLog ..> EventBus : subscribes
    PopulationCounter ..> EventBus : subscribes
```

### 2.4 Singleton

`SimulationConfig` (`src/config/SimulationConfig.ts`) holds the settings for the whole simulation: speed
(`framesPerTick`), food regrowth (`foodRegrowEvery`, `maxFood`), starting populations, the random seed, and
the **shared random number generator** (`getRandom()`).

- The constructor is `private`. The only way to get the object is the static method
  `SimulationConfig.getInstance()`, which creates it the first time and returns the same object after that.
- There must be exactly one: `main.ts` (the game loop reads `framesPerTick`), `Game`, the states
  (`WanderingState` uses the shared random numbers to decide when to sleep) and `ChangeSpeedCommand` (the
  `+` / `-` keys) all read and write the same object.
- `applyQueryString()` fills it from the page address (see [section 4](#4-how-to-configure-and-run-the-system)).
- `resetForTests()` lets each test start again from the defaults. This addresses the usual weakness of
  Singletons, which is hidden global state in tests. `Game` also accepts the config as a constructor
  parameter, so it doesn't *have to* reach for the global.

```mermaid
classDiagram
    class SimulationConfig {
        -instance$ SimulationConfig
        -random RandomSource
        +framesPerTick number
        +foodRegrowEvery number
        +seed number
        -SimulationConfig()
        +getInstance()$ SimulationConfig
        +resetForTests()$ void
        +getRandom() RandomSource
        +applyQueryString(query) void
        +speedUp() void
        +slowDown() void
    }
```

Related: `RandomSource` / `SeededRandom` (`src/model/Random.ts`). The simulation never calls `Math.random()`,
so a run with the same `?seed=` behaves the same way every time, and tests can pass in a predictable source
(`FixedRandom` in `tests/helpers.ts`).

### 2.5 Factory

`CreatureFactory` (`src/factory/CreatureFactory.ts`) is the **only** place that calls `new Creature(...)`.

- `create(speciesName, row, col)` looks the species up in the `SPECIES` table (`src/factory/Species.ts`). It
  numbers the creature ("rabbit 3"), gives it the right **strategies** (a `PatrolStrategy` for lizards and
  snakes, a `RandomWalkStrategy` for ants and rabbits, plus `SeekStrategy` and `FleeStrategy`) and its
  starting **state** (`WanderingState`).
- `spawn(speciesName, world)` creates a creature in a random empty square and adds it to the world.
- Callers (`Game`'s starting population, and `SpawnCreatureCommand` for the A / R / L / S keys) only say *which
  species*. Building a creature has grown more complicated with each pattern added, but none of the callers
  had to change.
- A species is data (`Species` interface: diet, prey, hunger rates, speed, sleepiness, fear distance, wander
  style). A new kind of creature is one new entry in `SPECIES`.

```mermaid
classDiagram
    class CreatureFactory {
        -random RandomSource
        -made Map~string, number~
        +speciesNames() string[]
        +create(speciesName, row, col) Creature
        +spawn(speciesName, world) Creature
        +rebuild(name, speciesName, row, col, hunger, state) Creature
    }
    class Species {
        <<interface>>
        +name string
        +diet string
        +prey string[]
        +hungryAt number
        +moveEvery number
        +wander string
    }
    class Creature
    class Game
    class SpawnCreatureCommand
    CreatureFactory ..> Species : looks up in SPECIES
    CreatureFactory ..> Creature : creates
    CreatureFactory ..> MovementStrategy : creates
    CreatureFactory ..> WanderingState : creates
    Game --> CreatureFactory : starting population
    SpawnCreatureCommand --> CreatureFactory : A / R / L / S keys
```

The food chain defined in `SPECIES`:

```mermaid
flowchart LR
    carrot((carrot)) --> ant
    carrot --> rabbit
    ant --> lizard
    rabbit --> snake
    lizard --> snake
```

(An arrow means "is eaten by".)

### 2.6 Strategy

A `MovementStrategy` (`src/strategy/MovementStrategy.ts`) is one way of choosing the next step:
`nextStep(creature, world): Step | null`. Each creature holds a set of strategies
(`Creature.strategies: { wander, seekFood, flee }`), and its state asks the right one where to go, without
knowing how it decides.

| ConcreteStrategy | File | Behaviour |
|---|---|---|
| `RandomWalkStrategy` | `src/strategy/RandomWalkStrategy.ts` | rests now and then, otherwise steps in a random free direction |
| `PatrolStrategy` | `src/strategy/PatrolStrategy.ts` | goes in a straight line and only turns when blocked. It remembers its heading, so each creature gets its own instance. |
| `SeekStrategy` | `src/strategy/SeekStrategy.ts` | heads for the nearest target. `SeekStrategy.food()` targets whatever the creature eats: carrots for plant eaters, prey for meat eaters. |
| `FleeStrategy` | `src/strategy/FleeStrategy.ts` | takes the step that ends furthest from the nearest predator |

Strategies are swapped **at run time**: a rabbit moves with `wander`, switches to `seekFood` when it becomes
hungry, and to `flee` when a snake comes near. Each strategy needs a `RandomSource` (where it uses one) passed
into its constructor, so it can be tested on its own (`tests/Strategy.test.ts`).

```mermaid
classDiagram
    class MovementStrategy {
        <<interface>>
        +name string
        +nextStep(creature, world) Step
    }
    MovementStrategy <|.. RandomWalkStrategy
    MovementStrategy <|.. PatrolStrategy
    MovementStrategy <|.. SeekStrategy
    MovementStrategy <|.. FleeStrategy
    Creature o-- "3" MovementStrategy : strategies
```

### 2.7 State

What a creature does on each tick depends on its **state**. `Creature` (`src/model/Creature.ts`) is the
**Context**: it holds `state: CreatureState`, and `Creature.update(world)` simply calls
`state.update(this, world)`. Each state class does only its own behaviour and decides for itself when to
switch, by calling `creature.setState(new ...)`. There is no big `if (state === "hungry") ...` anywhere.

| GoF role | Class |
|---|---|
| Context | `Creature`: `getState()`, `setState()`, `update()` |
| State | `CreatureState` interface (`src/state/CreatureState.ts`): `name`, `badge`, `update(creature, world)` |
| ConcreteStates | `WanderingState`, `HungryState`, `EatingState`, `SleepingState`, `FleeingState`, `PlayerControlledState`, `DeadState` |

```mermaid
classDiagram
    class Creature {
        -state CreatureState
        +hunger number
        +getState() CreatureState
        +setState(state) void
        +update(world) void
    }
    class CreatureState {
        <<interface>>
        +name string
        +badge string
        +update(creature, world) void
        +clone() CreatureState
    }
    class LivingState {
        <<abstract>>
    }
    Creature o-- CreatureState : current state
    CreatureState <|.. LivingState
    CreatureState <|.. EatingState
    CreatureState <|.. DeadState
    LivingState <|-- WanderingState
    LivingState <|-- HungryState
    LivingState <|-- SleepingState
    LivingState <|-- FleeingState
    LivingState <|-- PlayerControlledState
```

```mermaid
stateDiagram-v2
    [*] --> Wandering
    Wandering --> Hungry : hunger >= hungryAt
    Wandering --> Sleeping : random < sleepChance
    Wandering --> Eating : stepped onto food / prey
    Hungry --> Eating : reached food / prey
    Eating --> Wandering : meal finished
    Sleeping --> Wandering : rested
    Wandering --> Fleeing : predator within fearDistance
    Hungry --> Fleeing : predator within fearDistance
    Sleeping --> Fleeing : predator next to it
    Fleeing --> Wandering : safe
    Fleeing --> Hungry : safe, but hungry
    Wandering --> PlayerControlled : player selects it
    PlayerControlled --> Wandering : player lets go (Esc)
    Wandering --> Dead : starved
    Hungry --> Dead : starved
    Fleeing --> Dead : starved
    Sleeping --> Dead : starved
    PlayerControlled --> Dead : starved
    Dead --> [*] : removed after 10 ticks
```

Design decisions:

- **Where the data lives.** `hunger` belongs to the creature, because it carries on from state to state.
  How long is left to sleep or eat belongs to `SleepingState` / `EatingState`, so a new object is created for
  each sleep or meal.
- **Showing the state.** Each state has a one-character `badge` (`?` hungry, `*` eating, `z` sleeping, `!`
  fleeing, `P` player controlled, `x` dead), drawn by the `StateBadgeDecorator`. The status line shows the
  state of the creature you control.
- **Player control is just another state.** `PlayerControlledState` does nothing on its own, and
  `MoveCommand` only moves a creature in that state. Selecting and letting go is done by `Game.selectCreature()`.

### 2.8 Template Method

`LivingState` (`src/state/LivingState.ts`) is the abstract base of the states a living creature can be in
(Wandering, Hungry, Sleeping, Fleeing, PlayerControlled). Its `update()` is the **template method**, the
fixed outline of every tick:

```ts
public update(creature: Creature, world: World): void {      // the template method
  creature.hunger += this.hungerPerTick(creature);           // 1. hook (Sleeping and PlayerControlled: half)
  if (creature.hunger >= creature.species.starveAt) {        // 2. fixed: the same for every state
    creature.setState(new DeadState("starved"));
    return;
  }
  const next = this.nextState(creature, world);              // 3. hook: each state's own transitions
  if (next !== null) { creature.setState(next); return; }
  this.act(creature, world);                                 // 4. abstract: each state's own behaviour
}
```

Subclasses override the **hooks** `hungerPerTick()` and `nextState()` and must implement `act()`. They never
change the order of the steps, so starvation is written once instead of five times. It also provides the
shared helpers `isThreatened()` and `moveUsing(strategy, ...)`, which is where State meets Strategy.

`EatingState` and `DeadState` implement `CreatureState` directly, because they don't follow the outline (a
creature can't starve while eating).

```mermaid
classDiagram
    class LivingState {
        <<abstract>>
        +update(creature, world) void
        #hungerPerTick(creature) number
        #nextState(creature, world) CreatureState
        #act(creature, world)* void
        #isThreatened(creature, world) boolean
        #moveUsing(strategy, creature, world)
    }
    class WanderingState {
        #nextState() CreatureState
        #act() void
    }
    class HungryState {
        #nextState() CreatureState
        #act() void
    }
    class SleepingState {
        -ticksLeft number
        #hungerPerTick() number
        #nextState() CreatureState
        #act() void
    }
    class FleeingState {
        #nextState() CreatureState
        #act() void
    }
    class PlayerControlledState {
        #hungerPerTick() number
        #act() void
    }
    LivingState <|-- WanderingState
    LivingState <|-- HungryState
    LivingState <|-- SleepingState
    LivingState <|-- FleeingState
    LivingState <|-- PlayerControlledState
    note for LivingState "update() is the template method:\n1 hunger += hungerPerTick()\n2 starved? then Dead\n3 nextState()? then switch\n4 otherwise act()"
```

### 2.9 Command

Every action the player can take is an object with `execute()`. Actions that can be undone also have `undo()`.

| GoF role | Class |
|---|---|
| Command | `Command` interface (`src/command/Command.ts`): `description`, `execute(): boolean`, optional `undo(): boolean` |
| ConcreteCommands | `MoveCommand`, `SelectCreatureCommand`, `SpawnCreatureCommand`, `AddFoodCommand`, `RestoreSnapshotCommand` (undoable). `TogglePauseCommand`, `StepCommand`, `ChangeSpeedCommand`, `SaveSnapshotCommand` (not undoable). `ToggleCommand` (undo = toggle again). |
| Invoker | `InputHandler` (`src/command/InputHandler.ts`) maps keys to commands. `CommandHistory` (`src/command/CommandHistory.ts`) runs them and keeps an undo stack. |
| Receivers | `Game`, `World`, `SimulationConfig`, `Display` |

- `InputHandler` holds a **table of key bindings** (`bind(keys, label, makeCommand)`). The page's
  "Controls" list is generated from this table (`InputHandler.describe()` and `Display.showControls()`), so
  it can never be out of date. `main.ts` adds the view's own bindings (B, H) in the same way.
- `CommandHistory.run()` only remembers commands that *did something* and *can be undone*. `undo()` pops the
  newest one. Because the simulation keeps running, an old command may no longer be undoable (for example,
  a creature has moved into the square you came from). Its `undo()` then returns `false`, and the history
  reports that and moves on to the one before.
- `MoveCommand` remembers the `MoveResult` (where the creature came from, and what it ate) and the hunger
  before the move. Undo uses `World.undoMove()` to put the creature back and **restore the eaten carrot (or
  creature)**.

```mermaid
classDiagram
    class Command {
        <<interface>>
        +description string
        +execute() boolean
        +undo() boolean
    }
    class InputHandler {
        -bindings KeyBinding[]
        +bind(keys, label, makeCommand) void
        +describe() list
        +handleKey(key) boolean
    }
    class CommandHistory {
        -done Command[]
        +run(command) boolean
        +undo() boolean
    }
    Command <|.. MoveCommand
    Command <|.. SelectCreatureCommand
    Command <|.. SpawnCreatureCommand
    Command <|.. AddFoodCommand
    Command <|.. TogglePauseCommand
    Command <|.. StepCommand
    Command <|.. ChangeSpeedCommand
    Command <|.. ToggleCommand
    Command <|.. SaveSnapshotCommand
    Command <|.. RestoreSnapshotCommand
    InputHandler --> CommandHistory : runs commands through
    InputHandler ..> Command : creates
    CommandHistory o-- "*" Command : undo stack
    MoveCommand --> World : receiver
    SpawnCreatureCommand --> CreatureFactory : receiver
```

```mermaid
sequenceDiagram
    participant Browser as keydown (main.ts)
    participant Input as InputHandler
    participant History as CommandHistory
    participant Cmd as MoveCommand
    participant World
    Browser->>Input: handleKey("ArrowUp")
    Input->>Cmd: new MoveCommand(game, UP)
    Input->>History: run(cmd)
    History->>Cmd: execute()
    Cmd->>World: moveCreature(...)
    History-->>History: push(cmd)
    Browser->>Input: handleKey("u")
    Input->>History: undo()
    History->>Cmd: undo()
    Cmd->>World: undoMove(...)
```

### 2.10 Decorator

Each square of the grid is drawn by a **stack of renderers**. The basic one draws the picture. Each
decorator *wraps* another renderer: it calls the inner renderer, then adds one extra of its own. Extras can
be combined in any way and switched on and off while the simulation runs. There is no subclass for each
combination, and no `if` for each option inside one big render method.

| GoF role | Class (`src/view/render/`) |
|---|---|
| Component | `SquareRenderer` interface: `render(square, world): CellView` |
| ConcreteComponent | `BasicSquareRenderer`: just the creature or food picture |
| Decorator | `SquareRendererDecorator` (abstract): holds `inner` and passes the call on to it |
| ConcreteDecorators | `SelectionDecorator` (outline), `DeadDecorator` (greyed out), `StateBadgeDecorator` (badge), `HungerBarDecorator` (hunger bar) |

`buildRenderer(options, basic)` (in `Decorators.ts`) builds the stack:

```ts
let renderer: SquareRenderer = basic;
renderer = new SelectionDecorator(renderer);
renderer = new DeadDecorator(renderer);
if (options.badges) renderer = new StateBadgeDecorator(renderer);
if (options.hunger) renderer = new HungerBarDecorator(renderer);
```

`Display.toggleOption()` (the **B** and **H** keys, via a `ToggleCommand`) simply builds a new stack and
redraws. A renderer returns a `CellView` (plain data: CSS classes, inner HTML, tooltip) instead of touching
the DOM, so the decorators are tested without a browser (`tests/Decorator.test.ts`).

```mermaid
classDiagram
    class SquareRenderer {
        <<interface>>
        +render(square, world) CellView
    }
    class SquareRendererDecorator {
        <<abstract>>
        #inner SquareRenderer
        +render(square, world) CellView
    }
    SquareRenderer <|.. BasicSquareRenderer
    SquareRenderer <|.. SquareRendererDecorator
    SquareRendererDecorator o-- SquareRenderer : inner
    SquareRendererDecorator <|-- SelectionDecorator
    SquareRendererDecorator <|-- DeadDecorator
    SquareRendererDecorator <|-- StateBadgeDecorator
    SquareRendererDecorator <|-- HungerBarDecorator
    Display --> SquareRenderer : draws each square with
```

### 2.11 Memento

The Memento pattern captures an object's internal state so it can be put back later, without exposing that
state to anyone else. Here it saves a **snapshot of the whole simulation**: press **K** to save, and **O** to
go back to the latest snapshot.

| GoF role | Class / method |
|---|---|
| Originator | `Game` (`src/Game.ts`). `createMemento()` makes a snapshot and `restore(memento)` goes back to one. |
| Memento | `GameMemento` (`src/memento/GameMemento.ts`) holds the tick, a `CreatureRecord` per creature (name, species, row, col, hunger, state, selected), the carrot positions and the factory's name counters. Everything is `readonly`. |
| Caretaker | `SnapshotHistory` (`src/memento/SnapshotHistory.ts`) keeps up to 10 mementos and hands back the newest (`save()`, `latest()`). It only uses the memento's `description` ("tick 120: 7 creatures, 9 carrots") and never looks inside or changes one. |

Design decisions:

- **The snapshot shares nothing with the live simulation.** Creatures are stored as plain records, not as the
  live `Creature` objects. Each creature's state is copied with the new `CreatureState.clone()` method (each
  state copies its own data, such as `SleepingState`'s ticks left). Without the clone, a sleeping creature's
  saved state would keep counting down as the simulation ran on, and the snapshot would quietly change.
- **The same memento can be restored any number of times.** `restore()` clones each saved state again
  rather than handing over the saved object.
- **`restore()` rebuilds the world** inside one `World.batch()`: it calls `World.clear()`, adds the carrots,
  then has the **Factory** re-make each creature (`CreatureFactory.rebuild()`) with its saved name, place,
  hunger and state. The Display redraws once, and the event bus reports every removal and addition, so
  the population counts stay right.
- **Memento + Command.** Saving and going back are commands (`SaveSnapshotCommand`, `RestoreSnapshotCommand`
  in `src/command/SnapshotCommands.ts`). `RestoreSnapshotCommand.execute()` first takes a memento of
  "just before", so **U** (undo) can take you back to where you were before you pressed **O**.

```mermaid
classDiagram
    class Game {
        <<Originator>>
        +createMemento() GameMemento
        +restore(memento) void
    }
    class GameMemento {
        <<Memento>>
        +tick number
        +creatures CreatureRecord[]
        +food Square[]
        +factoryCounts Map
        +description string
    }
    class CreatureRecord {
        +name string
        +species string
        +row number
        +col number
        +hunger number
        +state CreatureState
        +selected boolean
    }
    class SnapshotHistory {
        <<Caretaker>>
        -snapshots GameMemento[]
        +save(memento) void
        +latest() GameMemento
    }
    class RestoreSnapshotCommand {
        -before GameMemento
        +execute() boolean
        +undo() boolean
    }
    Game ..> GameMemento : creates / reads
    GameMemento *-- "*" CreatureRecord
    SnapshotHistory o-- "*" GameMemento
    SaveSnapshotCommand --> SnapshotHistory : save()
    RestoreSnapshotCommand --> SnapshotHistory : latest()
    RestoreSnapshotCommand --> Game : restore()
```

```mermaid
sequenceDiagram
    actor Player
    participant Cmd as RestoreSnapshotCommand
    participant Caretaker as SnapshotHistory
    participant Game
    Player->>Cmd: O key
    Cmd->>Caretaker: latest()
    Caretaker-->>Cmd: memento
    Cmd->>Game: createMemento() (kept as "before")
    Cmd->>Game: restore(memento)
    Player->>Cmd: U key (undo)
    Cmd->>Game: restore(before)
```

---

## 3. How the patterns work together

```mermaid
classDiagram
    direction LR
    class main_ts {
        game loop
    }
    class Game {
        +tick()
        +selectCreature()
    }
    class World {
        +events EventBus
        +batch()
        +moveCreature()
    }
    class Creature {
        -state CreatureState
        +strategies
        +update()
        +setState()
    }
    main_ts --> SimulationConfig : getInstance() [Singleton]
    main_ts --> Game
    main_ts --> InputHandler
    main_ts --> Display
    InputHandler --> CommandHistory : run(command) [Command]
    Game --> CreatureFactory : spawn() [Factory]
    Game --> World
    Subject <|-- World : [Observer]
    Observer <|.. Display
    World --> EventBus : publish() [Pub/Sub]
    EventBus --> EventLog : subscribed
    EventBus --> PopulationCounter : subscribed
    World o-- Creature
    Creature --> CreatureState : [State]
    LivingState ..|> CreatureState : [Template Method]
    Creature o-- MovementStrategy : [Strategy]
    Display --> SquareRenderer : [Decorator]
    Game ..> GameMemento : createMemento() [Memento]
    InputHandler --> SnapshotHistory : caretaker
```

One tick, start to finish:

1. `main.ts`'s `frame()` runs about 60 times a second. Every `SimulationConfig.getInstance().framesPerTick`
   frames (the **Singleton**) it calls `game.tick()`.
2. `Game.tick()` opens a `World.batch()` (**Observer**, batched) and calls `creature.update()` for each
   creature. Each creature hands the tick to its **State**.
3. Most states are `LivingState`s, so their **Template Method** adds hunger, checks for starvation, asks the
   state whether to switch, and otherwise calls `act()`. `act()` asks one of the creature's **Strategies**
   for a step.
4. The World moves the creature and **publishes** `creatureAte` / `stateChanged` / ... on its event bus. The
   `EventLog` and `PopulationCounter` hear about it.
5. When the batch ends, the World **notifies** the `Display` once. The Display draws every square through its
   **Decorator** stack.
6. Key presses go through the `InputHandler`, which makes a **Command** and runs it through the
   `CommandHistory`. New creatures come from the **Factory**. K and O save and restore a **Memento** of the
   whole simulation.

---

## 4. How to configure and run the system

### Requirements

- [Deno](https://deno.com) 2.x. This is the only dependency: Deno type checks, bundles, tests and lints.
- Any modern web browser. No web server is needed.

### Build and run

From a terminal in the project folder:

```bash
deno task dev      # build, test, then rebuild and retest on every save (Ctrl+C to stop)
# or
deno task build    # build into dist/ and test, once
```

Then open **`dist/index.html`** in a browser (double-click it, or drag it into a browser window). After a
rebuild, refresh the page.

Other tasks (defined in `deno.json`):

| Command | What it does |
|---|---|
| `deno task test` | run the tests once, writing a report to `test_output/index.html` |
| `deno task check` | type check `src/` and `tests/` |
| `deno task lint` | lint `src/` and `tests/` |

**In Celbridge:** open the project folder. `artificial_life.celbridge` is the project file. The console
starts `deno task dev` by itself, and `dist/index.html` opens beside it.

### Configuration (query string)

Settings are read by `SimulationConfig.applyQueryString()` from the page address. Add them after
`index.html`, for example:

```
dist/index.html?seed=42&rabbits=6&snakes=2&speed=6
```

| Parameter | Setting | Default | Meaning |
|---|---|---|---|
| `seed` | `seed` | changes every run | random seed: the same seed gives the same simulation every time |
| `speed` | `framesPerTick` | 12 | frames between ticks: **lower is faster** (60 frames = about 1 second) |
| `ants` | `startAnts` | 3 | ants at the start |
| `rabbits` | `startRabbits` | 3 | rabbits at the start |
| `lizards` | `startLizards` | 2 | lizards at the start |
| `snakes` | `startSnakes` | 1 | snakes at the start |
| `food` | `startFood` | 8 | carrots at the start |
| `regrow` | `foodRegrowEvery` | 8 | a carrot grows back every this many ticks (0 = never) |
| `maxfood` | `maxFood` | 15 | carrots only grow back while there are fewer than this |

Values that are not whole numbers, and names it doesn't know, are ignored. The speed can also be changed
while it runs with the `+` / `-` keys.

### Tuning the species

Each species' behaviour (diet, prey, hunger rates, meal size, speed, sleepiness, how close a predator must be
before it runs, and patrol or random wandering) is plain data in `SPECIES` in `src/factory/Species.ts`. To add
a new species, add an entry there (and a sprite in `public/images/sprites/`). The factory, the states and the
strategies need no changes. To create it with a key, add one `bind(...)` line in `InputHandler`.

---

## 5. User controls

To start with, every creature lives on its own. Take control of one to move it yourself.

| Key | Action | Command class |
|---|---|---|
| **Tab** | take control of the next creature | `SelectCreatureCommand` |
| **1** - **9** | take control of creature 1 - 9 (in the order they were added) | `SelectCreatureCommand` |
| **click** a creature | take control of it | `SelectCreatureCommand` (via `InputHandler.handleClick()`) |
| **Esc** | let go of the creature (it lives on its own again) | `SelectCreatureCommand(null)` |
| **↑ ↓ ← →** | move the creature you control one square. Moving onto food (or prey, for a lizard or snake) eats it. | `MoveCommand` |
| **A** / **R** / **L** / **S** | add an ant / rabbit / lizard / snake in a random empty square | `SpawnCreatureCommand` |
| **F** | add a carrot in a random empty square | `AddFoodCommand` |
| **K** | save a snapshot of the whole simulation | `SaveSnapshotCommand` (Memento) |
| **O** | go back to the latest snapshot (U undoes this) | `RestoreSnapshotCommand` (Memento) |
| **U** | undo the last move, addition, selection, display toggle or snapshot restore (press again to keep going back) | `CommandHistory.undo()` |
| **Space** | pause / carry on | `TogglePauseCommand` |
| **N** | run one tick (useful while paused) | `StepCommand` |
| **+** / **-** | faster / slower | `ChangeSpeedCommand` |
| **B** | show / hide the state badges | `ToggleCommand`, which rebuilds the Decorator stack |
| **H** | show / hide the hunger bars | `ToggleCommand`, which rebuilds the Decorator stack |

The page shows:

- **Status line:** the creature you control, its state and its hunger.
- **Counters:** the tick, frames drawn, `render()` calls (one per tick, thanks to `World.batch()`), the speed,
  and PAUSED when paused.
- **Grid:** hover over a creature to see its name, state and hunger. Badges: `?` hungry, `*` eating, `z`
  sleeping, `!` fleeing, `P` player controlled, `x` dead. The bar under each creature shows how full it is
  (green, then amber, then red).
- **Population:** live counts per species (from the event bus).
- **What happened:** the latest events (from the event bus).
- **Controls:** generated from the key bindings.

---

## 6. Tests

98 tests in `tests/` run with every build (`deno task build`, `deno task dev`, `deno task test`). They cover
every pattern without a browser, because the model, the states, the strategies, the commands, the
decorators and the mementos don't touch the DOM:

| File | Covers |
|---|---|
| `tests/Subject.test.ts` | Observer: attach, notify, detach |
| `tests/World.test.ts` | the grid, movement rules, predators eating prey, `findNearest()`, notifications, batching (including nested batches), `undoMove()`, `clear()` |
| `tests/Game.test.ts` | starting population, one notification per tick (batching), food regrowth |
| `tests/SimulationConfig.test.ts` | Singleton (one instance, reset, query string, speed) and seeded randomness |
| `tests/CreatureFactory.test.ts` | Factory: species, naming, unknown species, spawning |
| `tests/Strategy.test.ts` | each Strategy on its own |
| `tests/State.test.ts` | each State and the transitions between them |
| `tests/EventBus.test.ts` | Publish / Subscribe, and the EventLog and PopulationCounter subscribers |
| `tests/Command.test.ts` | each Command, undo (including restoring eaten food and skipping commands that can no longer be undone), the history, the key bindings, clicking to select |
| `tests/Decorator.test.ts` | each Decorator, stacking them, and `buildRenderer()` |
| `tests/Memento.test.ts` | Memento: snapshots record everything, restore exactly (more than once), aren't changed by the running simulation, keep selection and states, redraw once; the caretaker's limit; undoing a restore; the K / O keys |
| `tests/helpers.ts` | not a test file: `FixedRandom` (predictable random numbers) and `makeCreature()` |
| `tests/CountingObserver.ts` | not a test file: an Observer that counts notifications |

**Continuous integration:** `.github/workflows/test.yml` runs the type check, lint, tests and build on
GitHub Actions for every push and pull request. The result shows as a tick or a cross next to each commit.

---

## 7. Project files

```
src/
  main.ts                    entry point: settings, wiring, key presses, game loop
  Game.ts                    controller: starting population, tick(), selectCreature()
  config/SimulationConfig.ts Singleton
  factory/                   Factory: CreatureFactory, Species (the SPECIES table)
  model/                     World (model + Subject + publisher), Creature (State context), Food,
                             Random (seeded RNG), WorldEvents (event topics)
  observer/                  Subject, Observer (Observer); EventBus (Publish / Subscribe)
  state/                     State: CreatureState, LivingState (Template Method) and the 7 concrete states
  strategy/                  Strategy: MovementStrategy and the 4 concrete strategies
  command/                   Command: Command, CommandHistory, InputHandler and the concrete commands
                             (including SnapshotCommands for the Memento)
  view/                      Display (view + Observer), EventLog, PopulationCounter (subscribers)
  view/render/               Decorator: SquareRenderer, BasicSquareRenderer, SquareRendererDecorator, Decorators
  memento/                   Memento: GameMemento (the snapshot), SnapshotHistory (the caretaker)
public/                      index.html, css/styles.css, images/sprites/ (copied into dist/ by the build)
tests/                       Deno tests (see above)
build.ts, tools/             build and test scripts from the starter project (unchanged)
deno.json, deno.lock         tasks and dependency versions
artificial_life.celbridge, terminal.console, claude.console   Celbridge project files
README_AI_USAGE.md           how generative AI was used in this project
.github/workflows/test.yml   GitHub Actions: check, lint, test and build on every push
```

`dist/` and `test_output/` are made by the build and are not committed.

---

## 8. Commit history

The work was done one step at a time, one commit per step, so the history shows each pattern being added:

1. Import the starter project (`ex4-observer-pattern`)
2. Organise `src/` into folders
3. Singleton (`SimulationConfig`) and seeded randomness
4. Factory (`CreatureFactory`, species, food chain)
5. Strategy (movement strategies)
6. State and Template Method (creatures with a life of their own) and batched notifications
7. A fix for a circular import between the state classes
8. Publish / Subscribe (event bus, event log, population counter)
9. Command (key bindings, undo)
10. Decorator (square renderers)
11. Page layout and styles
12. This README
13. The AI usage notes (`README_AI_USAGE.md`)
14. Memento (save and restore snapshots), with its unit tests
15. A UML class diagram for every pattern
16. The Memento documentation (this README and the AI usage notes)
17. More tests for batching, undo and clearing the world
18. Click a creature to take control of it
19. GitHub Actions workflow for the tests
20. README updates for the above

---

*Starter project © Dr Matt Smith ([artificial_life_OO_TS](https://github.com/dr-matt-smith/artificial_life_OO_TS)).
Generative AI was used in this project: see [README_AI_USAGE.md](README_AI_USAGE.md).*
