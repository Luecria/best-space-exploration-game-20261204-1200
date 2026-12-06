import { HULL } from './config.js';
import { spawnSparks } from './particles.js';
export function collideAsteroids(world) {
  if (world.time < world.hullHitUntil) return false;
  const s = world.ship;
  for (const rock of world.asteroids) {
    const dx = s.x - rock.x, dy = s.y - rock.y, d = Math.hypot(dx, dy), r = rock.radius + 10;
    if (d >= r) continue;
    const nx = d > 0 ? dx / d : 1, ny = d > 0 ? dy / d : 0;
    const dot = s.vx * nx + s.vy * ny;
    if (dot < 0) { s.vx -= 1.5 * dot * nx; s.vy -= 1.5 * dot * ny; }
    s.x = rock.x + nx * (r + 0.1); s.y = rock.y + ny * (r + 0.1);
    s.hull = Math.max(0, s.hull - HULL.damage); world.hullHitUntil = world.time + HULL.invuln;
    spawnSparks(world, s.x, s.y); world.events.push({ type: 'hullHit', time: world.time });
    return true;
  }
  return false;
}
