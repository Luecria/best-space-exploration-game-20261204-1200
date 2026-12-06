export const FIELD = { width: 2400, height: 1800 };
export const STEP = 1 / 60;
export const PHYSICS = { thrust: 165, turn: 2.8, maxSpeed: 225, brake: 2.7, drag: 0.035 };
export const FUEL = { capacity: 100, drain: 0.7, refuel: 24, warning: 22 };
export const TIMINGS = { scan: 0.85, toast: 4.5 };
export const HOME = { id: 'home', name: 'Wayfarer Dock', x: 1200, y: 980, radius: 34 };
export const HULL = { capacity: 100, damage: 5, repair: 20, invuln: 1.2 };
export const BOOST = { thrust: 2, drain: 2.5 };
export const PLANETS = [
  { id: 'kharis', name: 'Kharis', type: 'FERRIC DESERT', color: '#e58a65', radius: 64, orbit: 510, angle: -2.65, resource: 'ore', amount: 24, text: 'Iron dunes sing beneath a copper sky. No footprints. Yet.' },
  { id: 'vesper', name: 'Vesper Bloom', type: 'OCEAN WORLD', color: '#68d4b8', radius: 80, orbit: 850, angle: -1.65, resource: 'data', amount: 18, text: 'Bioluminescent tides pulse in perfect prime numbers.' },
  { id: 'orison', name: 'Orison', type: 'RINGED GIANT', color: '#d8b883', radius: 104, orbit: 820, angle: -0.5, resource: 'relics', amount: 12, text: 'Something older than the star sleeps inside the rings.' },
  { id: 'selene', name: 'Selene Minor', type: 'ICE MOON', color: '#91cce9', radius: 55, orbit: 1000, angle: 0.65, resource: 'ice', amount: 32, text: 'Under nine kilometers of ice: a warm, impossible sea.' },
  { id: 'cinderwake', name: 'Cinderwake', type: 'VOLCANIC WORLD', color: '#ed7863', radius: 69, orbit: 670, angle: 1.65, resource: 'ore', amount: 28, text: 'New continents form in rivers of incandescent glass.' },
  { id: 'nacre', name: 'Nacre Veil', type: 'VIOLET SUPER-EARTH', color: '#b7a0e9', radius: 77, orbit: 1030, angle: 2.75, resource: 'relics', amount: 16, text: 'Crystal forests hold the echoes of a vanished language.' },
];
export const ANOMALIES = [
  { id: 'anomaly-choir', name: 'The Wandering Choir', kind: 'signal', resource: 'data', amount: 14, radius: 22, text: 'A song with no singer, drifting between the stars.' },
  { id: 'anomaly-cargo', name: 'Ghost Cargo Pod', kind: 'cargo', resource: 'ore', amount: 18, radius: 22, text: 'A supply pod from a ship that never arrived. Its seals still hold.' },
  { id: 'anomaly-comet', name: 'Comet Asha', kind: 'comet', resource: 'ice', amount: 16, radius: 22, text: 'A comet that returns once a century. It is early.' },
];
