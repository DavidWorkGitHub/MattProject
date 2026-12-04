# How Generative AI Was Used in This Project

This file describes, as accurately as I can, how generative AI was used to produce this project.

## Tool used

- **Claude** (model: Claude Opus 5.5, made by Anthropic), used through **Claude Code**, Anthropic's coding
  agent, running in a cloud environment connected to this GitHub repository.
- Claude Code could read the starter repository, write files, run commands (Deno build, type check, lint and
  tests, and a headless browser to check the page), and commit and push to this repository.

## What I asked for

I gave Claude the assignment brief, more or less word for word:

> Adapt/extend the provided TypeScript simple Artificial Life project
> (https://github.com/dr-matt-smith/artificial_life_OO_TS) to illustrate several Design Patterns. The README
> should describe how the Design Patterns are illustrated (text / diagrams, referring to classes / methods),
> and how to configure / run the system and any user controls. If GenAI is used, include a
> README_AI_USAGE.md describing how.

While the work was going on, I also asked for:

- a separate commit for every step, so the history shows the project being built one pattern at a time
- every commit to be pushed to GitHub
- the commits to be merged into `main`
- after the first version was finished, more depth: a UML class diagram for every pattern, more unit tests,
  and a Memento pattern for saving and restoring the simulation (suggested by Claude, and I agreed)

## What the AI did

Claude did most of the hands-on work. Specifically:

| Area | What Claude did |
|---|---|
| **Understanding the starter** | Read the starter repository (all five example folders, the exercises and the build scripts) and chose `ex4-observer-pattern` as the base, because it already had MVC and the Observer pattern. |
| **Choosing patterns** | Proposed which patterns to add and where each fits naturally: Singleton, Factory, Strategy, State, Template Method, Publish / Subscribe, Command and Decorator, and later Memento. Several of these follow ideas suggested in the starter's own exercises 5 and 6 (event bus, State pattern with Wandering / Hungry / Eating). |
| **Code** | Wrote all the new TypeScript in `src/` (about 40 files) and the changes to the starter's files (`World`, `Creature`, `Game`, `Display`, `main.ts`), keeping the starter's coding style (explicit `public` / `private` / `readonly`, and comments explaining each class's role in its pattern). |
| **Page** | Rewrote `public/index.html` and the project section of `public/css/styles.css` (side panels, badges, hunger bars). |
| **Tests** | Wrote the tests in `tests/` (98 tests in total, including the updated starter tests and 11 for the Memento) and ran them after every step. |
| **Debugging** | Found and fixed its own bugs as it went, for example a circular import between the state classes that crashed one test file (commit 7), a type error in the key bindings, ties in the flee strategy, and a Mermaid diagram that would not render. |
| **Checking it works** | Built the project and opened `dist/index.html` in a headless browser to check that it ran without console errors, and took the screenshot in the README. It also checked that every Mermaid diagram in the README parses. |
| **Memento** | Added save / restore snapshots (`src/memento/`, `Game.createMemento()` / `restore()`, the K / O keys). This included a `clone()` method on every state so that a snapshot never shares a state object with the live simulation, and making "go back" undoable through the Command pattern. |
| **Documentation** | Wrote `README.md` (pattern descriptions, a UML class diagram for every pattern, sequence and state diagrams, configuration, controls) and drafted this file. |
| **Later additions** | When I asked for more commits: extra edge-case tests (batching, undo, clearing), clicking a creature to take control of it, and a GitHub Actions workflow that runs the checks and tests on every push. |
| **Git** | Made one commit per step, with descriptive messages, pushed each one, and fast-forwarded `main` when I asked for a merge. At my request, the AI co-author lines were later removed from the commit messages and the commits put under my name. This file is the record of the AI's part in the work. |

The starter project's build tooling (`build.ts`, `tools/`), sprites and Celbridge files are Dr Matt Smith's
and were not changed (apart from renaming the Celbridge project file).

## What I did

- Chose the assignment option and gave the brief and the starter repository to the AI.
- Directed how the work was delivered: incremental commits, pushing to GitHub, and merging into `main`.
- *(Add here how you reviewed and tested the result yourself, for example: read through each pattern's
  classes, ran `deno task dev` and played with the controls, and anything you changed or would design
  differently.)*

## Reflections on using GenAI for this

- **Useful for:** quickly mapping the patterns onto a concrete code base, producing consistent boilerplate
  (one class per state, strategy or command), writing focused unit tests for each pattern, and producing
  diagrams.
- **Needs care:** the AI makes design choices (which patterns, how states and strategies divide the work,
  undo rules) that I need to understand and be able to justify myself. Its code also had real bugs that only
  showed up when it was run, which is a reminder that AI output has to be built, tested and read, not just
  trusted.
- **Honesty:** the code and documentation in this repository were substantially produced by Claude under my
  direction, as described above.
