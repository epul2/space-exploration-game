// Stellar Drift — the world: one ship, fourteen places, and the rules that
// make a route a decision. Fixed 1/60 s steps; the renderer only paints.
import { ECONOMY, FLARE, HARVEST, PRICES, SHIP, WORLD } from './config.js';
import { LOCATIONS, MISSIONS, UPGRADES } from './data.js';

export const EVENT_NONE = 0;
export const EVENT_DISCOVERED = 1;
export const EVENT_MISSION = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_VICTORY = 16;

function emptyCargo() {
  return { ferrite: 0, ice: 0, helium: 0, crystal: 0 };
}

export function createWorld(random) {
  const state = freshState();
  const world = { state, random, step, reset, dockedStation, buyUpgrade, sellCargo,
    refuel, refillOxygen, repairHull, cargoUsed, cargoValue, nearestLocation };

  // The sky: fixed stars and soft nebula blobs, seeded so a seed replays.
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({ x: random.range(0, WORLD.width), y: random.range(0, WORLD.height),
      r: random.range(0.6, 2.2), tw: random.range(0, Math.PI * 2), layer: random.next() < 0.5 ? 0.35 : 0.7 });
  }
  const nebulae = [];
  const nebColors = ['#1e3a8a', '#4c1d95', '#831843', '#134e4a', '#7c2d12'];
  for (let i = 0; i < 9; i += 1) {
    nebulae.push({ x: random.range(300, WORLD.width - 300), y: random.range(300, WORLD.height - 300),
      r: random.range(380, 700), color: nebColors[i % nebColors.length] });
  }
  // Drifting rocks: thick inside the two belts, sparse everywhere else —
  // and never on top of the spawn point or a station's docking ring.
  const asteroids = [];
  const clearOf = (x, y) => {
    if (Math.hypot(x - 700, y - 2280) < 380) return false;
    for (const loc of LOCATIONS) {
      if (loc.kind === 'station' && Math.hypot(x - loc.x, y - loc.y) < loc.radius + 90) return false;
    }
    return true;
  };
  let guard = 0;
  while (asteroids.length < 64 && guard < 600) {
    guard += 1;
    const belt = random.next() < 0.55
      ? LOCATIONS[random.next() < 0.5 ? 3 : 9]
      : null;
    const cx = belt ? belt.x : random.range(200, WORLD.width - 200);
    const cy = belt ? belt.y : random.range(200, WORLD.height - 200);
    const a = random.range(0, Math.PI * 2);
    const d = belt ? random.range(0, belt.radius + 120) : random.range(0, 260);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    if (!clearOf(x, y)) continue;
    asteroids.push({ x, y,
      r: random.range(9, 26), vx: random.range(-14, 14), vy: random.range(-14, 14),
      rot: random.range(0, Math.PI * 2), spin: random.range(-0.6, 0.6) });
  }
  state.stars = stars;
  state.nebulae = nebulae;
  state.asteroids = asteroids;
  return world;

  function freshState() {
    return {
      time: 0, score: 0, credits: 120, earned: 0,
      ship: { x: 700, y: 2280, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
      fuel: ECONOMY.fuelMax, fuelMax: ECONOMY.fuelMax,
      oxygen: ECONOMY.oxygenMax, oxygenMax: ECONOMY.oxygenMax, oxygenDrain: ECONOMY.oxygenPerSecond,
      hull: ECONOMY.hullMax, hullMax: ECONOMY.hullMax,
      cargo: emptyCargo(), cargoMax: HARVEST.cargoMax, scanRange: HARVEST.scanRange,
      discovered: new Set(), log: [], missionsDone: new Set(), upgrades: {},
      docked: null, panel: 'none', mapOpen: false, stationTab: 'trade',
      flare: { next: FLARE.firstSeconds, warn: 0, active: 0 },
      gameOver: false, victory: false, victoryLogged: false,
      mined: {}, scannedCount: 0, message: '', messageTime: 0,
      stars: [], nebulae: [], asteroids: [],
    };
  }

  function reset() {
    const keep = { stars: state.stars, nebulae: state.nebulae, asteroids: state.asteroids };
    const fresh = freshState();
    fresh.stars = keep.stars; fresh.nebulae = keep.nebulae; fresh.asteroids = keep.asteroids;
    Object.assign(state, fresh);
    state.log.push({ t: 0, text: 'Departed Helios Gate. The Reach is open — 14 places to find.' });
  }

  function log(text) {
    state.log.push({ t: state.time, text });
    if (state.log.length > 40) state.log.shift();
  }

  function announce(text) {
    state.message = text;
    state.messageTime = 4;
  }

  function cargoUsed() {
    return state.cargo.ferrite + state.cargo.ice + state.cargo.helium + state.cargo.crystal;
  }

  function cargoValue() {
    return state.cargo.ferrite * PRICES.ferrite + state.cargo.ice * PRICES.ice
      + state.cargo.helium * PRICES.helium + state.cargo.crystal * PRICES.crystal;
  }

  function nearestLocation(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const loc of LOCATIONS) {
      const d = Math.hypot(loc.x - state.ship.x, loc.y - state.ship.y) - loc.radius;
      if (d < bestD) { bestD = d; best = loc; }
    }
    return best;
  }

  function dockedStation() {
    if (!state.docked) return null;
    return LOCATIONS.find((l) => l.id === state.docked) ?? null;
  }

  // ---- station services: only while docked at a station ----
  function buyUpgrade(index) {
    const up = UPGRADES[index];
    if (!up || !state.docked || state.upgrades[up.id]) return false;
    if (state.credits < up.cost) { announce('Not enough credits for ' + up.name + '.'); return false; }
    state.credits -= up.cost;
    up.apply(state);
    log(`Installed ${up.name} at ${dockedStation().name} (−${up.cost} Cr).`);
    announce(up.name + ' installed.');
    return true;
  }

  function sellCargo() {
    const value = cargoValue();
    if (value <= 0) { announce('Cargo hold is empty — nothing to sell.'); return false; }
    state.credits += value;
    state.earned += value;
    const parts = Object.entries(state.cargo).filter(([, v]) => v > 0).map(([k, v]) => `${v} ${k}`).join(', ');
    log(`Sold cargo at ${dockedStation().name}: ${parts} (+${value} Cr).`);
    state.cargo = emptyCargo();
    announce(`Sold cargo for ${value} credits.`);
    return true;
  }

  function refuel() {
    const missing = Math.floor(state.fuelMax - state.fuel);
    const cost = Math.min(missing, state.credits);
    if (cost <= 0) { announce(missing <= 0 ? 'Fuel tank already full.' : 'No credits for fuel.'); return false; }
    state.credits -= cost;
    state.fuel += cost;
    log(`Refuelled ${cost} fuel at ${dockedStation().name} (−${cost} Cr).`);
    return true;
  }

  function refillOxygen() {
    const missing = Math.floor(state.oxygenMax - state.oxygen);
    const cost = Math.min(missing, state.credits);
    if (cost <= 0) { announce(missing <= 0 ? 'Oxygen already full.' : 'No credits for oxygen.'); return false; }
    state.credits -= cost;
    state.oxygen += cost;
    log(`Refilled ${cost} oxygen at ${dockedStation().name} (−${cost} Cr).`);
    return true;
  }

  function repairHull() {
    const missing = Math.floor(state.hullMax - state.hull);
    const cost = Math.min(missing * PRICES.repairPerUnit, state.credits);
    if (cost <= 0) { announce(missing <= 0 ? 'Hull already at full strength.' : 'No credits for repairs.'); return false; }
    state.credits -= cost;
    state.hull += cost / PRICES.repairPerUnit;
    log(`Repaired hull at ${dockedStation().name} (−${cost} Cr).`);
    return true;
  }

  // ---- the step: input is { ax, ay, mine, dock, map } ----
  function step(dt, input) {
    if (state.gameOver) return EVENT_NONE;
    let events = EVENT_NONE;
    state.time += dt;
    if (state.messageTime > 0) state.messageTime -= dt;
    const ship = state.ship;

    // Docking: pressing E near a station docks; pressing E again undocks.
    if (input.dock) {
      if (state.docked) {
        state.docked = null; state.panel = 'none';
        announce('Undocked. Fly safe.');
      } else {
        const near = nearestLocation(170);
        if (near && near.kind === 'station') {
          state.docked = near.id; state.panel = 'station'; state.stationTab = 'trade';
          ship.vx = 0; ship.vy = 0;
          log(`Docked at ${near.name}.`);
          announce(`Docked at ${near.name} — trade, refuel, upgrade.`);
        } else if (near) {
          announce(`${near.name} has no docking ring — mine it from orbit.`);
        }
      }
    }
    if (input.map) state.mapOpen = !state.mapOpen;

    // Thrust: fuel is the clock that makes every route a decision.
    const thrusting = (input.ax !== 0 || input.ay !== 0) && state.fuel > 0 && !state.docked;
    ship.thrusting = thrusting;
    if (thrusting) {
      const engine = state.upgrades.engine ? 1.45 : 1;
      const len = Math.hypot(input.ax, input.ay) || 1;
      ship.vx += (input.ax / len) * SHIP.thrust * engine * dt;
      ship.vy += (input.ay / len) * SHIP.thrust * engine * dt;
      ship.angle = Math.atan2(input.ay, input.ax);
      state.fuel = Math.max(0, state.fuel - ECONOMY.fuelPerThrustSecond * dt);
      if (state.fuel === 0) announce('Fuel empty! Drift to a station or restart (R).');
    }
    const keep = Math.pow(SHIP.drag, dt);
    ship.vx *= keep; ship.vy *= keep;
    const speed = Math.hypot(ship.vx, ship.vy);
    const top = SHIP.maxSpeed * (state.upgrades.engine ? 1.15 : 1);
    if (speed > top) { ship.vx = (ship.vx / speed) * top; ship.vy = (ship.vy / speed) * top; }
    ship.x = Math.min(WORLD.width - 20, Math.max(20, ship.x + ship.vx * dt));
    ship.y = Math.min(WORLD.height - 20, Math.max(20, ship.y + ship.vy * dt));

    // Oxygen always ticks down; radiation zones and flares make it worse.
    const nearLoc = nearestLocation(state.scanRange + 400);
    const inRadiation = nearLoc && nearLoc.danger === 'radiation'
      && Math.hypot(nearLoc.x - ship.x, nearLoc.y - ship.y) < nearLoc.radius + 260;
    if (!state.docked) {
      state.oxygen -= state.oxygenDrain * (inRadiation ? 1 + ECONOMY.oxygenRadiationPerSecond : 1) * dt;
    } else {
      state.oxygen = Math.min(state.oxygenMax, state.oxygen + 6 * dt);
    }
    if (state.oxygen <= 0) {
      state.oxygen = 0; state.gameOver = true;
      log('Oxygen ran out. The ship drifts silent.');
      return events | EVENT_OVER;
    }

    // Solar flare: a warning, then hull damage unless sheltered at a station.
    const flare = state.flare;
    if (flare.active > 0) {
      flare.active -= dt;
      const sheltered = state.docked || (nearestLocation(420) && nearestLocation(420).kind === 'station');
      if (!sheltered) {
        state.hull -= ECONOMY.flareDamagePerSecond * dt;
        if (state.hull <= 0) {
          state.hull = 0; state.gameOver = true;
          log('Solar flare burned through the hull. The Stellar Drift is lost.');
          return events | EVENT_OVER;
        }
      }
      if (flare.active <= 0) log('Solar flare passed.');
    } else if (flare.warn > 0) {
      flare.warn -= dt;
      if (flare.warn <= 0) { flare.active = 8; announce('SOLAR FLARE — shelter at a station!'); log('Solar flare is hitting the Reach.'); }
    } else {
      flare.next -= dt;
      if (flare.next <= 0) { flare.warn = FLARE.warnSeconds; flare.next = FLARE.everySeconds; }
    }

    // Scanning: a place inside range is found, named and logged once.
    for (const loc of LOCATIONS) {
      const d = Math.hypot(loc.x - ship.x, loc.y - ship.y);
      if (d < state.scanRange + loc.radius && !state.discovered.has(loc.id)) {
        state.discovered.add(loc.id);
        state.score += 100;
        state.scannedCount += 1;
        log(`Discovered ${loc.name} — ${loc.blurb}`);
        announce(`Discovered: ${loc.name}`);
        events |= EVENT_DISCOVERED;
        if (state.discovered.size === LOCATIONS.length && !state.victory) {
          state.victory = true;
          state.score += 1000;
          log('GRAND SURVEY COMPLETE — all 14 places in the Reach found! (+1000)');
          events |= EVENT_VICTORY;
        }
      }
    }

    // Mining: hold the beam on a place that yields, while cargo space lasts.
    if (input.mine && !state.docked) {
      const target = nearestLocation(HARVEST.mineRange);
      if (target && Object.keys(target.yields).length > 0) {
        for (const [res, rate] of Object.entries(target.yields)) {
          if (cargoUsed() >= state.cargoMax) { announce('Cargo hold full — sell at a station.'); break; }
          const gain = Math.min(HARVEST.minePerSecond * rate * dt, state.cargoMax - cargoUsed());
          state.cargo[res] += gain;
          if (!state.mined[target.id]) {
            state.mined[target.id] = true;
            log(`Harvesting at ${target.name}.`);
          }
        }
      }
    }

    // Asteroids drift and bite.
    for (const rock of state.asteroids) {
      rock.x += rock.vx * dt; rock.y += rock.vy * dt; rock.rot += rock.spin * dt;
      if (rock.x < 0) rock.x += WORLD.width; if (rock.x > WORLD.width) rock.x -= WORLD.width;
      if (rock.y < 0) rock.y += WORLD.height; if (rock.y > WORLD.height) rock.y -= WORLD.height;
      if (state.docked) continue;
      const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
      if (d < rock.r + SHIP.radius) {
        state.hull -= ECONOMY.asteroidHitDamage;
        const push = 160 / Math.max(d, 1);
        ship.vx += (ship.x - rock.x) * push; ship.vy += (ship.y - rock.y) * push;
        rock.vx = -rock.vx; rock.vy = -rock.vy;
        log(`Asteroid strike! Hull −${ECONOMY.asteroidHitDamage}.`);
        announce('Hull hit by an asteroid!');
        events |= EVENT_HIT;
        if (state.hull <= 0) {
          state.hull = 0; state.gameOver = true;
          log('Hull breached. The Stellar Drift is lost.');
          return events | EVENT_OVER;
        }
      }
    }

    // Missions pay once, the moment their condition holds.
    for (const mission of MISSIONS) {
      if (!state.missionsDone.has(mission.id) && mission.check(state)) {
        state.missionsDone.add(mission.id);
        state.credits += mission.reward;
        state.earned += mission.reward;
        state.score += 150;
        log(`Mission complete: ${mission.name} (+${mission.reward} Cr).`);
        announce(`Mission complete: ${mission.name} (+${mission.reward} Cr)`);
        events |= EVENT_MISSION;
      }
    }
    return events;
  }
}
