// COMMAND (the invoker's memory): runs commands, and remembers the ones that can be undone, newest last, so
// undo() can take back the last one, then the one before, and so on.

import type { Command } from "./Command.ts";

export class CommandHistory {
  private readonly done: Command[] = [];
  private readonly limit: number;
  private readonly report: (text: string) => void;

  /** report: where to say what happened (e.g. the event log). limit: how many commands to remember. */
  constructor(report: (text: string) => void = () => {}, limit = 50) {
    this.report = report;
    this.limit = limit;
  }

  /** Runs the command, and remembers it if it did something and can be undone. */
  public run(command: Command): boolean {
    const did = command.execute();
    if (did && command.undo) {
      this.done.push(command);
      if (this.done.length > this.limit) this.done.shift();
    }
    return did;
  }

  /** Undoes the last command that can still be undone. Returns false if there was nothing to undo. */
  public undo(): boolean {
    while (this.done.length > 0) {
      const command = this.done.pop()!;
      if (command.undo!()) {
        this.report(`undo: ${command.description}`);
        return true;
      }
      this.report(`can't undo "${command.description}" any more`);
    }
    return false;
  }

  /** How many commands could be undone. */
  public size(): number {
    return this.done.length;
  }
}
