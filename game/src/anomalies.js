import { ANOMALIES, FIELD } from './config.js';
import { between } from './random.js';
export function createAnomalies(rng) {
  return ANOMALIES.map((a, i) => {
    const angle = between(rng, -Math.PI, Math.PI);
    return { ...a, x: [1470, 540, 1940][i] + between(rng, -75, 75), y: [1080, 650, 1450][i] + between(rng, -75, 75), vx: Math.cos(angle) * 6, vy: Math.sin(angle) * 6, surveyed: false };
  });
}
export function stepAnomalies(world, dt) {
  for (const a of world.anomalies) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    for (const [pos, vel, limit] of [['x', 'vx', FIELD.width], ['y', 'vy', FIELD.height]]) {
      if (a[pos] < 45 || a[pos] > limit - 45) { a[pos] = Math.max(45, Math.min(limit - 45, a[pos])); a[vel] *= -1; }
    }
  }
}
export const anomalySites = world => world.anomalies;
