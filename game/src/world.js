// KESTREL REACH — world.js
// Builds the star system from config data: world positions on their orbits,
// discovery-point positions, gravity wells for the slingshot physics, and the
// dock-range checks. Everything is placed from fixed data, so every run of
// the game shows the same Reach.

import { WORLDS, DISCOVERIES, PHYSICS } from './config.js';

const TAU = Math.PI * 2;
const toRad = (deg) => (deg * Math.PI) / 180;

/** A world's live record: its fixed config plus its computed position. */
export function buildWorlds() {
  return WORLDS.map((w) => {
    const a = toRad(w.angle);
    return {
      ...w,
      x: Math.cos(a) * w.orbit,
      y: Math.sin(a) * w.orbit,
      // deterministic surface speckle: seeded by orbit+angle, so the same
      // planet always shows the same craters and seas.
      speckleSeed: (w.orbit * 7 + w.angle * 13) % 997,
      charted: false,
      dockedBefore: false,
    };
  });
}

/** A discovery point's live record: fixed position plus its found state. */
export function buildDiscoveries() {
  return DISCOVERIES.map((d) => {
    const a = toRad(d.angle);
    return {
      ...d,
      x: Math.cos(a) * d.orbit + d.ox,
      y: Math.sin(a) * d.orbit + d.oy,
      found: false,
      glimmer: false, // deep-array faint hint, set by the scanner
    };
  });
}

/** The star at the middle of everything. */
export const STAR = { name: 'Kestrel Prime', x: 0, y: 0, radius: 90, mass: PHYSICS.starMass };

/** Every gravity well in the system: the star plus each world. */
export function gravityWells(worlds) {
  const wells = [{ x: STAR.x, y: STAR.y, mass: STAR.mass, name: STAR.name, radius: STAR.radius }];
  for (const w of worlds) wells.push({ x: w.x, y: w.y, mass: w.gravity, name: w.name, radius: w.radius });
  return wells;
}

/** Distance from a point to the nearest world, and that world (or null). */
export function nearestWorld(worlds, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const w of worlds) {
    const d = Math.hypot(w.x - x, w.y - y) - w.radius;
    if (d < bestD) { bestD = d; best = w; }
  }
  return { world: best, surfaceDistance: bestD };
}

/** True when the ship may dock at this world: close enough and slow enough. */
export function dockableAt(world, ship) {
  const d = Math.hypot(world.x - ship.x, world.y - ship.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  return d <= world.radius + PHYSICS.dockRadiusExtra && speed <= PHYSICS.dockMaxSpeed;
}

/** The world the ship is currently in dock range of (slow enough), or null. */
export function dockableWorld(worlds, ship) {
  for (const w of worlds) {
    if (dockableAt(w, ship)) return w;
  }
  return null;
}

/** True when the ship sits inside a world's gravity-assist ring. */
export function assistRingOf(worlds, ship) {
  for (const w of worlds) {
    const d = Math.hypot(w.x - ship.x, w.y - ship.y);
    if (d > w.radius * PHYSICS.assistRingInner && d < w.radius * PHYSICS.assistRingOuter) return w;
  }
  return null;
}

/** The world whose centre is within `px` of a screen point (map coords). */
export function worldAt(worlds, x, y, px) {
  for (const w of worlds) {
    if (Math.hypot(w.x - x, w.y - y) <= w.radius + px) return w;
  }
  return null;
}

/** Whole-system span, for the minimap and the camera bounds. */
export function systemRadius() {
  return Math.max(...WORLDS.map((w) => w.orbit + w.radius)) + 260;
}

// Re-exported so render.js and main.js can iterate the same constants.
export { TAU };
