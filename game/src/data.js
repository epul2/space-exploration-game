// Stellar Drift — the Veridia Reach: every place worth flying to.
// kind: 'station' (dock, trade, upgrade) | 'planet' | 'moon' | 'belt' | 'wreck' | 'anomaly'.
// yields: what the harvest beam pulls out of it, units per second of mining.
// danger: 'none' | 'rocks' (drifting asteroids) | 'radiation' (oxygen drains fast).
export const LOCATIONS = [
  { id: 'helios', name: 'Helios Gate', kind: 'station', x: 700, y: 2100, radius: 92,
    color: '#7dd3fc', blurb: 'Home port. Refuel, breathe, sell ore, bolt on upgrades.',
    yields: {}, danger: 'none' },
  { id: 'veyra', name: 'Veyra Prime', kind: 'planet', x: 1500, y: 900, radius: 120,
    color: '#e07b39', blurb: 'Rust-red desert world. Ferrite dunes stretch to the horizon.',
    yields: { ferrite: 1 }, danger: 'none' },
  { id: 'thalos', name: 'Thalos', kind: 'moon', x: 2100, y: 3000, radius: 64,
    color: '#bfe3ff', blurb: 'Cracked ice moon. Water ice glitters in every crevasse.',
    yields: { ice: 1 }, danger: 'none' },
  { id: 'korr', name: 'Korr-9 Belt', kind: 'belt', x: 2900, y: 1300, radius: 190,
    color: '#9aa5b1', blurb: 'A shattered planet, still falling apart. Rich ferrite chunks.',
    yields: { ferrite: 1 }, danger: 'rocks' },
  { id: 'aurelia', name: 'Aurelia', kind: 'planet', x: 3600, y: 2600, radius: 132,
    color: '#38bdf8', blurb: 'A blue ocean world. Icebergs the size of cities drift on it.',
    yields: { ice: 1 }, danger: 'none' },
  { id: 'cinder', name: 'Cinderfall', kind: 'planet', x: 4300, y: 800, radius: 108,
    color: '#f97316', blurb: 'Volcanic world. Ferrite veins glow in the lava flows.',
    yields: { ferrite: 1 }, danger: 'none' },
  { id: 'halcyon', name: 'Wreck of Halcyon', kind: 'wreck', x: 4700, y: 1900, radius: 70,
    color: '#cbd5e1', blurb: 'A lost colony ship, torn open. Salvage teams pay well for its parts.',
    yields: { ferrite: 0.6, crystal: 0.2 }, danger: 'rocks' },
  { id: 'zephyr', name: 'Zephyr Station', kind: 'station', x: 5300, y: 3200, radius: 88,
    color: '#a5b4fc', blurb: 'Free traders pay top credit here — and sell better engines.',
    yields: {}, danger: 'none' },
  { id: 'glacies', name: 'Glacies', kind: 'planet', x: 5900, y: 1200, radius: 96,
    color: '#e0f2fe', blurb: 'A frozen giant. Ice so pure it sells like water in a desert.',
    yields: { ice: 1 }, danger: 'none' },
  { id: 'ember', name: 'Ember Reef', kind: 'belt', x: 1800, y: 3600, radius: 170,
    color: '#f59e0b', blurb: 'Burning rock reef. Ferrite everywhere — and the rocks bite back.',
    yields: { ferrite: 1 }, danger: 'rocks' },
  { id: 'solenne', name: 'Solenne', kind: 'planet', x: 5200, y: 600, radius: 150,
    color: '#fbbf24', blurb: 'A banded gas giant. Scoop helium-3 from its upper clouds.',
    yields: { helium: 1 }, danger: 'none' },
  { id: 'nyx', name: 'Nyx Anomaly', kind: 'anomaly', x: 3400, y: 3800, radius: 110,
    color: '#c084fc', blurb: 'A violet tear in space. Xenocrystals grow on its rim — bring oxygen.',
    yields: { crystal: 1 }, danger: 'radiation' },
  { id: 'maw', name: 'The Maw', kind: 'anomaly', x: 6100, y: 2600, radius: 130,
    color: '#0f172a', blurb: 'A small black hole, patiently eating a star. Its rim is pure crystal.',
    yields: { crystal: 1 }, danger: 'radiation' },
  { id: 'eden', name: "Eden's Veil", kind: 'planet', x: 2600, y: 500, radius: 118,
    color: '#4ade80', blurb: 'A green garden world, the farthest prize in the Reach. Breathe it in.',
    yields: { ice: 0.5, crystal: 0.4 }, danger: 'none' },
];

// What each resource is called in the HUD and the log.
export const RESOURCES = {
  ferrite: { label: 'Ferrite', short: 'Fe', color: '#fb923c' },
  ice: { label: 'Water Ice', short: 'H2O', color: '#7dd3fc' },
  helium: { label: 'Helium-3', short: 'He3', color: '#fbbf24' },
  crystal: { label: 'Xenocrystal', short: 'Xe', color: '#c084fc' },
};

// Missions: checked every step; a done one pays its reward once and logs it.
export const MISSIONS = [
  { id: 'm1', name: 'First Light', text: 'Discover 3 locations', reward: 150,
    check: (s) => s.discovered.size >= 3 },
  { id: 'm2', name: 'Ferrite Run', text: 'Hold 15 Ferrite at once', reward: 200,
    check: (s) => s.cargo.ferrite >= 15 },
  { id: 'm3', name: 'Deep Survey', text: 'Discover 7 locations', reward: 350,
    check: (s) => s.discovered.size >= 7 },
  { id: 'm4', name: 'Gas Baron', text: 'Hold 10 Helium-3 at once', reward: 400,
    check: (s) => s.cargo.helium >= 10 },
  { id: 'm5', name: 'Crystal Hunter', text: 'Hold 5 Xenocrystals at once', reward: 500,
    check: (s) => s.cargo.crystal >= 5 },
  { id: 'm6', name: 'Grand Survey', text: 'Discover all 14 locations', reward: 1200,
    check: (s) => s.discovered.size >= LOCATIONS.length },
];

// Station upgrades: bought at any station, one level each, in order.
export const UPGRADES = [
  { id: 'engine', name: 'Ion Engine Mk II', text: '+45% thrust, +15% top speed', cost: 250,
    apply: (s) => { s.upgrades.engine = 2; } },
  { id: 'tank', name: 'Fuel Tank Mk II', text: '+60 max fuel', cost: 220,
    apply: (s) => { s.fuelMax += 60; s.upgrades.tank = 2; } },
  { id: 'scanner', name: 'Deep Scanner', text: '+60% scan range', cost: 300,
    apply: (s) => { s.scanRange *= 1.6; s.upgrades.scanner = 2; } },
  { id: 'cargo', name: 'Cargo Racks', text: '+40 cargo space', cost: 280,
    apply: (s) => { s.cargoMax += 40; s.upgrades.cargo = 2; } },
  { id: 'hull', name: 'Ablative Plating', text: '+50 max hull, repairs 25 hull', cost: 320,
    apply: (s) => { s.hullMax += 50; s.hull = Math.min(s.hullMax, s.hull + 25); s.upgrades.hull = 2; } },
  { id: 'oxygen', name: 'O2 Recycler', text: 'Oxygen drains 45% slower', cost: 260,
    apply: (s) => { s.oxygenDrain *= 0.55; s.upgrades.oxygen = 2; } },
];
