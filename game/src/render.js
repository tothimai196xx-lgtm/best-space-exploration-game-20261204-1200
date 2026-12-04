// KESTREL REACH — render.js
// Everything the eye sees on the canvas: the nebula starfield, Kestrel
// Prime, twelve worlds that each read as a place (own palette, surface
// speckle, rings where they belong), the Kestrel's silhouette with its
// thrust flame, scan rings, discovery markers, the autopilot course line,
// dock rings, gravity-assist rings and the corner minimap. All art is drawn
// with canvas paths and gradients — no image files, no network.

import { DISCOVERY_TYPES } from './config.js';
import { STAR, systemRadius } from './world.js';

/** Build the static backdrop once: stars + faint nebula blobs. */
export function buildBackdrop(size) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#04060d';
  g.fillRect(0, 0, size, size);
  // deterministic pseudo-random from a tiny LCG, so the sky never changes
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  // nebula blobs
  const blobs = [
    [0.18, 0.22, 0.42, 'rgba(76, 29, 149, 0.20)'],
    [0.78, 0.30, 0.36, 'rgba(8, 74, 110, 0.20)'],
    [0.62, 0.80, 0.46, 'rgba(69, 26, 3, 0.16)'],
    [0.30, 0.78, 0.34, 'rgba(19, 78, 74, 0.18)'],
  ];
  for (const [fx, fy, fr, color] of blobs) {
    const grad = g.createRadialGradient(size * fx, size * fy, 0, size * fx, size * fy, size * fr);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  // stars, three depths
  for (let i = 0; i < 900; i++) {
    const x = rnd() * size; const y = rnd() * size;
    const r = rnd();
    const a = 0.25 + rnd() * 0.65;
    g.fillStyle = r > 0.92 ? `rgba(253, 230, 138, ${a})` : `rgba(226, 232, 240, ${a})`;
    const s = r > 0.97 ? 2 : 1;
    g.fillRect(x, y, s, s);
  }
  return c;
}

/** World → screen transform for the camera (centre on ship, zoom). */
export function makeCamera(canvas, ship, zoom) {
  return {
    x: ship.x, y: ship.y, zoom,
    toScreen(wx, wy) {
      return {
        x: (wx - this.x) * this.zoom + canvas.width / 2,
        y: (wy - this.y) * this.zoom + canvas.height / 2,
      };
    },
  };
}

/** Draw one frame of the whole game world. */
export function renderFrame(ctx, canvas, state, backdrop, camera) {
  const { worlds, discoveries, ship } = state;
  const w = canvas.width; const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // backdrop, parallax: it follows the camera at a tenth of the speed
  const bx = ((-camera.x * 0.06 * camera.zoom) % backdrop.width + backdrop.width) % backdrop.width;
  const by = ((-camera.y * 0.06 * camera.zoom) % backdrop.height + backdrop.height) % backdrop.height;
  ctx.drawImage(backdrop, -bx, -by);
  ctx.drawImage(backdrop, -bx + backdrop.width, -by);
  ctx.drawImage(backdrop, -bx, -by + backdrop.height);
  ctx.drawImage(backdrop, -bx + backdrop.width, -by + backdrop.height);

  const S = (wx, wy) => camera.toScreen(wx, wy);

  drawOrbitRings(ctx, worlds, S, camera);
  drawStar(ctx, S, camera.zoom);
  for (const world of worlds) drawWorld(ctx, world, S, camera, state);
  drawDiscoveries(ctx, discoveries, S, camera, state);
  drawScanRings(ctx, state, S, camera);
  drawAutopilotLine(ctx, state, S);
  drawShip(ctx, ship, S, camera);

  drawMinimap(ctx, state, w, h);
}

