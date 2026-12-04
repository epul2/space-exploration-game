// Stellar Drift — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there.
// Screens: title, play, game over. ?seed=N fixes the sky. ?shot=cover|play|
// systems|map (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER } from './world.js';
import { ACTION_CONFIRM, ACTION_DOCK, ACTION_MAP, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const BEST_KEY = 'stellar-drift-best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows, hosted pages): the best score then
    // lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Fly to a planet, scan it, mine it, sell it.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Mission over. Score ${world.state.score}. Best ${best}.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    const buyIndex = input.takeBuyIndex();
    if (screen === SCREEN_TITLE && (actions & ACTION_CONFIRM)) startGame();
    else if (screen === SCREEN_OVER && ((actions & ACTION_CONFIRM) || input.restartPressed())) startGame();
    else if (screen === SCREEN_PLAY) {
      if (input.restartPressed()) startGame();
      const state = world.state;
      // Station desk keys only mean something while docked.
      if (state.docked) {
        if (buyIndex >= 0 && state.stationTab === 'upgrades') world.buyUpgrade(buyIndex);
        const key = window.__stationKey;
        window.__stationKey = null;
        if (key === 't' && state.stationTab === 'trade') world.sellCargo();
        if (key === 'f' && state.stationTab === 'services') world.refuel();
        if (key === 'o' && state.stationTab === 'services') world.refillOxygen();
        if (key === 'h' && state.stationTab === 'services') world.repairHull();
        if (key === 'Tab') {
          const tabs = ['trade', 'upgrades', 'services'];
          state.stationTab = tabs[(tabs.indexOf(state.stationTab) + 1) % tabs.length];
        }
      }
      const thrust = input.thrust();
      // Edge actions (dock, map) fire once per frame, not once per step:
      // the fixed-step loop below can run several steps in one frame.
      let dock = Boolean(actions & ACTION_DOCK);
      let map = Boolean(actions & ACTION_MAP);
      while (accumulator >= STEP) {
        const events = world.step(STEP, {
          ax: thrust.ax, ay: thrust.ay,
          mine: input.mining(),
          dock,
          map,
        });
        dock = false;
        map = false;
        accumulator -= STEP;
        if (events & EVENT_OVER) { endGame(); break; }
      }
    } else if (screen === SCREEN_TITLE) {
      // The title screen drifts over a live sky.
      world.step(STEP, { ax: 0, ay: 0, mine: false, dock: false, map: false });
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Station desk keys (t/f/o/h) are read here so the input module stays
  // about movement only.
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['t', 'f', 'o', 'h'].includes(key)) window.__stationKey = key;
    if (key === 'Tab') window.__stationKey = 'Tab';
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      // A hidden tab stops the clock instead of letting oxygen run out unseen.
      last = performance.now();
      accumulator = 0;
    }
  });

  announce('Stellar Drift. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
