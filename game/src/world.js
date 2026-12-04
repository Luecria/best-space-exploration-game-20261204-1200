import { FIELD, STEP, PHYSICS, FUEL, TIMINGS, HOME, PLANETS } from './config.js';
import { mulberry32, seedNumber, between } from './random.js';
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const surveyCount = world => world.planets.filter(p => p.surveyed).length;
export const cargoTotal = world => Object.values(world.cargo).reduce((a, b) => a + b, 0);
export const scanRange = site => site.radius + 100;
export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const planets = PLANETS.map(p => {
    const angle = p.angle + between(rng, -0.045, 0.045);
    return { ...p, x: 1200 + Math.cos(angle) * p.orbit, y: 880 + Math.sin(angle) * p.orbit * 0.73, surveyed: false };
  });
  const asteroids = Array.from({ length: 190 }, () => {
    const angle = between(rng, 0, Math.PI * 2), r = between(rng, 1050, 1150);
    return { x: 1200 + Math.cos(angle) * r, y: 880 + Math.sin(angle) * r * 0.7, radius: between(rng, 2, 9), angle, shade: rng() };
  });
  const probeAngle = -0.93 + between(rng, -0.08, 0.08);
  return {
    seed: seedNumber(seed), status: 'title', time: 0, tick: 0,
    ship: { x: HOME.x, y: HOME.y, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: FUEL.capacity },
    home: { ...HOME }, planets, asteroids,
    derelict: { id: 'derelict', name: 'The Quiet Array', x: 340, y: 1200, radius: 28, resource: 'data', amount: 20, surveyed: false, text: 'A final transmission: Lark-7 is still out there. Search the northeast belt.' },
    probe: { id: 'probe', name: 'Lark-7 / lost probe', x: 1200 + Math.cos(probeAngle) * 1100, y: 880 + Math.sin(probeAngle) * 770, radius: 15, resource: 'data', amount: 40, surveyed: false, text: 'Lark-7 recovered. Its memory contains the first light of this system.' },
    stars: Array.from({ length: 560 }, () => ({ x: rng() * FIELD.width, y: rng() * FIELD.height, size: between(rng, 0.4, 2.1), glow: rng() })),
    cargo: { ore: 0, ice: 0, data: 0, relics: 0 }, log: [], events: [], beacon: null,
    scan: { id: null, progress: 0 }, thrusting: false, docked: true, probeVisible: false,
    toast: 'Welcome, Surveyor. Six worlds. One missing signal.', toastUntil: TIMINGS.toast,
  };
}
export function startMission(world) { if (world.status === 'title') world.status = 'playing'; }
export function sites(world) { return [...world.planets, world.derelict, world.probe]; }
export function nearestSite(world) {
  return sites(world).filter(p => !p.surveyed && (p.id !== 'probe' || world.probeVisible))
    .sort((a, b) => distance(world.ship, a) - scanRange(a) - (distance(world.ship, b) - scanRange(b)))[0];
}
export function checkMission(world) {
  if (surveyCount(world) === 6 && world.probe.surveyed) { world.status = 'complete'; world.events.push('complete'); }
}
export function scanPlanet(world, site) {
  if (world.status !== 'playing' || site.surveyed || distance(world.ship, site) > scanRange(site)) return false;
  site.surveyed = true;
  world.cargo[site.resource] += site.amount;
  world.log.push({ id: site.id, name: site.name, time: world.time, resource: site.resource, amount: site.amount, text: site.text });
  world.toast = `${site.name} surveyed · +${site.amount} ${site.resource}`;
  world.toastUntil = world.time + TIMINGS.toast; world.events.push('discovery');
  if (site.id === 'derelict') world.probeVisible = true;
  world.scan = { id: null, progress: 0 }; checkMission(world);
  return true;
}
export function stepWorld(world, input = {}, dt = STEP) {
  world.events = [];
  if (world.status !== 'playing') return;
  world.time += dt; world.tick++;
  const ship = world.ship;
  ship.angle += (Number(!!input.right) - Number(!!input.left)) * PHYSICS.turn * dt;
  world.thrusting = !!input.thrust && ship.fuel > 0;
  if (world.thrusting) {
    ship.vx += Math.cos(ship.angle) * PHYSICS.thrust * dt;
    ship.vy += Math.sin(ship.angle) * PHYSICS.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL.drain * dt);
  }
  const damping = Math.exp(-(input.brake ? PHYSICS.brake : PHYSICS.drag) * dt);
  ship.vx *= damping; ship.vy *= damping;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > PHYSICS.maxSpeed) { ship.vx *= PHYSICS.maxSpeed / speed; ship.vy *= PHYSICS.maxSpeed / speed; }
  ship.x += ship.vx * dt; ship.y += ship.vy * dt;
  if (ship.x < 20 || ship.x > FIELD.width - 20) { ship.x = Math.max(20, Math.min(FIELD.width - 20, ship.x)); ship.vx *= -0.35; }
  if (ship.y < 20 || ship.y > FIELD.height - 20) { ship.y = Math.max(20, Math.min(FIELD.height - 20, ship.y)); ship.vy *= -0.35; }
  world.docked = distance(ship, world.home) < 105 && Math.hypot(ship.vx, ship.vy) < 65;
  if (world.docked) ship.fuel = Math.min(FUEL.capacity, ship.fuel + FUEL.refuel * dt);
  if (distance(ship, world.probe) < 310) world.probeVisible = true;
  const site = nearestSite(world);
  if (input.scan && site && distance(ship, site) <= scanRange(site)) {
    if (world.scan.id !== site.id) world.scan = { id: site.id, progress: 0 };
    world.scan.progress += dt / TIMINGS.scan;
    if (world.scan.progress >= 1) scanPlanet(world, site);
  } else world.scan = { id: null, progress: 0 };
  if (ship.fuel < FUEL.warning && world.tick % 180 === 0) world.events.push('lowFuel');
  if (ship.fuel <= 0 && !world.docked && distance(ship, world.home) >= 105) { world.status = 'gameover'; world.events.push('gameover'); }
}