/** Faint orbit circles so the system's shape reads at a glance. */
function drawOrbitRings(ctx, worlds, S, camera) {
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
  ctx.lineWidth = 1;
  for (const world of worlds) {
    const c = S(0, 0);
    ctx.beginPath();
    ctx.arc(c.x, c.y, world.orbit * camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Kestrel Prime: a burning disc with a corona. */
function drawStar(ctx, S, zoom) {
  const c = S(STAR.x, STAR.y);
  const r = STAR.radius * zoom;
  const glow = ctx.createRadialGradient(c.x, c.y, r * 0.4, c.x, c.y, r * 3.2);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
  glow.addColorStop(0.35, 'rgba(249, 115, 22, 0.22)');
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(c.x, c.y, r * 3.2, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(c.x - r * 0.25, c.y - r * 0.25, r * 0.1, c.x, c.y, r);
  body.addColorStop(0, '#fef9c3');
  body.addColorStop(0.55, '#facc15');
  body.addColorStop(1, '#ea580c');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(254, 249, 195, 0.9)';
  ctx.font = `600 ${Math.max(11, 13 * zoom)}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL PRIME', c.x, c.y + r + 18);
}

/** One world: gradient sphere lit from the star, surface speckle, extras. */
function drawWorld(ctx, world, S, camera, state) {
  const c = S(world.x, world.y);
  const r = Math.max(2, world.radius * camera.zoom);
  if (c.x < -r - 80 || c.x > ctx.canvas.width + r + 80 || c.y < -r - 80 || c.y > ctx.canvas.height + r + 80) return;

  // gravity-assist ring (dashed) — the slingshot lane around this world
  ctx.save();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.20)';
  ctx.setLineDash([4, 7]);
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(c.x, c.y, r * 1.9, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // dock ring when the ship is close enough to dock here
  if (state.dockTarget === world) {
    ctx.save();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(c.x, c.y, r + 12, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // lit sphere: light comes from the star (system centre)
  const sc = S(0, 0);
  const lx = (sc.x - c.x) / (Math.hypot(sc.x - c.x, sc.y - c.y) || 1);
  const ly = (sc.y - c.y) / (Math.hypot(sc.x - c.x, sc.y - c.y) || 1);
  const grad = ctx.createRadialGradient(c.x + lx * r * 0.4, c.y + ly * r * 0.4, r * 0.1, c.x, c.y, r);
  grad.addColorStop(0, world.color);
  grad.addColorStop(0.7, world.color);
  grad.addColorStop(1, world.color2);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fill();

  // surface speckle: deterministic blotches from the world's seed
  let seed = world.speckleSeed;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  ctx.save();
  ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  const blotches = world.kind === 'gas giant' ? 7 : 5;
  for (let i = 0; i < blotches; i++) {
    const bx = c.x + (rnd() - 0.5) * r * 1.5;
    const by = c.y + (rnd() - 0.5) * r * 1.5;
    const br = r * (0.12 + rnd() * 0.22);
    ctx.beginPath();
    if (world.kind === 'gas giant') { ctx.ellipse(bx, by, br * 2.1, br * 0.55, 0, 0, Math.PI * 2); }
    else { ctx.arc(bx, by, br, 0, Math.PI * 2); }
    ctx.fill();
  }
  // ocean worlds get bright cloud wisps; ice worlds get white caps
  if (world.kind === 'ocean world' || world.kind === 'ice world') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (let i = 0; i < 3; i++) {
      const bx = c.x + (rnd() - 0.5) * r * 1.4;
      const by = c.y + (rnd() - 0.5) * r * 1.4;
      ctx.beginPath(); ctx.ellipse(bx, by, r * 0.5, r * 0.14, rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // Aurelia's rings and the stations' docking arms
  if (world.kind === 'gas giant') {
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
    ctx.lineWidth = Math.max(1.5, 3 * camera.zoom);
    ctx.beginPath(); ctx.ellipse(c.x, c.y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.28)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, r * 1.95, r * 0.5, -0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (world.kind === 'home station' || world.kind === 'ring station' || world.kind === 'edge outpost') {
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.lineWidth = Math.max(1.5, 2 * camera.zoom);
    ctx.beginPath(); ctx.arc(c.x, c.y, r * 1.45, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      ctx.beginPath();
      ctx.arc(c.x + Math.cos(a) * r * 1.45, c.y + Math.sin(a) * r * 1.45, Math.max(1.5, 2.5 * camera.zoom), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // thin atmosphere rim on living worlds
  if (['ocean world', 'jungle world', 'desert world'].includes(world.kind)) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = Math.max(1, 2 * camera.zoom);
    ctx.beginPath(); ctx.arc(c.x, c.y, r + 1, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // name label, with a charted tick
  ctx.fillStyle = world.charted ? 'rgba(52, 211, 153, 0.95)' : 'rgba(226, 232, 240, 0.9)';
  ctx.font = `600 ${Math.max(11, 12 * camera.zoom)}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(world.charted ? `✓ ${world.name}` : world.name, c.x, c.y + r + 16);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
  ctx.font = `${Math.max(10, 10 * camera.zoom)}px monospace`;
  ctx.fillText(world.kind, c.x, c.y + r + 30);
}

/** Discovery points: diamonds with a letter, labelled once found. */
function drawDiscoveries(ctx, discoveries, S, camera, state) {
  for (const p of discoveries) {
    const c = S(p.x, p.y);
    if (c.x < -60 || c.x > ctx.canvas.width + 60 || c.y < -60 || c.y > ctx.canvas.height + 60) continue;
    const type = DISCOVERY_TYPES[p.type];
    if (!p.found) {
      if (p.glimmer) {
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.2 * Math.sin(state.time * 3);
        ctx.strokeStyle = type.color;
        ctx.lineWidth = 1;
        drawDiamond(ctx, c.x, c.y, 7);
        ctx.restore();
      }
      continue;
    }
    ctx.save();
    ctx.strokeStyle = type.color;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
    ctx.lineWidth = 1.5;
    drawDiamond(ctx, c.x, c.y, 10);
    ctx.fillStyle = type.color;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(type.glyph, c.x, c.y + 0.5);
    ctx.textBaseline = 'alphabetic';
    ctx.font = '11px monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
    ctx.fillText(p.name, c.x, c.y - 16);
    ctx.restore();
  }
}

function drawDiamond(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** Expanding scanner rings, fading over their life. */
function drawScanRings(ctx, state, S, camera) {
  const now = state.time;
  for (const ring of state.scanRings) {
    const age = now - ring.born;
    if (age > 3) continue;
    const c = S(ring.x, ring.y);
    const r = (age / 3) * ring.radius * camera.zoom;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.85 * (1 - age / 3));
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.5)';
    ctx.beginPath(); ctx.arc(c.x, c.y, r * 0.66, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

/** Dashed course line from the ship to the autopilot target. */
function drawAutopilotLine(ctx, state, S) {
  const ship = state.ship;
  if (!ship.autopilot) return;
  const target = state.worlds.find((w) => w.id === ship.autopilot);
  if (!target) return;
  const a = S(ship.x, ship.y);
  const b = S(target.x, target.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.restore();
}

/** The Kestrel: a dart silhouette with a thrust flame and a soft glow. */
function drawShip(ctx, ship, S, camera) {
  if (ship.dockedAt) return; // tucked into the dock while docked
  const c = S(ship.x, ship.y);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(ship.angle);
  // glow
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  glow.addColorStop(0, 'rgba(125, 211, 252, 0.35)');
  glow.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  // thrust flame
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 7;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(-12, -2.5);
    ctx.lineTo(-12 - flick * 0.55, 0);
    ctx.lineTo(-12, 2.5);
    ctx.closePath(); ctx.fill();
  }
  // hull: a dart with swept wings — one silhouette, readable at any zoom
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-6, -2);
  ctx.lineTo(-14, -3);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-14, 3);
  ctx.lineTo(-6, 2);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // cockpit
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath(); ctx.arc(8, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Corner minimap: the whole Reach, the ship, and what is charted. */
function drawMinimap(ctx, state, w, h) {
  const size = 168;
  const pad = 12;
  const x0 = w - size - pad;
  const y0 = 62; // below the HUD bar, which sits over the canvas
  const span = systemRadius() * 2;
  const k = size / span;
  const toMap = (wx, wy) => ({ x: x0 + size / 2 + wx * k, y: y0 + size / 2 + wy * k });
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x0 - 6, y0 - 6, size + 12, size + 30, 6); ctx.fill(); ctx.stroke();
  // star
  const s = toMap(0, 0);
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill();
  // worlds
  for (const world of state.worlds) {
    const p = toMap(world.x, world.y);
    ctx.fillStyle = world.charted ? '#34d399' : world.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, world.id === 'aurelia' ? 5 : 3, 0, Math.PI * 2); ctx.fill();
  }
  // found discoveries
  for (const d of state.discoveries) {
    if (!d.found) continue;
    const p = toMap(d.x, d.y);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
  // ship
  const shipP = toMap(state.ship.x, state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.moveTo(shipP.x + 7, shipP.y);
  ctx.lineTo(shipP.x - 5, shipP.y - 5);
  ctx.lineTo(shipP.x - 5, shipP.y + 5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // autopilot target ring
  if (state.ship.autopilot) {
    const t = state.worlds.find((x) => x.id === state.ship.autopilot);
    if (t) {
      const p = toMap(t.x, t.y);
      ctx.strokeStyle = '#34d399';
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
  ctx.font = '10px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('REACH CHART — click a world', x0 + size, y0 + size + 12);
  ctx.textAlign = 'left';
  ctx.restore();
}
