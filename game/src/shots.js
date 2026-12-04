import { STEP } from './config.js';
import { createWorld, startMission, stepWorld, distance, surveyCount } from './world.js';
// Staging uses actual thrust, braking, fuel and scanning; no discoveries or totals are fabricated.
export function autopilotInput(world) {
  const ship = world.ship;
  const candidates = world.planets.filter(p => !p.surveyed);
  if (!world.derelict.surveyed) candidates.push(world.derelict);
  if (!candidates.length) candidates.push(world.probe);
  let target = candidates.sort((a, b) => distance(ship, a) - distance(ship, b))[0];
  if (ship.fuel < 18 || (world.docked && ship.fuel < 96)) target = world.home;
  world.beacon = target.id;
  const dx = target.x - ship.x, dy = target.y - ship.y, d = Math.hypot(dx, dy);
  const stop = target.id === 'home' ? 45 : target.radius + 55;
  const desiredSpeed = Math.min(185, Math.max(0, (d - stop) * 1.6));
  const vx = dx / (d || 1) * desiredSpeed - ship.vx, vy = dy / (d || 1) * desiredSpeed - ship.vy;
  const angle = Math.atan2(vy, vx);
  const delta = Math.atan2(Math.sin(angle - ship.angle), Math.cos(angle - ship.angle));
  return { left: delta < -0.035, right: delta > 0.035,
    thrust: Math.abs(delta) < 0.25 && Math.hypot(vx, vy) > 18 && d > stop,
    brake: d < stop + 65 || Math.abs(delta) > 1.3, scan: true };
}
export function stageShot(name, world) {
  Object.assign(world, createWorld(world.seed));
  if (name === 'start') return world;
  startMission(world);
  let afterDiscovery = 0;
  for (let frame = 0; frame < 60 * 600 && world.status === 'playing'; frame++) {
    stepWorld(world, autopilotInput(world), STEP);
    if (name === 'play' && surveyCount(world) >= 3) {
      afterDiscovery++;
      if (afterDiscovery > 105 && world.thrusting) break;
    }
  }
  return world;
}
