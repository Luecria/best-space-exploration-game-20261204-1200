import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, startMission, stepWorld, scanPlanet } from '../game/src/world.js';
import { collideAsteroids } from '../game/src/hazards.js';
import { stageShot } from '../game/src/shots.js';
import { stepAnomalies } from '../game/src/anomalies.js';
import { STEP } from '../game/src/config.js';
function mission(seed = 1) { const w = createWorld(seed); startMission(w); return w; }
test('asteroid impact damages once per immunity window and reflects velocity', () => {
  const w = mission(); w.asteroids = [{ x: 500, y: 500, radius: 9 }]; Object.assign(w.ship, { x: 518, y: 500, vx: -100, vy: 20 });
  assert.equal(collideAsteroids(w), true); assert.equal(w.ship.hull, 95); assert.equal(w.ship.vx, 50); assert.equal(w.ship.vy, 20); assert.ok(w.ship.x > 519); assert.equal(w.particles.length, 12); assert.equal(w.events.at(-1).type, 'hullHit');
  w.ship.x = 518; collideAsteroids(w); assert.equal(w.ship.hull, 95);
  w.time = 1.21; collideAsteroids(w); assert.equal(w.ship.hull, 90);
});
test('docking repairs hull at twenty per second, capped at capacity', () => { const w = mission(); w.ship.hull = 40; stepWorld(w, {}, 1); assert.equal(w.ship.hull, 60); stepWorld(w, {}, 3); assert.equal(w.ship.hull, 100); });
test('zero hull ends the run with hull breach text', () => { const w = mission(); Object.assign(w.ship, { x: 1000, y: 500, hull: 0 }); stepWorld(w, {}, STEP); assert.equal(w.status, 'gameover'); assert.equal(w.toast, 'Hull breached. The Surveyor drifts silent.'); });
test('docking cannot revive a breached hull', () => { const w = mission(); w.ship.hull = 0; stepWorld(w, {}, STEP); assert.equal(w.status, 'gameover'); assert.equal(w.ship.hull, 0); });
test('low hull warnings are spaced at least three seconds apart', () => { const w = mission(); Object.assign(w.ship, { x: 1200, y: 500, hull: 20 }); for (let i = 0; i < 150; i++) stepWorld(w, {}, STEP); assert.equal(w.events.filter(e => e.type === 'lowHull').length, 1); for (let i = 0; i < 60; i++) stepWorld(w, {}, STEP); assert.equal(w.events.filter(e => e.type === 'lowHull').length, 2); });
test('anomalies drift, bounce, award resources once and log discovery', () => {
  const w = mission(), a = w.anomalies[0], x = a.x; stepAnomalies(w, 1); assert.notEqual(a.x, x);
  a.x = 44; a.vx = -6; stepAnomalies(w, STEP); assert.ok(a.vx > 0); Object.assign(w.ship, { x: a.x, y: a.y });
  for (let i = 0; i < 51; i++) stepWorld(w, { scan: true }, STEP);
  assert.equal(a.surveyed, true); assert.equal(w.cargo.data, 14); assert.equal(w.log[0].id, 'anomaly-choir'); assert.equal(w.log[0].text, a.text); assert.equal(scanPlanet(w, a), false); assert.equal(w.status, 'playing');
});
test('boost multiplies thrust by two and fuel drain by 2.5', () => {
  const a = mission(), b = mission(); for (const w of [a, b]) Object.assign(w.ship, { x: 1200, y: 500 }); stepWorld(a, { thrust: true }, STEP); stepWorld(b, { thrust: true, boost: true }, STEP);
  assert.ok(Math.abs((100 - b.ship.fuel) / (100 - a.ship.fuel) - 2.5) < 1e-8); assert.ok(Math.abs(b.ship.vy / a.ship.vy - 2) < 1e-8); assert.equal(b.boosting, true); assert.ok(b.particles.length > a.particles.length);
});
for (const seed of [1, 2, 42]) test(`anomaly screenshot is earned with real flight for seed ${seed}`, () => {
  const w = createWorld(seed); stageShot('anomaly', w); const e = w.log.find(e => e.id.startsWith('anomaly')); assert.ok(e); assert.equal(w.status, 'playing'); assert.ok(w.time - e.time >= 0.6); assert.ok(w.time - e.time < 0.63); assert.ok(w.ship.fuel < 100);
});
