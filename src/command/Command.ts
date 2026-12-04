// COMMAND: each thing the player can do is an object - a Command - with an execute() method. The keyboard code
// (InputHandler) doesn't move creatures or grow food itself: it just picks the right command for the key and
// runs it. Because a command is an object, it can be kept: CommandHistory keeps the ones that can be undone,
// and undo() runs them backwards.
//
//   Invoker:  InputHandler (picks the command) and CommandHistory (runs, remembers and undoes it)
//   Command:  this interface
//   Concrete: MoveCommand, SelectCreatureCommand, SpawnCreatureCommand, AddFoodCommand, ...
//   Receiver: the Game / World / SimulationConfig / Display that the command acts on

export interface Command {
  /** What it does, in words - shown in the event log, e.g. "spawn a rabbit". */
  readonly description: string;
  /** Does it. Returns false if there was nothing to do (e.g. a move into a wall), so it isn't remembered. */
  execute(): boolean;
  /** Undoes it. Commands that can't be undone (e.g. pause) leave this out. Returns false if it can't any more. */
  undo?(): boolean;
}
