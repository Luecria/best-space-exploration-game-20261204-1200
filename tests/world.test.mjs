import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, startMission, stepWorld } from '../game/src/world.js';
import { stageShot } from '../game/src/shots.js';
test('same seed and controls produce identical complete state', () => {
  const a = createWorld('atlas'), b = createWorld('atlas'); startMission(a); startMission(b);
  for (let i = 0; i < 3600; i++) {
    const input = { thrust: i % 140 < 80, left: i % 100 < 25, brake: i % 90 < 8, scan: true };
    stepWorld(a, input); stepWorld(b, input);
  }
  assert.deepEqual(a, b); assert.notDeepEqual(a.planets, createWorld(123).planets);
});
test('thrust consumes fuel, slow docking replenishes it, distant empty fuel ends run', () => {
  const world = createWorld(); startMission(world); world.ship.x += 300;
  for (let i = 0; i < 60; i++) stepWorld(world, { thrust: true });
  assert.ok(world.ship.fuel < 100); assert.ok(Math.hypot(world.ship.vx, world.ship.vy) > 0);
  Object.assign(world.ship, { x: world.home.x, y: world.home.y, vx: 0, vy: 0, fuel: 20 });
  stepWorld(world); assert.ok(world.ship.fuel > 20); assert.equal(world.docked, true);
  world.ship.x += 400; world.ship.fuel = 0; stepWorld(world); assert.equal(world.status, 'gameover');
});
test('screenshot autopilot earns a midflight scene and full mission with real rules', () => {
  for (const seed of [1, 2, 42]) {
    const play = stageShot('play', createWorld(seed));
    assert.equal(play.status, 'playing'); assert.ok(play.log.length >= 3); assert.ok(play.thrusting);
    const end = stageShot('end', createWorld(seed));
    assert.equal(end.status, 'complete'); assert.equal(end.planets.filter(p => p.surveyed).length, 6);
    assert.ok(end.probe.surveyed); assert.equal(end.log.length, 8); assert.ok(end.time > 0);
  }
});
