import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, startMission, stepWorld, surveyCount } from '../game/src/world.js';
import { seedNumber, mulberry32 } from '../game/src/random.js';
import { stageShot } from '../game/src/shots.js';
import { STEP } from '../game/src/config.js';
test('seeded world and physics are deterministic including particles and events', () => {
  const a = createWorld(42), b = createWorld(42); startMission(a); startMission(b);
  for (let i = 0; i < 700; i++) { const input = { thrust: i % 13 < 10, right: i % 80 < 12, boost: i % 19 < 4, scan: true }; stepWorld(a, input, STEP); stepWorld(b, input, STEP); }
  assert.deepEqual(a, b); assert.notDeepEqual(createWorld(1), createWorld(2));
  assert.equal(seedNumber(42), 42); assert.equal(seedNumber('hello'), 1335831723); assert.equal(mulberry32(1)(), mulberry32(1)());
});
test('world starts with all required sites, stars and asteroids', () => { const w = createWorld(1); assert.equal(w.stars.length, 560); assert.equal(w.asteroids.length, 190); assert.equal(w.planets.length, 6); assert.equal(w.anomalies.length, 3); assert.equal(w.status, 'title'); stepWorld(w, { thrust: true }, STEP); assert.equal(w.time, 0); });
test('fuel drains under thrust, dock refuels, empty fuel ends an away run', () => {
  const w = createWorld(1); startMission(w); w.ship.x = 1200; w.ship.y = 500; stepWorld(w, { thrust: true }, 1); assert.ok(Math.abs(w.ship.fuel - 99.3) < 1e-8);
  Object.assign(w.ship, { x: w.home.x, y: w.home.y, vx: 0, vy: 0, fuel: 50 }); stepWorld(w, {}, 1); assert.equal(w.ship.fuel, 74);
  w.ship.x = 1200; w.ship.y = 400; w.ship.fuel = 0; stepWorld(w, {}, STEP); assert.equal(w.status, 'gameover');
});
for (const seed of [1, 2, 42]) test(`autopilot earns midflight and full expedition for seed ${seed}`, () => {
  const w = createWorld(seed); stageShot('play', w); assert.equal(w.status, 'playing'); assert.ok(surveyCount(w) >= 3); assert.ok(w.log.length >= 3); assert.equal(w.thrusting, true); assert.ok(w.ship.fuel < 100);
  stageShot('end', w); assert.equal(w.status, 'complete'); assert.equal(surveyCount(w), 6); assert.equal(w.probe.surveyed, true); assert.equal(w.derelict.surveyed, true); assert.ok(w.log.length >= 8); assert.ok(w.ship.hull > 0);
});
