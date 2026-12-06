import { FIELD, TIMINGS } from './config.js';
import { sites, nearestSite, distance, surveyCount, cargoTotal, scanRange } from './world.js';
import { drawParticles } from './particles.js';
export const SCREEN = { width: 1440, height: 900 };
export const MAP = { x: 42, y: 106, scale: 0.4, width: 960, height: 720 };
const C = { ink: '#060c18', panel: '#0b1524', border: '#223544', text: '#e4edf0', faint: '#8298a8', teal: '#8de0d0', gold: '#eac679' };
export const mapPoint = p => ({ x: MAP.x + p.x * MAP.scale, y: MAP.y + p.y * MAP.scale });
export function pointerToScreen(canvas, event) { const rect = canvas.getBoundingClientRect(); return { x: (event.clientX - rect.left) * SCREEN.width / rect.width, y: (event.clientY - rect.top) * SCREEN.height / rect.height }; }
export function clockText(seconds) { const n = Math.floor(seconds); return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; }
function text(ctx, value, x, y, size = 12, color = C.text, font = 'monospace', align = 'left') { ctx.font = `${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(value, x, y); ctx.textAlign = 'left'; }
function line(ctx, x, y, xx, yy, color = C.border) { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(xx, yy); ctx.stroke(); }
function circle(ctx, x, y, r, color, stroke = false) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx[stroke ? 'strokeStyle' : 'fillStyle'] = color; ctx[stroke ? 'stroke' : 'fill'](); }
function wrap(ctx, str, x, y, width, size = 12, color = C.faint, height = 19) { ctx.font = `${size}px monospace`; let row = ''; for (const word of str.split(' ')) { if (ctx.measureText(`${row} ${word}`).width > width && row) { text(ctx, row, x, y, size, color); y += height; row = word; } else row += (row ? ' ' : '') + word; } if (row) text(ctx, row, x, y, size, color); return y + height; }
function panel(ctx, x, y, w, h) { ctx.fillStyle = 'rgba(10,21,35,0.9)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = C.border; ctx.strokeRect(x + 0.5, y + 0.5, w, h); }
function bar(ctx, label, value, x, y, color) { text(ctx, label, x, y, 10, C.faint); text(ctx, `${Math.ceil(value)}%`, x + 149, y, 13, color, 'monospace', 'right'); for (let i = 0; i < 15; i++) { ctx.fillStyle = value > i * 100 / 15 ? color : '#23303b'; ctx.fillRect(x + i * 10, y + 10, 7, 8); } }
function drawPlanet(ctx, p, t) {
  const { x, y } = mapPoint(p), r = p.radius * MAP.scale;
  if (p.id === 'orison') { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.3); ctx.strokeStyle = '#bda37d66'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.65, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 1.8); glow.addColorStop(0, `${p.color}25`); glow.addColorStop(1, `${p.color}00`); circle(ctx, x, y, r * 1.8, glow);
  const g = ctx.createRadialGradient(x - r * 0.42, y - r * 0.45, 1, x + r * 0.3, y + r * 0.2, r * 1.4); g.addColorStop(0, '#f3e8cb'); g.addColorStop(0.25, p.color); g.addColorStop(1, '#0d1827');
  circle(ctx, x, y, r, g); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  for (let i = 0; i < 5; i++) { ctx.strokeStyle = i % 2 ? '#ffffff18' : '#050a2030'; ctx.lineWidth = 3 + i; ctx.beginPath(); ctx.ellipse(x - 8, y - r + i * r * 0.45, r * 1.5, r * 0.22, -0.2, 0, Math.PI * 2); ctx.stroke(); }
  if (p.id === 'kharis' || p.id === 'selene') for (let i = 0; i < 6; i++) { const a = i * 2.4; circle(ctx, x + Math.cos(a) * r * 0.65, y + Math.sin(a) * r * 0.5, 3 + i % 3, '#14253740'); }
  ctx.restore();
  if (p.surveyed) { circle(ctx, x, y, r + 5, '#8de0d055', true); text(ctx, '✓', x + r + 5, y - r, 14, C.teal); }
  text(ctx, p.name, x, y + r + 21, 13, p.surveyed ? C.teal : C.text, 'monospace', 'center'); text(ctx, p.type, x, y + r + 35, 8, C.faint, 'monospace', 'center');
}
function drawMap(ctx, w, t) {
  for (const p of w.stars) { const a = mapPoint(p); ctx.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.5 + p.phase)); circle(ctx, a.x, a.y, p.radius * 0.65, '#b3c6dc'); } ctx.globalAlpha = 1;
  const sun = mapPoint({ x: 1200, y: 880 });
  ctx.save(); ctx.setLineDash([3, 8]); ctx.strokeStyle = '#7695aa1b';
  for (const p of w.planets) { ctx.beginPath(); ctx.ellipse(sun.x, sun.y, p.orbit * MAP.scale, p.orbit * 0.73 * MAP.scale, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.restore();
  for (const a of w.asteroids) { const p = mapPoint(a); circle(ctx, p.x, p.y, a.radius * MAP.scale, `rgba(148,145,146,${0.3 + a.shade * 0.4})`); }
  const glow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, 100); glow.addColorStop(0, '#ffe3a1aa'); glow.addColorStop(0.12, '#efc27b44'); glow.addColorStop(1, '#efc27b00'); circle(ctx, sun.x, sun.y, 100, glow); circle(ctx, sun.x, sun.y, 7, '#fff1c6'); text(ctx, 'HELIOS', sun.x, sun.y - 20, 9, '#c9b98a', 'monospace', 'center');
  for (const p of w.planets) drawPlanet(ctx, p, t);
  for (const a of w.anomalies) {
    const p = mapPoint(a), r = 7 + Math.sin(t * 2 + a.x) * 1.2;
    if (!a.surveyed) {
      ctx.save(); ctx.lineWidth = 1.5;
      circle(ctx, p.x, p.y, 20 + 4 * Math.sin(t * 2), C.gold, true);
      ctx.restore();
    }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4); ctx.strokeStyle = a.surveyed ? '#eac67966' : C.gold; ctx.lineWidth = 1.5; ctx.strokeRect(-r, -r, r * 2, r * 2); ctx.restore(); circle(ctx, p.x, p.y, 2, C.gold);
    text(ctx, a.name, p.x, p.y - 32, 10, C.gold, 'monospace', 'center');
  }
  const home = mapPoint(w.home); ctx.strokeStyle = C.teal; ctx.lineWidth = 1.5; ctx.strokeRect(home.x - 10, home.y - 6, 20, 12); line(ctx, home.x - 15, home.y, home.x + 15, home.y, C.teal); circle(ctx, home.x, home.y, 17, '#8de0d033', true); text(ctx, 'WAYFARER DOCK', home.x + 24, home.y + 4, 9, C.teal);
  const der = mapPoint(w.derelict); ctx.save(); ctx.translate(der.x, der.y); ctx.rotate(0.4); ctx.strokeStyle = '#9caebd'; ctx.strokeRect(-7, -7, 14, 14); ctx.fillStyle = '#506779'; ctx.fillRect(-17, -3, 9, 6); ctx.fillRect(8, -3, 9, 6); ctx.restore(); text(ctx, 'THE QUIET ARRAY', der.x, der.y - 26, 10, w.derelict.surveyed ? C.teal : C.faint, 'monospace', 'center');
  if (w.probeVisible) { const p = mapPoint(w.probe); circle(ctx, p.x, p.y, 5, C.teal, true); line(ctx, p.x - 10, p.y, p.x + 10, p.y, C.teal); text(ctx, 'LARK-7', p.x, p.y - 15, 10, C.teal, 'monospace', 'center'); }
  const ship = mapPoint(w.ship), target = [...sites(w), ...w.anomalies, w.home].find(p => p.id === w.beacon);
  if (target) { const p = mapPoint(target); ctx.save(); ctx.setLineDash([4, 6]); line(ctx, ship.x, ship.y, p.x, p.y, '#8de0d080'); ctx.restore(); circle(ctx, p.x, p.y, target.radius * MAP.scale + 12, C.teal, true); text(ctx, `${Math.round(distance(w.ship, target))} km`, (ship.x + p.x) / 2, (ship.y + p.y) / 2 - 10, 10, C.teal); }
  ctx.save(); ctx.translate(MAP.x, MAP.y); ctx.scale(MAP.scale, MAP.scale); drawParticles(ctx, w); ctx.restore();
  if (w.scan.id) { const site = [...sites(w), ...w.anomalies].find(p => p.id === w.scan.id); const p = mapPoint(site); ctx.lineWidth = 3; ctx.strokeStyle = C.teal; ctx.beginPath(); ctx.arc(p.x, p.y, site.radius * MAP.scale + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w.scan.progress / TIMINGS.scan); ctx.stroke(); }
  line(ctx, ship.x, ship.y, ship.x + w.ship.vx * 0.13, ship.y + w.ship.vy * 0.13, '#8de0d055');
  ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(w.ship.angle);
  if (w.thrusting) { const len = (w.boosting ? 35 : 21) + Math.sin(t * 38) * 4; ctx.fillStyle = w.boosting ? '#a6f5ff' : '#efbd76'; ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(-len, 0); ctx.lineTo(-7, 4); ctx.fill(); }
  ctx.fillStyle = w.time < w.hullHitUntil ? '#ffb081' : '#d7f1ed'; ctx.strokeStyle = '#89c3c3'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  text(ctx, '01 / HELIOS REACH', 56, 125, 10, C.faint); text(ctx, 'UNEXPLORED SECTOR · 2400 × 1800', 56, 800, 9, '#627c90'); text(ctx, 'THE OUTER BELT', 796, 794, 9, '#8e8c8f');
}
function minimap(ctx, w) {
  panel(ctx, 1050, 120, 348, 245); text(ctx, 'SYSTEM OVERVIEW', 1070, 148, 12, C.teal); text(ctx, 'H–07', 1376, 148, 10, C.faint, 'monospace', 'right');
  const point = a => ({ x: 1077 + a.x * 0.12, y: 163 + a.y * 0.10 });
  for (const a of w.asteroids) { const p = point(a); circle(ctx, p.x, p.y, 0.7, '#5c647166'); }
  for (const a of w.planets) { const p = point(a); circle(ctx, p.x, p.y, 2.5, a.surveyed ? C.teal : a.color); }
  for (const a of w.anomalies) { const p = point(a); circle(ctx, p.x, p.y, 2, C.gold); }
  const h = point(w.home); ctx.strokeStyle = C.teal; ctx.strokeRect(h.x - 2, h.y - 2, 4, 4);
  if (w.probeVisible) { const p = point(w.probe); circle(ctx, p.x, p.y, 2, C.teal); }
  const s = point(w.ship); circle(ctx, s.x, s.y, 3, '#ffffff'); circle(ctx, s.x, s.y, 7, '#ffffff66', true);
  text(ctx, '● WORLDS   ◇ ANOMALIES   △ YOU', 1070, 349, 9, C.faint);
}
function hud(ctx, w, muted) {
  text(ctx, 'STARLIGHT /', 42, 36, 17, C.text, 'Georgia'); text(ctx, 'SURVEYOR', 42, 56, 10, C.teal);
  bar(ctx, 'FUEL', w.ship.fuel, 230, 31, w.ship.fuel < 22 ? '#eea573' : C.teal); bar(ctx, 'HULL', w.ship.hull, 414, 31, w.ship.hull < 25 ? '#f08d69' : '#a6b7cf');
  text(ctx, 'CARGO', 610, 31, 10, C.faint); text(ctx, `${cargoTotal(w)} units`, 610, 56, 17);
  text(ctx, 'WORLDS', 752, 31, 10, C.faint); text(ctx, `${surveyCount(w)} / 6`, 752, 56, 17, C.teal);
  text(ctx, `ANOMALIES ${w.anomalies.filter(a => a.surveyed).length} / 3`, 885, 31, 11, C.gold); if (w.boosting) text(ctx, '» BOOST', 885, 56, 16, '#a6f5ff');
  text(ctx, 'MISSION TIME', 1090, 31, 10, C.faint); text(ctx, clockText(w.time), 1090, 56, 19);
  text(ctx, muted ? '[M] MUTED' : '[M] SOUND ON', 1396, 32, 10, C.faint, 'monospace', 'right'); text(ctx, '[P] PAUSE', 1396, 56, 10, C.faint, 'monospace', 'right'); line(ctx, 42, 80, 1398, 80);
  minimap(ctx, w); panel(ctx, 1050, 384, 348, 367); text(ctx, 'DISCOVERY LOG', 1070, 414, 12, C.teal); text(ctx, `${String(w.log.length).padStart(2, '0')} ENTRIES`, 1377, 414, 10, C.faint, 'monospace', 'right');
  if (!w.log.length) { text(ctx, 'The atlas is still unwritten.', 1070, 457, 12); wrap(ctx, 'Approach a world. Hold E to listen. Every discovery begins with a little curiosity.', 1070, 484, 296); }
  w.log.slice(-3).reverse().forEach((e, i) => { const y = 450 + i * 96; text(ctx, clockText(e.time), 1070, y, 9, C.faint); text(ctx, e.name, 1120, y, 12, e.id.startsWith('anomaly') ? C.gold : C.teal); wrap(ctx, e.text, 1070, y + 22, 298, 10, C.faint, 16); });
  const site = nearestSite(w);
  let prompt = w.docked ? 'DOCKED  /  Refueling & repairing hull at Wayfarer' : site ? `HOLD [E] TO SURVEY  /  ${site.name}` : 'Follow your curiosity. Click a contact to set a beacon.';
  if (w.time < w.toastUntil) prompt = w.toast;
  if (w.ship.fuel < 22 && !w.docked) prompt = 'LOW FUEL  /  Return to Wayfarer Dock';
  if (w.ship.hull < 25) prompt = 'LOW HULL  /  Return to Wayfarer for repairs';
  panel(ctx, 1050, 769, 348, 49); text(ctx, w.probe.surveyed ? 'LARK-7  /  RECOVERED' : w.probeVisible ? 'LARK-7  /  SIGNAL LOCATED' : 'LARK-7  /  SIGNAL MISSING', 1070, 799, 11, w.probeVisible ? C.teal : C.faint);
  line(ctx, 42, 827, 1398, 827); text(ctx, prompt, 44, 852, 13, w.ship.hull < 25 ? '#f08d69' : C.teal);
  text(ctx, `${Math.round(Math.hypot(w.ship.vx, w.ship.vy))} km/s  ·  ORE ${w.cargo.ore}  ICE ${w.cargo.ice}  DATA ${w.cargo.data}  RELICS ${w.cargo.relics}`, 1397, 852, 10, C.faint, 'monospace', 'right');
  text(ctx, 'W / ↑ THRUST   SHIFT BOOST   A D / ← → ROTATE   S / ↓ BRAKE   HOLD E SCAN   CLICK NAVIGATE   P PAUSE   M MUTE', 44, 880, 10, '#71899b');
}
function title(ctx) {
  ctx.fillStyle = 'rgba(5,11,22,0.72)'; ctx.fillRect(0, 0, 1440, 900);
  const g = ctx.createLinearGradient(0, 0, 1200, 0); g.addColorStop(0, '#060c18f5'); g.addColorStop(0.6, '#060c18c0'); g.addColorStop(1, '#060c1800'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1440, 900);
  text(ctx, 'WAYFARER EXPEDITION  /  FLIGHT 007', 104, 171, 12, C.teal); line(ctx, 104, 194, 444, 194, '#8de0d055');
  text(ctx, 'Starlight', 98, 316, 99, '#edf0e6', 'Georgia'); text(ctx, 'Surveyor', 98, 412, 99, '#edf0e6', 'Georgia');
  text(ctx, 'A SMALL SHIP. AN UNWRITTEN ATLAS.', 106, 464, 16, C.gold);
  wrap(ctx, 'Six distant worlds. One missing probe. A quiet corner of the universe waiting to be known.', 106, 514, 550, 15, '#a4b6c3', 25);
  ctx.fillStyle = C.teal; ctx.fillRect(106, 608, 306, 52); text(ctx, 'ENTER  /  BEGIN EXPEDITION', 259, 640, 13, '#071820', 'monospace', 'center');
  text(ctx, 'W THRUST   A/D ROTATE   S BRAKE   HOLD E SCAN', 106, 710, 11, C.faint); text(ctx, 'SHIFT OVERDRIVE BOOST   ·   WATCH YOUR FUEL', 106, 736, 11, C.faint); text(ctx, 'AVOID THE BELT   ·   REPAIR HULL AT WAYFARER', 106, 762, 11, C.faint); text(ctx, '3 DRIFTING ANOMALIES   ·   FOLLOW THE GOLD SIGNALS', 106, 788, 11, C.gold);
  panel(ctx, 1008, 564, 337, 202); text(ctx, 'YOUR MISSION', 1033, 597, 12, C.teal); text(ctx, '01   Survey six uncharted worlds', 1033, 636, 12); text(ctx, '02   Trace the Quiet Array signal', 1033, 670, 12); text(ctx, '03   Bring Lark-7 back to the light', 1033, 704, 12); text(ctx, 'BONUS / Listen for wandering stories', 1033, 741, 10, C.gold);
  text(ctx, 'HELIOS REACH  /  EXPLORATION CLASS VESSEL', 106, 861, 10, '#61798c'); text(ctx, 'SURVEYOR v2.0', 1344, 861, 10, C.faint, 'monospace', 'right');
}
function endScreen(ctx, w) {
  ctx.fillStyle = '#060c18eb'; ctx.fillRect(0, 0, 1440, 900);
  const success = w.status === 'complete'; text(ctx, success ? 'EXPEDITION COMPLETE' : 'SIGNAL LOST', 100, 90, 13, success ? C.teal : '#f08d69');
  text(ctx, success ? 'The atlas remembers.' : 'Silence, among the stars.', 96, 165, 57, C.text, 'Georgia');
  text(ctx, success ? 'Six worlds charted. Lark-7 recovered. A universe a little less unknown.' : w.ship.hull <= 0 ? 'Hull breached. The Surveyor drifts silent.' : 'Fuel exhausted. The Surveyor drifts silent.', 100, 207, 14, C.faint);
  line(ctx, 100, 240, 1340, 240); text(ctx, 'THE DISCOVERY ARCHIVE', 100, 275, 12, C.teal);
  w.log.forEach((e, i) => { const col = i >= 6 ? 1 : 0, row = i % 6, x = 100 + col * 625, y = 316 + row * 70; text(ctx, clockText(e.time), x, y, 10, C.faint); text(ctx, e.name, x + 60, y, 15, e.id.startsWith('anomaly') ? C.gold : C.text); text(ctx, `+${e.amount} ${e.resource}`, x + 544, y, 10, C.teal, 'monospace', 'right'); wrap(ctx, e.text, x + 60, y + 22, 489, 10, C.faint, 15); });
  panel(ctx, 725, 636, 615, 95); text(ctx, `WORLDS ${surveyCount(w)} / 6     CARGO ${cargoTotal(w)}     TIME ${clockText(w.time)}`, 751, 672, 14, C.teal); text(ctx, `ANOMALIES ${w.anomalies.filter(a => a.surveyed).length} / 3     FUEL ${Math.ceil(w.ship.fuel)}%     HULL ${Math.ceil(w.ship.hull)}%`, 751, 704, 11, C.faint);
  line(ctx, 100, 777, 1340, 777); text(ctx, '[ ENTER / SPACE ]  FLY ANOTHER EXPEDITION', 100, 822, 13, C.gold); text(ctx, 'There is always more sky.', 1340, 822, 20, C.faint, 'Georgia', 'right');
}
export function render(ctx, canvas, world, visualTime = 0, muted = false) {
  ctx.setTransform(canvas.width / SCREEN.width, 0, 0, canvas.height / SCREEN.height, 0, 0); ctx.fillStyle = C.ink; ctx.fillRect(0, 0, 1440, 900);
  for (const [x, y, r, color] of [[380, 310, 580, '#37396125'], [905, 625, 490, '#164c5428']]) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, '#060c1800'); circle(ctx, x, y, r, g); }
  drawMap(ctx, world, visualTime);
  if (world.status === 'title') title(ctx); else { hud(ctx, world, muted); if (world.status === 'complete' || world.status === 'gameover') endScreen(ctx, world); }
  if (world.status === 'paused') { ctx.fillStyle = '#060c18ce'; ctx.fillRect(0, 0, 1440, 900); text(ctx, 'Between the stars.', 720, 410, 59, C.text, 'Georgia', 'center'); text(ctx, 'EXPEDITION PAUSED', 720, 465, 13, C.teal, 'monospace', 'center'); text(ctx, '[ P / ESC / ENTER ]  RESUME', 720, 522, 12, C.faint, 'monospace', 'center'); }
}
