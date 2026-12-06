import { STEP } from './config.js';
import { createWorld, startMission, stepWorld, sites, distance } from './world.js';
import { render, SCREEN, MAP, pointerToScreen } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search), seed = params.get('seed') || '1';
const world = createWorld(/^-?\d+$/.test(seed) ? Number(seed) : seed), audio = createAudio();
let staged = ['start', 'play', 'anomaly', 'end'].includes(params.get('shot'));
function resume() { staged = false; if (world.status === 'paused') world.status = 'playing'; }
const input = createInput(canvas, code => {
  audio.unlock();
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(code)) staged = false;
  if (code === 'KeyM') audio.toggle();
  if (code === 'Enter' || code === 'Space') { if (world.status === 'complete' || world.status === 'gameover') Object.assign(world, createWorld(world.seed)); startMission(world); resume(); }
  if (code === 'KeyP' || code === 'Escape') { if (world.status === 'playing') world.status = 'paused'; else resume(); }
  if (code === 'Blur' && world.status === 'playing') world.status = 'paused';
}, event => {
  audio.unlock(); if (world.status === 'title') { staged = false; startMission(world); return; }
  const p = pointerToScreen(canvas, event), point = { x: (p.x - MAP.x) / MAP.scale, y: (p.y - MAP.y) / MAP.scale };
  const targets = [...sites(world).filter(s => s !== world.probe || world.probeVisible), ...world.anomalies, world.home];
  const nearest = targets.sort((a, b) => distance(point, a) - distance(point, b))[0];
  if (distance(point, nearest) < nearest.radius + 55) world.beacon = nearest.id;
});
function resize() { const dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = SCREEN.width * dpr; canvas.height = SCREEN.height * dpr; const scale = Math.min(innerWidth / SCREEN.width, innerHeight / SCREEN.height); canvas.style.width = `${SCREEN.width * scale}px`; canvas.style.height = `${SCREEN.height * scale}px`; }
window.addEventListener('resize', resize); resize();
if (['start', 'play', 'anomaly', 'end'].includes(params.get('shot'))) stageShot(params.get('shot'), world);
window.__game = { world, step: stepWorld, stageShot, resume, input, audio };
let previous, accumulator = 0;
function frame(now) { if (previous !== undefined) accumulator += Math.min((now - previous) / 1000, 0.1); previous = now; while (accumulator >= STEP) { if (!staged) { stepWorld(world, input.read(), STEP); audio.update(world); } accumulator -= STEP; } render(ctx, canvas, world, now / 1000, audio.muted); window.__shotReady = true; requestAnimationFrame(frame); }
requestAnimationFrame(frame);
