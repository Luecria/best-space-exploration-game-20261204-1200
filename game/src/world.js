import { FIELD, PHYSICS, FUEL, TIMINGS, HOME, PLANETS, HULL, BOOST } from './config.js';
import { seedNumber, mulberry32, between } from './random.js';
import { createAnomalies, stepAnomalies, anomalySites } from './anomalies.js';
import { createParticles, spawnTrail, spawnPulse, stepParticles } from './particles.js';
import { collideAsteroids } from './hazards.js';
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const surveyCount = w => w.planets.filter(p => p.surveyed).length;
export const cargoTotal = w => Object.values(w.cargo).reduce((a, b) => a + b, 0);
export const scanRange = site => site.radius + 100;
export function createWorld(seed = 1) {
  seed = seedNumber(seed); const generator = mulberry32(seed);
  // A callable RNG with all state on the world keeps worlds serializable and deep-comparable.
  const world = { seed, status: 'title', time: 0, tick: 0, rngState: seed, ship: { x: HOME.x, y: HOME.y + 10, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: 100, hull: 100 }, home: { ...HOME }, planets: [], asteroids: [], derelict: { id: 'derelict', name: 'The Quiet Array', kind: 'station', x: 340, y: 1200, radius: 28, resource: 'data', amount: 20, text: 'A final transmission: Lark-7 is still out there. Search the northeast belt.', surveyed: false }, probe: null, stars: [], anomalies: [], particles: createParticles(), cargo: { ore: 0, ice: 0, data: 0, relics: 0 }, log: [], events: [], beacon: null, scan: { id: null, progress: 0 }, thrusting: false, boosting: false, docked: true, probeVisible: false, toast: '', toastUntil: 0, hullHitUntil: 0, lowHullUntil: 0, lowFuelUntil: 0 };
  world.planets = PLANETS.map(p => { const a = p.angle + between(generator, -0.045, 0.045); return { ...p, x: 1200 + Math.cos(a) * p.orbit, y: 880 + Math.sin(a) * p.orbit * 0.73, surveyed: false }; });
  const pa = -0.93 + between(generator, -0.08, 0.08);
  world.probe = { id: 'probe', name: 'Lark-7', kind: 'probe', x: 1200 + Math.cos(pa) * 1100, y: 880 + Math.sin(pa) * 1100 * 0.73, radius: 15, resource: 'data', amount: 40, text: 'Lark-7 recovered. Its memory contains the first light of this system.', surveyed: false };
  world.asteroids = Array.from({ length: 190 }, () => { const angle = generator() * Math.PI * 2, orbit = between(generator, 1050, 1150); return { x: 1200 + Math.cos(angle) * orbit, y: 880 + Math.sin(angle) * orbit * 0.7, radius: between(generator, 2, 9), angle, shade: generator() }; });
  world.stars = Array.from({ length: 560 }, () => ({ x: generator() * FIELD.width, y: generator() * FIELD.height, radius: between(generator, 0.6, 1.9), phase: generator() * 6.28 }));
  world.anomalies = createAnomalies(generator);
  Object.defineProperty(world, 'rng', { value: worldRandom, enumerable: false, configurable: true });
  return world;
}
function worldRandom() { this.rngState = (this.rngState + 0x6D2B79F5) >>> 0; let t = Math.imul(this.rngState ^ this.rngState >>> 15, 1 | this.rngState); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
export function startMission(w) { if (w.status === 'title') { w.status = 'playing'; w.toast = 'Chart six worlds. Find the lost probe. Come home with a story.'; w.toastUntil = TIMINGS.toast; } return w; }
export const sites = w => [...w.planets, w.derelict, w.probe];
export function nearestSite(w) { return [...sites(w), ...anomalySites(w)].filter(s => !s.surveyed && (s !== w.probe || w.probeVisible) && distance(w.ship, s) <= scanRange(s)).sort((a, b) => distance(w.ship, a) - distance(w.ship, b))[0] || null; }
export function checkMission(w) { if (w.status === 'playing' && surveyCount(w) === 6 && w.probe.surveyed) { w.status = 'complete'; w.thrusting = w.boosting = false; w.events.push({ type: 'complete', time: w.time }); } return w.status === 'complete'; }
export function scanPlanet(w, site) {
  if (w.status !== 'playing' || !site || site.surveyed || distance(w.ship, site) > scanRange(site) || (site === w.probe && !w.probeVisible)) return false;
  site.surveyed = true; w.cargo[site.resource] += site.amount;
  w.log.push({ id: site.id, name: site.name, time: w.time, text: site.text, resource: site.resource, amount: site.amount });
  w.events.push({ type: 'discovery', id: site.id, time: w.time });
  w.toast = `${site.name} surveyed · +${site.amount} ${site.resource}`; w.toastUntil = w.time + TIMINGS.toast;
  if (site === w.derelict) w.probeVisible = true;
  spawnPulse(w, site.x, site.y); w.scan = { id: null, progress: 0 }; checkMission(w); return true;
}
export function stepWorld(w, input = {}, dt = 1 / 60) {
  if (w.status !== 'playing') return;
  if (w.ship.hull <= 0) {
    w.status = 'gameover'; w.thrusting = w.boosting = false;
    w.toast = 'Hull breached. The Surveyor drifts silent.';
    return;
  }
  w.time += dt; w.tick++; const s = w.ship;
  s.angle += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * PHYSICS.turn * dt;
  w.thrusting = !!input.thrust && s.fuel > 0; w.boosting = w.thrusting && !!input.boost;
  if (w.thrusting) {
    const force = PHYSICS.thrust * (w.boosting ? BOOST.thrust : 1);
    s.vx += Math.cos(s.angle) * force * dt; s.vy += Math.sin(s.angle) * force * dt;
    s.fuel = Math.max(0, s.fuel - FUEL.drain * (w.boosting ? BOOST.drain : 1) * dt);
    spawnTrail(w, s.x - Math.cos(s.angle) * 13, s.y - Math.sin(s.angle) * 13, s.vx, s.vy, w.boosting);
  }
  const drag = Math.exp(-(PHYSICS.drag + (input.brake ? PHYSICS.brake : 0)) * dt); s.vx *= drag; s.vy *= drag;
  const speed = Math.hypot(s.vx, s.vy); if (speed > PHYSICS.maxSpeed) { s.vx *= PHYSICS.maxSpeed / speed; s.vy *= PHYSICS.maxSpeed / speed; }
  s.x += s.vx * dt; s.y += s.vy * dt;
  for (const [p, v, limit] of [['x', 'vx', FIELD.width], ['y', 'vy', FIELD.height]]) { if (s[p] < 12 || s[p] > limit - 12) { s[p] = Math.max(12, Math.min(limit - 12, s[p])); s[v] *= -0.5; } }
  w.docked = distance(s, w.home) < 105 && Math.hypot(s.vx, s.vy) < 65;
  if (w.docked) { s.fuel = Math.min(FUEL.capacity, s.fuel + FUEL.refuel * dt); s.hull = Math.min(HULL.capacity, s.hull + HULL.repair * dt); }
  if (distance(s, w.probe) < 310) w.probeVisible = true;
  collideAsteroids(w); stepAnomalies(w, dt); stepParticles(w, dt);
  const site = nearestSite(w);
  if (input.scan && site) {
    if (w.scan.id !== site.id) w.scan = { id: site.id, progress: 0 };
    const before = Math.floor(w.scan.progress * 5); w.scan.progress += dt;
    if (Math.floor(w.scan.progress * 5) !== before) w.events.push({ type: 'scanTick', time: w.time });
    if (w.scan.progress + 1e-9 >= TIMINGS.scan) scanPlanet(w, site);
  } else w.scan = { id: null, progress: 0 };
  if (s.fuel < FUEL.warning && w.time >= w.lowFuelUntil) { w.events.push({ type: 'lowFuel', time: w.time }); w.lowFuelUntil = w.time + 3; }
  if (s.hull < 25 && w.time >= w.lowHullUntil) { w.events.push({ type: 'lowHull', time: w.time }); w.lowHullUntil = w.time + 3; }
  if (s.hull <= 0 || (s.fuel <= 0 && !w.docked)) { w.status = 'gameover'; w.thrusting = w.boosting = false; w.toast = s.hull <= 0 ? 'Hull breached. The Surveyor drifts silent.' : 'Fuel exhausted. The Surveyor drifts silent.'; }
  // Audio consumes this bounded journal by monotonically increasing event sequence.
  if (w.events.length > 128) w.events.splice(0, w.events.length - 128);
}
