import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, startMission, stepWorld, scanPlanet, scanRange, surveyCount } from '../game/src/world.js';
import { STEP } from '../game/src/config.js';
function mission() { const w = createWorld(1); startMission(w); return w; }
test('scan requires range, completes after 0.85 seconds and awards only once', () => {
  const w = mission(), p = w.planets[0];
  assert.equal(scanPlanet(w, p), false);
  Object.assign(w.ship, { x: p.x + scanRange(p) - 1, y: p.y });
  for (let i = 0; i < 50; i++) stepWorld(w, { scan: true }, STEP);
  assert.equal(p.surveyed, false); assert.equal(w.cargo.ore, 0);
  stepWorld(w, { scan: true }, STEP);
  assert.equal(p.surveyed, true); assert.equal(w.cargo.ore, 24); assert.equal(w.log.length, 1);
  assert.equal(w.log[0].text, p.text); assert.ok(w.log[0].time > 0);
  assert.equal(scanPlanet(w, p), false); assert.equal(w.cargo.ore, 24);
});
test('leaving range or releasing E cancels scan progress', () => {
  const w = mission(), p = w.planets[0]; Object.assign(w.ship, { x: p.x, y: p.y });
  stepWorld(w, { scan: true }, 0.4); assert.ok(w.scan.progress > 0);
  w.ship.x += scanRange(p) + 20; stepWorld(w, { scan: true }, STEP);
  assert.equal(w.scan.progress, 0); assert.equal(w.scan.id, null);
  w.ship.x = p.x; stepWorld(w, { scan: true }, 0.4); stepWorld(w, {}, STEP); assert.equal(w.scan.progress, 0);
});
test('six planets still need the lost probe; derelict reveals it', () => {
  const w = mission();
  for (const p of w.planets) { Object.assign(w.ship, { x: p.x, y: p.y }); assert.equal(scanPlanet(w, p), true); }
  assert.equal(surveyCount(w), 6); assert.equal(w.status, 'playing');
  Object.assign(w.ship, { x: w.derelict.x, y: w.derelict.y }); scanPlanet(w, w.derelict); assert.equal(w.probeVisible, true);
  Object.assign(w.ship, { x: w.probe.x, y: w.probe.y }); scanPlanet(w, w.probe); assert.equal(w.status, 'complete'); assert.equal(w.log.length, 8);
});
test('hidden probe cannot be scanned, but proximity reveals it', () => {
  const w = mission(); Object.assign(w.ship, { x: w.probe.x, y: w.probe.y });
  assert.equal(scanPlanet(w, w.probe), false); stepWorld(w, {}, STEP); assert.equal(w.probeVisible, true);
});
