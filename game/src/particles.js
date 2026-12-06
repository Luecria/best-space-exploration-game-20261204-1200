export const createParticles = () => [];
export function spawnTrail(world, x, y, vx, vy, boosting) {
  const n = boosting ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const a = world.ship.angle + Math.PI + (world.rng() - 0.5) * 0.5;
    const speed = 25 + world.rng() * 45;
    world.particles.push({ kind: 'trail', x, y, vx: vx * 0.2 + Math.cos(a) * speed, vy: vy * 0.2 + Math.sin(a) * speed, life: 0.5, max: 0.5, radius: boosting ? 3 : 2 });
  }
}
export function spawnSparks(world, x, y) {
  for (let i = 0; i < 12; i++) {
    const a = world.rng() * Math.PI * 2, s = 35 + world.rng() * 95;
    world.particles.push({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5, max: 0.5, radius: 2 });
  }
}
export function spawnPulse(world, x, y) {
  world.particles.push({ kind: 'pulse', x, y, vx: 0, vy: 0, life: 0.65, max: 0.65, radius: 15 });
}
export function stepParticles(world, dt) {
  for (const p of world.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.kind === 'pulse') p.radius += dt * 180; }
  world.particles = world.particles.filter(p => p.life > 0);
}
export function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    if (p.kind === 'pulse') { ctx.strokeStyle = '#eac679'; ctx.lineWidth = 2; ctx.stroke(); }
    else { ctx.fillStyle = p.kind === 'spark' ? '#ffb46c' : world.boosting ? '#a6f5ff' : '#73cfdd'; ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}
