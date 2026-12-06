import { createWorld, startMission, stepWorld, distance, surveyCount, scanRange } from './world.js';
import { STEP } from './config.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function autopilotInput(w) {
  const s = w.ship;
  if (s.fuel < 18 || s.hull < 35) w.autopilotRefuel = true;
  if (w.autopilotRefuel && w.docked && s.fuel > 96 && s.hull > 80) w.autopilotRefuel = false;
  let target;
  if (w.autopilotRefuel) target = w.home;
  else {
    const candidates = w.planets.filter(p => !p.surveyed);
    if (!candidates.length) candidates.push(!w.derelict.surveyed ? w.derelict : w.probe);
    const nearby = w.anomalies.filter(a => !a.surveyed && (distance(s, a) < 450 || a.id === w.autopilotAnomaly));
    const sticky = [...candidates, ...nearby].find(p => p.id === w.autopilotTarget);
    target = sticky || [...candidates, ...nearby].sort((a, b) => distance(s, a) - distance(s, b))[0];
    w.autopilotTarget = target.id;
  }
  const d = distance(s, target), isHome = target === w.home;
  const arrival = isHome ? 25 : Math.max(20, scanRange(target) - 55);
  const desiredSpeed = Math.min(185, Math.max(0, (d - arrival) * 1.5));
  let vx = (target.x - s.x) / Math.max(d, 1) * desiredSpeed + (target.vx || 0);
  let vy = (target.y - s.y) / Math.max(d, 1) * desiredSpeed + (target.vy || 0);
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > 35 && d > arrival + 70) {
    const nx = s.vx / speed, ny = s.vy / speed;
    const obstacle = w.asteroids.find(a => { const dx = a.x - s.x, dy = a.y - s.y, ahead = dx * nx + dy * ny; return ahead > 0 && ahead < 140 && Math.abs(dx * ny - dy * nx) < a.radius + 28; });
    if (obstacle) { const side = ((obstacle.x - s.x) * -ny + (obstacle.y - s.y) * nx) > 0 ? -1 : 1; vx += -ny * 135 * side; vy += nx * 135 * side; }
  }
  const ex = vx - s.vx, ey = vy - s.vy;
  const error = wrap(Math.atan2(ey, ex) - s.angle);
  const inRange = !isHome && d <= scanRange(target) - 8;
  return { left: error < -0.035, right: error > 0.035, thrust: Math.abs(error) < 0.22 && Math.hypot(ex, ey) > 12 && !(isHome && w.docked), brake: (Math.abs(error) > 0.7 && speed > 45) || (d < arrival + 35 && speed > (isHome ? 12 : 18)), scan: true, boost: false, inRange };
}
export function stageShot(name, world) {
  Object.assign(world, createWorld(world.seed));
  if (name === 'start') return world;
  startMission(world);
  let discoveryTime = null, afterThree = null;
  for (let frame = 0; frame < 60 * 900 && world.status === 'playing'; frame++) {
    if (name === 'anomaly' && !world.log.some(e => e.id.startsWith('anomaly'))) {
      // This route explicitly seeks the closest bonus contact; flight uses identical physics.
      const a = world.anomalies.filter(a => !a.surveyed).sort((a, b) => distance(world.ship, a) - distance(world.ship, b))[0];
      world.autopilotAnomaly = a.id;
      world.autopilotTarget = a.id;
    }
    const input = autopilotInput(world);
    stepWorld(world, input, STEP);
    if (name === 'play' && surveyCount(world) >= 3) {
      afterThree ??= world.time;
      if (world.time - afterThree > 0.7 && world.thrusting) break;
    }
    if (name === 'anomaly' && world.log.some(e => e.id.startsWith('anomaly'))) {
      discoveryTime ??= world.time;
      if (world.time - discoveryTime >= 0.6) break;
    }
  }
  return world;
}
