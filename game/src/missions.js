// KESTREL REACH — missions.js
// Side missions and ship upgrades. A mission is a plain data row in
// config.js; this file knows how to test each kind against the live game
// state and how to pay its reward. Upgrades are bought at fuel stations
// with cargo, and their effects live in ship.js's shipStats.

import { MISSIONS, UPGRADES, RESOURCES } from './config.js';

/** A fresh mission board: every mission open, none complete. */
export function createMissions() {
  return MISSIONS.map((m) => ({ ...m, done: false }));
}

/** How far along a mission is, for the board: [done-so-far, target]. */
export function missionProgress(mission, state) {
  const charted = state.worlds.filter((w) => w.charted).length;
  const found = state.discoveries.filter((d) => d.found).length;
  switch (mission.kind) {
    case 'dock':
    case 'reach': {
      const w = state.worlds.find((x) => x.id === mission.target);
      return [w && w.charted ? 1 : 0, 1];
    }
    case 'chart': return [Math.min(charted, mission.target), mission.target];
    case 'scan': return [Math.min(found, mission.target), mission.target];
    case 'salvage': return [Math.min(state.salvaged, mission.target), mission.target];
    case 'slingshot': return [Math.min(state.ship.assistsFlown, mission.target), mission.target];
    case 'hold': return [Math.min(state.resources[mission.resource] || 0, mission.target), mission.target];
    case 'collected': return [Math.min(state.collected[mission.resource] || 0, mission.target), mission.target];
    default: return [0, mission.target];
  }
}

/** Test every open mission; returns the ones just completed this tick. */
export function checkMissions(state) {
  const completed = [];
  for (const m of state.missions) {
    if (m.done) continue;
    const [have, need] = missionProgress(m, state);
    if (have >= need) {
      m.done = true;
      for (const [key, amount] of Object.entries(m.reward)) {
        state.resources[key] = (state.resources[key] || 0) + amount;
        state.collected[key] = (state.collected[key] || 0) + amount;
      }
      completed.push(m);
    }
  }
  return completed;
}

/** An upgrade's price line, for the shop: "10 Titanium". */
export function upgradePriceLine(upgrade) {
  return Object.entries(upgrade.cost)
    .map(([k, n]) => `${n} ${RESOURCES[k].name}`)
    .join(' + ');
}

/** True when the hold can pay for this upgrade. */
export function canAfford(state, upgrade) {
  return Object.entries(upgrade.cost).every(([k, n]) => (state.resources[k] || 0) >= n);
}

/**
 * Buy an upgrade. Only at a fuel station, only once, only when the hold
 * can pay. Returns {ok, reason} — 'station' | 'owned' | 'poor' | null.
 */
export function buyUpgrade(state, upgradeId) {
  const ship = state.ship;
  const docked = state.worlds.find((w) => w.id === ship.dockedAt);
  if (!docked || !docked.fuelStation) return { ok: false, reason: 'station' };
  if (state.upgrades.includes(upgradeId)) return { ok: false, reason: 'owned' };
  const upgrade = UPGRADES.find((u) => u.id === upgradeId);
  if (!upgrade) return { ok: false, reason: 'unknown' };
  if (!canAfford(state, upgrade)) return { ok: false, reason: 'poor' };
  for (const [k, n] of Object.entries(upgrade.cost)) state.resources[k] -= n;
  state.upgrades.push(upgradeId);
  if (upgradeId === 'tanks') { ship.maxFuel += 60; ship.fuel = ship.maxFuel; }
  if (upgradeId === 'hull') { ship.maxHull += 50; ship.hull = ship.maxHull; }
  return { ok: true, upgrade };
}

/** All upgrades with their live state, for the shop panel. */
export function shopList(state) {
  return UPGRADES.map((u) => ({
    ...u,
    owned: state.upgrades.includes(u.id),
    affordable: canAfford(state, u),
  }));
}
