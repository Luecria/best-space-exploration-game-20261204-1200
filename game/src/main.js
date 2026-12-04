import { STEP } from './config.js';
import { createWorld, startMission, stepWorld, sites } from './world.js';
import { createInput } from './input.js';
import { render, pointerToScreen, mapPoint } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
const canvas = document.querySelector('#game'), context = canvas.getContext('2d');
const params = new URLSearchParams(location.search), seed = params.get('seed') ?? 1;
const world = createWorld(seed), audio = createAudio();
let staged = ['start', 'play', 'end'].includes(params.get('shot'));
if (staged) stageShot(params.get('shot'), world);
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr); canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize); resize();
function action(code) {
  if (code !== 'blur') audio.unlock();
  if (code === 'KeyM') { audio.toggle(); return; }
  if (code === 'Enter' || code === 'Space') {
    staged = false;
    if (['complete', 'gameover'].includes(world.status)) Object.assign(world, createWorld(seed));
    startMission(world);
  }
  if (code === 'KeyP' || code === 'Escape') {
    staged = false;
    if (world.status === 'playing') world.status = 'paused'; else if (world.status === 'paused') world.status = 'playing';
  }
  if (code === 'blur' && world.status === 'playing' && !staged) world.status = 'paused';
}
const input = createInput(canvas, action, (x, y) => {
  audio.unlock(); const p = pointerToScreen(canvas, x, y);
  if (world.status === 'title' && p.x >= 77 && p.x <= 377 && p.y >= 610 && p.y <= 668) { action('Enter'); return; }
  const candidates = [...sites(world).filter(s => s.id !== 'probe' || world.probeVisible), world.home];
  const target = candidates.find(site => { const q = mapPoint(site); return Math.hypot(q.x - p.x, q.y - p.y) < Math.max(24, site.radius * 0.38 + 12); });
  if (target) world.beacon = target.id;
});
let previous, accumulator = 0;
function frame(timestamp) {
  const elapsed = previous === undefined ? 0 : Math.min((timestamp - previous) / 1000, 0.1); previous = timestamp;
  if (!staged) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      stepWorld(world, input.read(), STEP); audio.update(world); accumulator -= STEP;
    }
  }
  render(context, canvas, world, staged ? world.time : timestamp / 1000, audio.muted);
  window.__shotReady = true;
  requestAnimationFrame(frame);
}
window.__game = { world, step: stepWorld, stageShot: name => { staged = true; return stageShot(name, world); }, resume: () => { staged = false; }, input, audio };
requestAnimationFrame(frame);
