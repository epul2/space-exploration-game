// Stellar Drift — tuning knobs for the whole game, in one place.
// All speeds are world units per second, all drains per second.
export const STEP = 1 / 60;
export const WORLD = { width: 6400, height: 4200 };

// Ship handling.
export const SHIP = {
  radius: 14,
  thrust: 260,
  turn: 0, // the ship points where it flies; no separate turning
  drag: 0.55, // velocity kept each second while coasting
  maxSpeed: 340,
};

// Survival economy: thrust costs fuel, living costs oxygen, rocks cost hull.
export const ECONOMY = {
  fuelMax: 120,
  fuelPerThrustSecond: 4,
  fuelPerDockRefill: 100,
  oxygenMax: 100,
  oxygenPerSecond: 0.55,
  oxygenRadiationPerSecond: 2.4,
  hullMax: 100,
  asteroidHitDamage: 14,
  flareDamagePerSecond: 5,
};

// Mining and scanning.
export const HARVEST = {
  scanRange: 520, // a location inside this range is scanned and named
  mineRange: 150, // inside this range the harvest beam works
  minePerSecond: 6, // resource units per second of mining
  cargoMax: 40, // base cargo hold, in units
};

// Money.
export const PRICES = {
  ferrite: 6,
  ice: 8,
  helium: 22,
  crystal: 60,
  fuelPerUnit: 1, // 1 credit buys 1 fuel
  oxygenPerUnit: 1,
  repairPerUnit: 2,
};

// How long a solar flare warns before it bites, and how often one comes.
export const FLARE = { warnSeconds: 6, everySeconds: 95, firstSeconds: 70 };
