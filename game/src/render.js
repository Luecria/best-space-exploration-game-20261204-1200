import { FIELD } from './config.js';
import { sites, nearestSite, distance, scanRange, surveyCount, cargoTotal } from './world.js';
export const SCREEN = { width: 1440, height: 900 };
export const MAP = { x: 28, y: 125, width: 1050, height: 680 };
const INK = '#e4edf2', DIM = '#7f96ad', AQUA = '#86ead3', GOLD = '#e9c78b';
const scale = Math.min(MAP.width / FIELD.width, MAP.height / FIELD.height);
export const mapPoint = p => ({ x: MAP.x + MAP.width / 2 + (p.x - 1200) * scale, y: MAP.y + MAP.height / 2 + (p.y - 900) * scale });
export function pointerToScreen(canvas, x, y) {
  const bounds = canvas.getBoundingClientRect();
  const factor = Math.min(bounds.width / SCREEN.width, bounds.height / SCREEN.height);
  return { x: (x - bounds.left - (bounds.width - SCREEN.width * factor) / 2) / factor,
    y: (y - bounds.top - (bounds.height - SCREEN.height * factor) / 2) / factor };
}
export const clockText = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
function text(ctx, value, x, y, size = 12, color = DIM, font = 'monospace') {
  ctx.fillStyle = color; ctx.font = `${size}px ${font}`; ctx.fillText(value, x, y);
}
function line(ctx, x, y, ex, ey, color = '#26384b') {
  ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
}
function circle(ctx, x, y, radius, fill, stroke) {
  ctx.beginPath(); ctx.arc(x, y, Math.max(0, radius), 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}
function panel(ctx, x, y, w, h, fill = '#0b1524ee') {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#26394b'; ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}
function wrap(ctx, value, x, y, width, size = 12, color = DIM, leading = 18) {
  ctx.font = `${size}px monospace`; ctx.fillStyle = color;
  let row = '';
  for (const word of value.split(' ')) {
    if (ctx.measureText(row + word).width > width && row) { ctx.fillText(row.trim(), x, y); y += leading; row = ''; }
    row += word + ' ';
  }
  ctx.fillText(row.trim(), x, y); return y + leading;
}
function nebula(ctx, x, y, r, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color); gradient.addColorStop(1, '#080d1900');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1440, 900);
}
function drawBackground(ctx, world, visualTime) {
  ctx.fillStyle = '#070d19'; ctx.fillRect(0, 0, 1440, 900);
  nebula(ctx, 750, 360, 580, '#16485845'); nebula(ctx, 290, 650, 400, '#42306c30');
  for (const star of world.stars) {
    const x = star.x / FIELD.width * 1440, y = star.y / FIELD.height * 900;
    ctx.globalAlpha = 0.25 + star.glow * 0.5 + Math.sin(visualTime * 0.5 + star.x) * 0.08;
    circle(ctx, x, y, star.size * 0.65, '#d6e5f1');
    if (star.glow > 0.985) { line(ctx, x - 4, y, x + 4, y, '#a7c7d9'); line(ctx, x, y - 4, x, y + 4, '#a7c7d9'); }
  }
  ctx.globalAlpha = 1;
}
function drawOrbits(ctx, world) {
  const center = mapPoint({ x: 1200, y: 880 });
  for (const r of [510, 670, 850, 1050, 1150]) {
    ctx.beginPath(); ctx.ellipse(center.x, center.y, r * scale, r * scale * 0.73, 0, 0, Math.PI * 2);
    ctx.strokeStyle = r > 1000 ? '#3d4c582e' : '#4d7a8d20'; ctx.setLineDash([3, 8]); ctx.stroke(); ctx.setLineDash([]);
  }
  line(ctx, MAP.x, center.y, MAP.x + MAP.width, center.y, '#23344438');
  line(ctx, center.x, MAP.y, center.x, MAP.y + MAP.height, '#23344438');
  for (const asteroid of world.asteroids) {
    const p = mapPoint(asteroid);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(asteroid.angle);
    ctx.fillStyle = asteroid.shade > 0.6 ? '#68757b88' : '#42535b77';
    ctx.beginPath(); const r = asteroid.radius * scale;
    ctx.moveTo(-r, -r * 0.3); ctx.lineTo(-r * 0.4, -r); ctx.lineTo(r, -r * 0.5); ctx.lineTo(r * 0.7, r); ctx.lineTo(-r * 0.5, r * 0.7); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  text(ctx, 'THE SHATTERED REACH', 754, 153, 10, '#7b8b9266');
}
function drawPlanet(ctx, planet, index, time) {
  const p = mapPoint(planet), r = planet.radius * scale;
  circle(ctx, p.x, p.y, r + 8, null, planet.surveyed ? '#86ead35c' : '#7493a42a');
  if (planet.id === 'orison') {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-0.4);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.85, r * 0.46, 0, 0, Math.PI * 2); ctx.strokeStyle = '#d1b78560'; ctx.lineWidth = 9; ctx.stroke(); ctx.restore();
  }
  const gradient = ctx.createRadialGradient(p.x - r * 0.45, p.y - r * 0.5, 0, p.x + r * 0.2, p.y + r * 0.1, r * 1.15);
  gradient.addColorStop(0, '#f0e2c8'); gradient.addColorStop(0.27, planet.color); gradient.addColorStop(1, '#0b1424');
  circle(ctx, p.x, p.y, r, gradient);
  ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.clip();
  for (let i = 0; i < 13; i++) {
    const yy = p.y - r + i * r * 0.17;
    ctx.beginPath(); ctx.moveTo(p.x - r, yy);
    ctx.bezierCurveTo(p.x - r / 2, yy + Math.sin(i * 3 + index) * 13, p.x + r / 2, yy - 10, p.x + r, yy + 3);
    ctx.strokeStyle = i % 2 ? '#06132b44' : '#f5eadc27'; ctx.lineWidth = i % 3 + 2; ctx.stroke();
  }
  if (planet.id === 'kharis' || planet.id === 'selene') {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + index, rr = r * (0.25 + (i % 3) * 0.2);
      circle(ctx, p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, r * (0.06 + i % 2 * 0.07), '#0a18362c', '#d4e5e31f');
    }
  }
  ctx.restore();
  if (planet.id === 'orison') {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-0.4); ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.85, r * 0.46, 0, 0, Math.PI); ctx.strokeStyle = '#d8bc8eaa'; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
  }
  const labelY = p.y + r + (planet.id === 'orison' ? 23 : 21);
  text(ctx, `${String(index + 1).padStart(2, '0')}  ${planet.name}`, p.x - r - 12, labelY, 13, INK);
  text(ctx, planet.surveyed ? '✓ SURVEYED' : planet.type, p.x - r - 12, labelY + 17, 9, planet.surveyed ? AQUA : DIM);
}
function drawStation(ctx, site, home = false) {
  const p = mapPoint(site);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(home ? Math.PI / 4 : -0.3);
  ctx.strokeStyle = home ? AQUA : '#8492a1'; ctx.fillStyle = '#102438'; ctx.lineWidth = 1.5;
  ctx.strokeRect(-18, -5, 36, 10); ctx.fillRect(-6, -13, 12, 26); ctx.strokeRect(-6, -13, 12, 26);
  circle(ctx, 0, 0, 12, null, home ? '#86ead3aa' : '#87929aaa'); circle(ctx, 0, 0, 3, home ? AQUA : GOLD); ctx.restore();
  text(ctx, home ? 'WAYFARER DOCK' : 'THE QUIET ARRAY', p.x - 56, p.y + 35, 10, home ? AQUA : DIM);
  text(ctx, home ? 'HOME / REFUEL' : site.surveyed ? '✓ SIGNAL DECODED' : 'DERELICT / DATA', p.x - 56, p.y + 49, 8, '#5d788c');
}
function drawShip(ctx, world, time) {
  const p = mapPoint(world.ship);
  if (Math.hypot(world.ship.vx, world.ship.vy) > 10) {
    line(ctx, p.x, p.y, p.x + world.ship.vx * 0.18, p.y + world.ship.vy * 0.18, '#bcecf53a');
  }
  circle(ctx, p.x, p.y, 20, null, '#bcecf52a');
  if (world.scan.progress > 0) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * world.scan.progress);
    ctx.strokeStyle = AQUA; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(world.ship.angle);
  if (world.thrusting && world.status === 'playing') {
    ctx.shadowColor = '#7be1ef'; ctx.shadowBlur = 14; ctx.fillStyle = '#7be1ef';
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-24 - Math.sin(time * 36) * 5, 0); ctx.lineTo(-8, 4); ctx.fill();
  }
  ctx.shadowColor = '#bcecf5'; ctx.shadowBlur = 10; ctx.fillStyle = '#e0f6f7';
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-4, 0); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill(); ctx.restore();
}
function drawMap(ctx, world, time) {
  drawOrbits(ctx, world);
  const target = [...sites(world), world.home].find(p => p.id === world.beacon);
  if (target) {
    const a = mapPoint(world.ship), b = mapPoint(target);
    ctx.setLineDash([5, 7]); line(ctx, a.x, a.y, b.x, b.y, '#86ead37a'); ctx.setLineDash([]);
    circle(ctx, b.x, b.y, target.radius * scale + 16, null, '#86ead399');
    text(ctx, `${Math.round(distance(world.ship, target))} km`, (a.x + b.x) / 2 + 8, (a.y + b.y) / 2 - 8, 10, AQUA);
  }
  world.planets.forEach((p, i) => drawPlanet(ctx, p, i, time));
  drawStation(ctx, world.home, true); drawStation(ctx, world.derelict);
  if (world.probeVisible) {
    const p = mapPoint(world.probe);
    circle(ctx, p.x, p.y, 17 + Math.sin(time * 2) * 4, null, '#e9c78b66');
    text(ctx, '◇', p.x - 7, p.y + 6, 24, GOLD);
    text(ctx, world.probe.surveyed ? '✓ LARK-7 RECOVERED' : 'LARK-7 / SIGNAL FOUND', p.x - 65, p.y - 27, 9, GOLD);
  }
  drawShip(ctx, world, time);
}
function drawMinimap(ctx, world) {
  const x = 1130, y = 160, w = 258, h = 156;
  panel(ctx, 1104, 114, 308, 228);
  text(ctx, 'SYSTEM OVERVIEW', 1124, 140, 10, DIM); text(ctx, `S-${String(world.seed).padStart(3, '0')}`, 1355, 140, 10, AQUA);
  for (let i = 0; i < 4; i++) line(ctx, x + i * w / 3, y, x + i * w / 3, y + h, '#162c3c');
  for (let i = 0; i < 3; i++) line(ctx, x, y + i * h / 2, x + w, y + i * h / 2, '#162c3c');
  const point = p => ({ x: x + p.x / FIELD.width * w, y: y + p.y / FIELD.height * h });
  for (const p of world.planets) { const a = point(p); circle(ctx, a.x, a.y, 3.5, p.surveyed ? AQUA : p.color); if (p.surveyed) circle(ctx, a.x, a.y, 6, null, '#86ead344'); }
  const home = point(world.home); ctx.strokeStyle = AQUA; ctx.strokeRect(home.x - 3, home.y - 3, 6, 6);
  const ship = point(world.ship); circle(ctx, ship.x, ship.y, 3, INK); circle(ctx, ship.x, ship.y, 8, null, '#e4edf244');
  if (world.probeVisible) { const p = point(world.probe); text(ctx, '◇', p.x - 4, p.y + 4, 12, GOLD); }
}
function drawLog(ctx, world) {
  panel(ctx, 1104, 360, 308, 450);
  text(ctx, 'DISCOVERY LOG', 1124, 389, 11, INK); text(ctx, `${String(world.log.length).padStart(2, '0')} ENTRIES`, 1314, 389, 9, DIM);
  line(ctx, 1124, 405, 1392, 405);
  if (!world.log.length) {
    text(ctx, 'A blank page. A whole system.', 1124, 443, 11, INK);
    wrap(ctx, 'Approach a world and hold E to scan. Every discovery leaves a trace.', 1124, 470, 257, 11);
    line(ctx, 1124, 535, 1392, 535);
    text(ctx, 'SECONDARY OBJECTIVE', 1124, 564, 9, GOLD);
    wrap(ctx, 'Find Lark-7, a lost probe in the asteroid belt. The derelict may know more.', 1124, 591, 250, 12, DIM, 21);
  } else {
    const entries = world.log.slice(-4).reverse();
    let y = 433;
    for (const entry of entries) {
      text(ctx, clockText(entry.time), 1124, y, 9, AQUA);
      text(ctx, entry.name, 1170, y, 11, INK);
      y = wrap(ctx, entry.text, 1124, y + 20, 260, 10, DIM, 15);
      text(ctx, `+${entry.amount} ${entry.resource.toUpperCase()}`, 1124, y + 3, 9, GOLD);
      y += 24; line(ctx, 1124, y - 9, 1392, y - 9, '#1d3040');
    }
  }
}
function drawHud(ctx, world, muted) {
  ctx.fillStyle = '#080f1de8'; ctx.fillRect(0, 0, 1440, 95);
  line(ctx, 28, 94, 1412, 94);
  text(ctx, '✦', 30, 55, 33, AQUA); text(ctx, 'STARLIGHT', 77, 42, 18, INK, 'sans-serif');
  text(ctx, 'S U R V E Y O R', 78, 64, 10, DIM);
  text(ctx, 'FUEL RESERVE', 310, 29, 9, DIM);
  for (let i = 0; i < 25; i++) { ctx.fillStyle = i < world.ship.fuel / 4 ? (world.ship.fuel < 22 ? '#ed9774' : AQUA) : '#1c2a38'; ctx.fillRect(310 + i * 5, 43, 3, 16); }
  text(ctx, `${Math.ceil(world.ship.fuel)}%`, 448, 57, 14, INK);
  text(ctx, 'CARGO', 534, 29, 9); text(ctx, `${cargoTotal(world)} units`, 534, 57, 19, INK);
  text(ctx, 'WORLDS SURVEYED', 733, 29, 9); text(ctx, `${surveyCount(world)} / 6`, 733, 57, 19, AQUA);
  text(ctx, 'MISSION CLOCK', 927, 29, 9); text(ctx, clockText(world.time), 927, 57, 19, INK);
  text(ctx, muted ? 'M  SOUND OFF' : 'M  SOUND ON', 1124, 39, 10, DIM);
  text(ctx, 'P  PAUSE', 1319, 39, 10, DIM);
  text(ctx, 'EXPEDITION 001', 1124, 66, 9, AQUA); text(ctx, 'OFFLINE / SOLO', 1310, 66, 9, DIM);
  text(ctx, 'PELAGIC SYSTEM', 40, 124, 11, INK); text(ctx, 'CHART 01 / UNEXPLORED FRONTIER', 40, 144, 9, DIM);
  drawMinimap(ctx, world); drawLog(ctx, world);
  line(ctx, 28, 829, 1412, 829);
  const near = nearestSite(world), inRange = near && distance(world.ship, near) <= scanRange(near);
  const prompt = world.scan.progress > 0 ? `SCANNING ${Math.floor(world.scan.progress * 100)}% · HOLD E` :
    inRange ? `E  HOLD TO SURVEY ${near.name.toUpperCase()}` : world.docked ? 'DOCKED · REFUELING · W TO DEPART' : world.ship.fuel < 22 ? 'LOW FUEL · RETURN TO WAYFARER DOCK' : 'CLICK A WORLD TO SET A NAV BEACON';
  text(ctx, prompt, 40, 855, 11, inRange || world.docked ? AQUA : GOLD);
  text(ctx, 'W / ↑ THRUST     A D / ← → ROTATE     S / ↓ BRAKE     E SCAN', 40, 880, 10, DIM);
  text(ctx, `${Math.round(Math.hypot(world.ship.vx, world.ship.vy))} km/s`, 942, 855, 12, INK);
  text(ctx, `ORE ${world.cargo.ore}  ICE ${world.cargo.ice}  DATA ${world.cargo.data}  RELICS ${world.cargo.relics}`, 1107, 855, 9, DIM);
  text(ctx, world.probe.surveyed ? '◇ LARK-7 RECOVERED' : '◇ LARK-7 MISSING', 1107, 880, 10, world.probe.surveyed ? AQUA : GOLD);
  if (world.time < world.toastUntil && world.status === 'playing') {
    panel(ctx, 250, 748, 610, 42, '#0c1c2cef'); text(ctx, world.toast, 269, 774, 12, AQUA);
  }
}
function drawTitle(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 930, 0); gradient.addColorStop(0, '#060c18f5'); gradient.addColorStop(0.7, '#060c18ee'); gradient.addColorStop(1, '#060c1800');
  ctx.fillStyle = gradient; ctx.fillRect(0, 96, 970, 733);
  text(ctx, 'A SMALL SHIP. AN UNWRITTEN ATLAS.', 76, 222, 11, AQUA);
  text(ctx, 'Starlight', 69, 316, 82, INK, 'Georgia, serif');
  text(ctx, 'Surveyor', 69, 401, 82, INK, 'Georgia, serif');
  line(ctx, 77, 435, 139, 435, AQUA);
  wrap(ctx, 'Beyond the familiar, everything is a discovery.', 77, 476, 460, 16, '#b3c4d2', 25);
  wrap(ctx, 'Chart six untouched worlds. Follow a lost signal through the shattered belt. Bring their stories home.', 77, 518, 435, 13, DIM, 24);
  panel(ctx, 77, 610, 300, 58, '#122a35'); text(ctx, 'ENTER / SPACE', 99, 645, 12, AQUA); text(ctx, 'Begin expedition →', 219, 645, 13, INK, 'sans-serif');
  text(ctx, 'W thrust   A / D rotate   S brake', 77, 706, 11, DIM);
  text(ctx, 'Hold E scan   Click navigate   P pause', 77, 730, 11, DIM);
  text(ctx, 'DRIFT WITH PURPOSE.', 77, 784, 9, '#647b91');
}
function drawEnd(ctx, world) {
  ctx.fillStyle = '#040b16bb'; ctx.fillRect(0, 95, 1440, 734);
  panel(ctx, 176, 127, 1088, 666, '#0b1625f7');
  const complete = world.status === 'complete';
  text(ctx, complete ? 'EXPEDITION ARCHIVED / ALL OBJECTIVES MET' : 'EXPEDITION INTERRUPTED / FUEL DEPLETED', 213, 164, 10, complete ? AQUA : GOLD);
  text(ctx, complete ? 'A system, remembered.' : 'Adrift among the stars.', 210, 222, 46, INK, 'Georgia, serif');
  text(ctx, `${surveyCount(world)} WORLDS   /   ${cargoTotal(world)} RESOURCE UNITS   /   ${clockText(world.time)} ELAPSED`, 213, 264, 13, AQUA);
  text(ctx, world.probe.surveyed ? '◇ Lark-7 is home. Its first-light archive is safe.' : 'Next expedition: dock slowly at Wayfarer to replenish fuel.', 213, 296, 12, GOLD);
  line(ctx, 213, 319, 1227, 319);
  world.log.forEach((entry, i) => {
    const col = i % 2, row = Math.floor(i / 2), x = 213 + col * 517, y = 350 + row * 84;
    text(ctx, clockText(entry.time), x, y, 10, AQUA); text(ctx, entry.name, x + 53, y, 13, INK);
    text(ctx, `+${entry.amount} ${entry.resource}`, x + 360, y, 10, GOLD);
    wrap(ctx, entry.text, x, y + 23, 464, 11, DIM, 16);
  });
  line(ctx, 213, 702, 1227, 702);
  text(ctx, 'ENTER / SPACE   Begin another expedition →', 213, 742, 13, AQUA);
  text(ctx, `SEED ${world.seed} · STARLIGHT SURVEYOR`, 946, 742, 10, DIM);
}
export function render(ctx, canvas, world, visualTime = 0, muted = false) {
  const ratio = Math.min(canvas.width / SCREEN.width, canvas.height / SCREEN.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#050a12'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(ratio, 0, 0, ratio, (canvas.width - SCREEN.width * ratio) / 2, (canvas.height - SCREEN.height * ratio) / 2);
  drawBackground(ctx, world, visualTime); drawMap(ctx, world, visualTime); drawHud(ctx, world, muted);
  if (world.status === 'title') drawTitle(ctx);
  if (world.status === 'complete' || world.status === 'gameover') drawEnd(ctx, world);
  if (world.status === 'paused') {
    ctx.fillStyle = '#050c18bb'; ctx.fillRect(0, 95, 1440, 734);
    panel(ctx, 450, 320, 540, 230); text(ctx, 'Between the stars.', 496, 389, 37, INK, 'Georgia, serif');
    text(ctx, 'PAUSED / YOUR EXPEDITION IS SAFE', 496, 437, 12, AQUA);
    text(ctx, 'P / ESC   Resume flight', 496, 492, 13, DIM);
  }
}
