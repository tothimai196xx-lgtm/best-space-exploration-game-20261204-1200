// KESTREL REACH — scan.js
// The scanner and the dock: what the E key and the F key actually do.
// Scanning reveals the hidden discovery points inside the scan radius and
// writes the crew's log entry for each one. Docking charts a world, takes
// its yield, and refuels at stations.

import { PHYSICS, LOG_TEXTS } from './config.js';
import { dockableWorld } from './world.js';

/**
 * Fire the scanner. Returns the list of points revealed by this scan
 * (empty when the sweep found nothing). The caller owns the log lines and
 * the rewards; this function only decides what the scan sees.
 * `pending` is filled with reveals staggered over the next second, so the
 * discovery lands one ping at a time instead of all at once.
 */
export function fireScanner(state, pending) {
  const now = state.time;
  if (now - state.lastScanAt < PHYSICS.scanCooldownSeconds) {
    return { ok: false, reason: 'cooldown' };
  }
  if (state.ship.fuel < PHYSICS.scanFuelCost) {
    return { ok: false, reason: 'fuel' };
  }
  state.ship.fuel -= PHYSICS.scanFuelCost;
  state.lastScanAt = now;
  const radius = state.stats.scanRadius;
  const newly = [];
  for (const p of state.discoveries) {
    if (p.found) continue;
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y);
    if (d <= radius) {
      p.found = true;
      newly.push(p);
      pending.push({ point: p, at: now + 0.25 + newly.length * 0.35 });
    }
  }
  // the deep array lets far points glimmer faintly, without revealing them
  if (state.upgrades.includes('deeparray')) {
    for (const p of state.discoveries) {
      if (p.found) continue;
      const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y);
      p.glimmer = d <= radius * 2;
    }
  }
  state.scanRings.push({ x: state.ship.x, y: state.ship.y, born: now, radius });
  return { ok: true, revealed: newly };
}

/** Pop any reveals whose moment has come, in order. */
export function drainReveals(state, pending) {
  const due = [];
  for (let i = pending.length - 1; i >= 0; i--) {
    if (state.time >= pending[i].at) due.push(pending.splice(i, 1)[0].point);
  }
  return due.reverse();
}

/** Grant a discovery's reward, scaled by the cargo-racks upgrade. */
export function collectDiscovery(state, point) {
  for (const [key, amount] of Object.entries(point.reward)) {
    const n = Math.round(amount * state.stats.yieldFactor);
    state.resources[key] = (state.resources[key] || 0) + n;
    state.collected[key] = (state.collected[key] || 0) + n;
  }
  if (point.type === 'derelict') state.salvaged += 1;
}

/** The world the ship can dock at right now, or null. */
export function dockTarget(state) {
  if (state.ship.dockedAt) return null;
  return dockableWorld(state.worlds, state.ship);
}

/**
 * Dock at a world. Charts it on first arrival, takes its yield, refuels
 * and repairs at stations. Returns a report the HUD and log can use.
 */
export function dockAt(state, world) {
  const ship = state.ship;
  const first = !world.charted;
  world.charted = true;
  world.dockedBefore = true;
  ship.dockedAt = world.id;
  ship.autopilot = null;
  ship.vx = 0; ship.vy = 0;
  const gained = {};
  if (first) {
    for (const [key, amount] of Object.entries(world.yield)) {
      const n = Math.round(amount * state.stats.yieldFactor);
      state.resources[key] = (state.resources[key] || 0) + n;
      state.collected[key] = (state.collected[key] || 0) + n;
      gained[key] = n;
    }
  }
  let refueled = false;
  if (world.fuelStation) {
    ship.fuel = ship.maxFuel;
    ship.hull = ship.maxHull;
    refueled = true;
  }
  return { first, gained, refueled, world };
}

/** Leave a docked world and drift free again. */
export function undock(state) {
  const world = state.worlds.find((w) => w.id === state.ship.dockedAt);
  state.ship.dockedAt = null;
  // nudge clear of the dock ring so the ship does not re-collide at once
  if (world) {
    const dx = state.ship.x - world.x;
    const dy = state.ship.y - world.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ship.x = world.x + (dx / d) * (world.radius + 46);
    state.ship.y = world.y + (dy / d) * (world.radius + 46);
    state.ship.vx = (dx / d) * 24;
    state.ship.vy = (dy / d) * 24;
  }
  return world;
}

/** One-line summary of a gain, for the log: "+6 Titanium, +4 Helium-3". */
export function gainSummary(gained, resourceNames) {
  const parts = Object.entries(gained).map(([k, n]) => `+${n} ${resourceNames[k]}`);
  return parts.length ? parts.join(', ') : 'nothing new in the hold';
}

export { LOG_TEXTS };
