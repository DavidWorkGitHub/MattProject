// main.ts wires everything together: it reads the settings from the page's address, creates the game and its
// display, attaches the display to the world as an observer, passes each key press to the game, and runs the
// game loop.

import { SimulationConfig } from "./config/SimulationConfig.ts";
import { Display } from "./view/Display.ts";
import { Game } from "./Game.ts";

const config = SimulationConfig.getInstance();
config.applyQueryString(location.search); // e.g. dist/index.html?seed=42&rabbits=5

const game = new Game(config);
const display = new Display(game);
game.world.attach(display); // the Display observes the World - it is told every time the world changes
display.render(); // draw the first frame - nothing has changed yet, so nobody has been notified

document.addEventListener("keydown", (event) => {
  game.handleKey(event.key); // any change to the world notifies the Display, which redraws

  if (event.key.startsWith("Arrow") || event.key === " " || event.key === "Tab") {
    event.preventDefault(); // stop these keys scrolling the page or moving the focus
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
