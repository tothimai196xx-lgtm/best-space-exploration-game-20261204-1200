// KESTREL REACH — ship.js
// The Kestrel herself: thrust and drift physics, the SLINGSHOT DRIFT gravity
// assist, fuel and hull, and the click-to-fly autopilot. The ship never
// teleports; every move is thrust, gravity and momentum.

import { PHYSICS } from './config.js';
import { gravityWells, assistRingOf, STAR } from './world.js';

/** A fresh ship, parked at Kestrel Harbor's door with full tanks. */
export function createShip() {
  return {
    // start just off Harbor (orbit 1040, angle 300) so the first sight is home
    x: Math.cos((300 * Math.PI) / 180) * 1040 + 70,
    y: Math.sin((300 * Math.PI) / 180) * 1040 + 40,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // facing "up" on the chart
    thrusting: false,
    thrustDirX: 0, thrustDirY: 0,
    fuel: 100, maxFuel: 100,
    hull: 100, maxHull: 100,
    inAssist: null,      // world whose gravity well we are riding, or null
    assistsFlown: 0,     // gravity assists completed this expedition
    autopilot: null,     // world id the autopilot is flying to, or null
    dockedAt: null,      // world id while docked, or null
    dead: false,
  };
}

/** Derived ship stats after upgrades: thrust, burn rate, scan radius. */
export function shipStats(ship, upgrades) {
  const has = (id) => upgrades.includes(id);
  return {
    thrust: PHYSICS.thrustAccel * (has('afterburn') ? 1.35 : 1),
    burn: PHYSICS.fuelBurnPerSecond * (has('thrusters') ? 0.75 : 1),
    scanRadius: PHYSICS.scanRadius * (has('scanner') ? 1.45 : 1) * (has('survey') ? 1.25 : 1),
    yieldFactor: has('cargo') ? 1.5 : 1,
  };
}

/**
 * One physics step. `input` is {x, y} thrust direction (-1..1 per axis) from
 * the keyboard, or null when the pilot is not thrusting. Gravity from the
 * star and every world bends the drift — flying close to a world is a free
 * turn, and that is the whole SLINGSHOT DRIFT idea: spend fuel only when
 * the wells cannot do the work for you.
 */
export function stepShip(ship, worlds, upgrades, input, dt) {
  if (ship.dockedAt || ship.dead) { ship.thrusting = false; return; }
  const stats = shipStats(ship, upgrades);
  const assist = assistRingOf(worlds, ship);
  const riding = assist && Math.hypot(ship.vx, ship.vy) > 60;
  if (riding && !ship.inAssist) {
    ship.inAssist = assist;
    ship.assistNotified = assist.id;
  } else if (!riding) {
    if (ship.inAssist) ship.assistsFlown += 1;
    ship.inAssist = null;
  }

  // --- gravity: star + worlds, inverse square, capped so the ship cannot
  // be slingshotted into a singularity by a rounding error.
  const wells = gravityWells(worlds);
  let ax = 0; let ay = 0;
  for (const well of wells) {
    const dx = well.x - ship.x;
    const dy = well.y - ship.y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2) || 1;
    const pull = Math.min(well.mass / d2, 900);
    ax += (dx / d) * pull;
    ay += (dy / d) * pull;
  }

  // --- thrust (keyboard or autopilot), paid for in fuel
  ship.thrusting = false;
  if (input && (input.x !== 0 || input.y !== 0) && ship.fuel > 0) {
    const len = Math.hypot(input.x, input.y) || 1;
    const burn = stats.burn * (riding ? PHYSICS.assistFuelFactor : 1) * dt;
    if (ship.fuel >= burn) {
      ship.fuel -= burn;
      ax += (input.x / len) * stats.thrust;
      ay += (input.y / len) * stats.thrust;
      ship.thrusting = true;
      ship.thrustDirX = input.x / len;
      ship.thrustDirY = input.y / len;
    }
  }

  ship.vx += ax * dt;
  ship.vy += ay * dt;

  // gentle drag keeps drift honest without ever stopping the ship outright
  const dragK = Math.max(0, 1 - PHYSICS.drag * dt);
  ship.vx *= dragK;
  ship.vy *= dragK;

  // soft speed cap
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > PHYSICS.maxSpeed) {
    ship.vx = (ship.vx / speed) * PHYSICS.maxSpeed;
    ship.vy = (ship.vy / speed) * PHYSICS.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // face the direction of travel (or the thrust) so the silhouette reads
  if (speed > 12) ship.angle = Math.atan2(ship.vy, ship.vx);
  else if (ship.thrusting) ship.angle = Math.atan2(ship.thrustDirY, ship.thrustDirX);

  collideWithBodies(ship, worlds);
}

/** Bounce off a world's surface or the star, with hull damage on hard hits. */
function collideWithBodies(ship, worlds) {
  const bodies = [{ x: STAR.x, y: STAR.y, radius: STAR.radius, name: STAR.name }, ...worlds];
  for (const b of bodies) {
    const dx = ship.x - b.x;
    const dy = ship.y - b.y;
    const d = Math.hypot(dx, dy);
    const minD = b.radius + 10;
    if (d < minD && d > 0.01) {
      const nx = dx / d; const ny = dy / d;
      const into = ship.vx * nx + ship.vy * ny;
      ship.x = b.x + nx * minD;
      ship.y = b.y + ny * minD;
      if (into < 0) {
        const impact = -into;
        ship.vx -= (1 + PHYSICS.bounceFactor) * into * nx;
        ship.vy -= (1 + PHYSICS.bounceFactor) * into * ny;
        if (impact > 90) {
          ship.hull = Math.max(0, ship.hull - PHYSICS.collisionDamage);
          ship.lastImpact = { at: Date.now(), hard: impact > 180 };
        }
      }
    }
  }
}

/**
 * Autopilot steering: returns a thrust input toward the target world, easing
 * off as the ship arrives. Returns null when there is no target, the ship is
 * docked, or the tanks are dry.
 */
export function autopilotInput(ship, worlds) {
  if (!ship.autopilot || ship.dockedAt || ship.fuel <= 0) return null;
  const target = worlds.find((w) => w.id === ship.autopilot);
  if (!target) { ship.autopilot = null; return null; }
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < target.radius + 90) return { x: 0, y: 0 }; // arrival: coast in
  const speed = Math.hypot(ship.vx, ship.vy);
  const want = Math.min(dist * 0.45, PHYSICS.maxSpeed * 0.8);
  // steer toward the velocity we want, not just toward the target
  const dvx = (dx / dist) * want - ship.vx;
  const dvy = (dy / dist) * want - ship.vy;
  const dLen = Math.hypot(dvx, dvy);
  if (dLen < 8) return { x: 0, y: 0 };
  void speed;
  return { x: dvx / dLen, y: dvy / dLen };
}

/** True when the ship has drifted to a stop with empty tanks, far from help. */
export function isStranded(ship, worlds) {
  if (ship.fuel > 0 || ship.dockedAt) return false;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed >= 8) return false;
  // a station in dock range is a rescue, not a stranding
  for (const w of worlds) {
    if (!w.fuelStation) continue;
    if (Math.hypot(w.x - ship.x, w.y - ship.y) <= w.radius + 120) return false;
  }
  return true;
}
