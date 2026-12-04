// main.ts wires everything together: it reads the settings from the page's address, creates the game and its
// display, attaches the display to the world as an observer, passes each key press to the game, and runs the
// game loop.

import { SimulationConfig } from "./config/SimulationConfig.ts";
import { InputHandler } from "./command/InputHandler.ts";
import { ToggleCommand } from "./command/SimulationCommands.ts";
import { Display } from "./view/Display.ts";
import { Game } from "./Game.ts";

const config = SimulationConfig.getInstance();
config.applyQueryString(location.search); // e.g. dist/index.html?seed=42&rabbits=5

const game = new Game(config);
const input = new InputHandler(game);
// the view's own controls: each key flips one DECORATOR on or off (and doing it again - or undo - flips it back)
const display = new Display(game);
input.bind(["b"], "show / hide state badges", () => new ToggleCommand("state badges", () => display.toggleOption("badges")));
input.bind(["h"], "show / hide hunger bars", () => new ToggleCommand("hunger bars", () => display.toggleOption("hunger")));
display.showControls(input.describe());
game.world.attach(display); // the Display observes the World - it is told every time the world changes
display.render(); // draw the first frame - nothing has changed yet, so nobody has been notified

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return; // leave the browser's own shortcuts alone
  // the InputHandler turns the key into a Command and runs it; any change to the world notifies the Display
  if (input.handleKey(event.key)) {
    event.preventDefault(); // stop these keys scrolling the page or moving the focus
  }
});

// Clicking a creature takes control of it (through the same Command / undo history as the keys).
document.querySelector("#grid")?.addEventListener("click", (event) => {
  const cell = (event.target as HTMLElement).closest("td");
  if (cell?.dataset.row !== undefined && cell.dataset.col !== undefined) {
    input.handleClick(Number(cell.dataset.row), Number(cell.dataset.col));
  }
});

// The game loop: the browser calls frame() about 60 times a second. Every config.framesPerTick frames (unless
// paused) the simulation takes one tick.
let frameCount = 0;
function frame(): void {
  frameCount++;
  if (!game.paused && frameCount % config.framesPerTick === 0) {
    game.tick();
  }
  display.showCounters(frameCount);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
