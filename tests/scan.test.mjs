import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, startMission, scanPlanet, stepWorld, cargoTotal } from '../game/src/world.js';
test('scan validates range, awards resource once, logs time and marks survey', () => {
  const world = createWorld(); startMission(world); const planet = world.planets[0];
  assert.equal(scanPlanet(world, planet), false);
  world.ship.x = planet.x; world.ship.y = planet.y; world.time = 12;
  assert.equal(scanPlanet(world, planet), true);
  assert.equal(world.cargo[planet.resource], planet.amount); assert.ok(planet.surveyed);
  assert.equal(world.log.length, 1); assert.equal(world.log[0].time, 12);
  assert.equal(scanPlanet(world, planet), false); assert.equal(cargoTotal(world), planet.amount);
});
test('holding E completes a scan and leaving range cancels progress', () => {
  const world = createWorld(); startMission(world); const planet = world.planets[0];
  Object.assign(world.ship, { x: planet.x, y: planet.y });
  stepWorld(world, { scan: true }); assert.ok(world.scan.progress > 0);
  world.ship.x = 1200; world.ship.y = 980; stepWorld(world, { scan: true }); assert.equal(world.scan.progress, 0);
  world.ship.x = planet.x; world.ship.y = planet.y;
  for (let i = 0; i < 60; i++) stepWorld(world, { scan: true });
  assert.ok(planet.surveyed); assert.equal(world.log.length, 1);
});
test('six worlds are insufficient until lost probe is recovered', () => {
  const world = createWorld(); startMission(world);
  for (const planet of world.planets) {
    world.ship.x = planet.x; world.ship.y = planet.y; scanPlanet(world, planet);
  }
  assert.equal(world.status, 'playing');
  world.ship.x = world.probe.x; world.ship.y = world.probe.y; scanPlanet(world, world.probe);
  assert.equal(world.status, 'complete'); assert.equal(world.log.length, 7); assert.ok(world.events.includes('complete'));
});
