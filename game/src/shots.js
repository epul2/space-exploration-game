// Stellar Drift — the staged scenes behind ?shot=cover|play|systems|map.
// Each one plays the real rules forward from a fresh world with a simple
// autopilot, so the frame is what a real game looks like and the same seed
// always gives the same frame. The cover flies to Veyra Prime and frames the
// ship beside it; play mines the Korr-9 Belt; systems docks at Helios Gate
// with the upgrade desk open; map opens the star chart mid-survey.
import { STEP } from './config.js';
import { LOCATIONS } from './data.js';
import { EVENT_OVER, EVENT_VICTORY } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const SAMPLE = 1 / 30;
const CRUISE = 250;

/**
 * A fuel-aware pilot: it aims for a cruise velocity toward the target and
 * only burns when the ship is far from that velocity, so it coasts instead
 * of thrusting all the way — the way a careful player flies.
 */
function autopilot(state, target) {
  const ship = state.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const wantMine = dist < target.radius + 130;
  const desiredX = wantMine ? 0 : (dx / (dist || 1)) * CRUISE;
  const desiredY = wantMine ? 0 : (dy / (dist || 1)) * CRUISE;
  const dvx = desiredX - ship.vx;
  const dvy = desiredY - ship.vy;
  const dv = Math.hypot(dvx, dvy);
  if (dv < 60) return { ax: 0, ay: 0, mine: wantMine, dock: false, map: false };
  return { ax: dvx / dv, ay: dvy / dv, mine: wantMine, dock: false, map: false };
}

function nextTarget(state) {
  for (const loc of LOCATIONS) {
    if (!state.discovered.has(loc.id) && loc.kind !== 'station') return loc;
  }
  return LOCATIONS[3]; // Korr-9 Belt: a good mining spot once all is found
}

function runFor(world, seconds, pickTarget) {
  for (let t = 0; t < seconds; t += SAMPLE) {
    const target = pickTarget(world.state);
    const input = autopilot(world.state, target);
    if (world.step(SAMPLE, input) & (EVENT_OVER | EVENT_VICTORY)) break;
  }
}

/** Stage `name` on a fresh world and say which screen to paint over it. */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    // Fly to the belt, mine it, and come away with a full hold.
    runFor(world, 46, (s) => LOCATIONS.find((l) => l.id === 'korr'));
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'systems') {
    // Survey a few places, then dock at Helios Gate, refuel and open the desk.
    runFor(world, 24, nextTarget);
    state.ship.x = 700; state.ship.y = 2280; state.ship.vx = 0; state.ship.vy = 0;
    state.cargo.ferrite = 18; state.cargo.ice = 9; state.cargo.helium = 4; state.credits = 640;
    world.step(STEP, { ax: 0, ay: 0, mine: false, dock: true, map: false });
    world.refuel();
    world.refillOxygen();
    state.stationTab = 'upgrades';
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'map') {
    // A mid-survey chart: several places found, the rest still question marks.
    runFor(world, 34, nextTarget);
    state.mapOpen = true;
    return { screen: SCREEN_PLAY, best: state.score };
  }
  // cover: fly to Veyra Prime, then frame the ship beside the planet with
  // the log already filling up — the first thing a new player sees.
  const veyra = LOCATIONS.find((l) => l.id === 'veyra');
  runFor(world, 18, () => veyra);
  state.ship.x = veyra.x - 300;
  state.ship.y = veyra.y + 160;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = Math.PI / 4;
  return { screen: SCREEN_PLAY, best: state.score };
}
