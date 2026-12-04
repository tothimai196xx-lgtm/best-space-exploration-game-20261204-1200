// KESTREL REACH — hud.js
// The heads-up display: fuel and hull bars, the mission clock, the four
// resource figures, and the chart progress (worlds, discoveries, missions).
// All DOM, updated from the live state once a frame — never the other way.

import { RESOURCES, RESOURCE_KEYS } from './config.js';
import { formatClock } from './log.js';

/** Grab every HUD element once, by id. */
export function bindHud(doc) {
  const byId = (id) => doc.getElementById(id);
  const resources = {};
  for (const key of RESOURCE_KEYS) {
    resources[key] = byId(`res-${key}`);
  }
  return {
    fuelFill: byId('fuel-fill'),
    fuelText: byId('fuel-text'),
    hullFill: byId('hull-fill'),
    hullText: byId('hull-text'),
    clock: byId('clock'),
    resources,
    worlds: byId('stat-worlds'),
    discoveries: byId('stat-discoveries'),
    missions: byId('stat-missions'),
    assist: byId('assist-banner'),
    dockPrompt: byId('dock-prompt'),
    autopilot: byId('autopilot-banner'),
    scanBtn: byId('scan-btn'),
    fuelWarn: byId('fuel-warn'),
  };
}

/** Paint the whole HUD from the current state. Cheap enough per frame. */
export function updateHud(hud, state) {
  const ship = state.ship;
  const fuelPct = Math.max(0, Math.round((ship.fuel / ship.maxFuel) * 100));
  const hullPct = Math.max(0, Math.round((ship.hull / ship.maxHull) * 100));
  hud.fuelFill.style.width = `${fuelPct}%`;
  hud.fuelFill.classList.toggle('low', fuelPct < 25);
  hud.fuelText.textContent = `${Math.floor(ship.fuel)} / ${ship.maxFuel}`;
  hud.hullFill.style.width = `${hullPct}%`;
  hud.hullFill.classList.toggle('low', hullPct < 30);
  hud.hullText.textContent = `${Math.floor(ship.hull)} / ${ship.maxHull}`;
  hud.clock.textContent = formatClock(state.time);
  for (const key of RESOURCE_KEYS) {
    const el = hud.resources[key];
    if (el) el.textContent = String(state.resources[key] || 0);
  }
  const charted = state.worlds.filter((w) => w.charted).length;
  const found = state.discoveries.filter((d) => d.found).length;
  const done = state.missions.filter((m) => m.done).length;
  hud.worlds.textContent = `${charted}/${state.worlds.length}`;
  hud.discoveries.textContent = `${found}/${state.discoveries.length}`;
  hud.missions.textContent = `${done}/${state.missions.length}`;

  const riding = ship.inAssist;
  hud.assist.textContent = riding
    ? `SLINGSHOT — riding ${riding.name}'s gravity well · thrust half price`
    : '';
  hud.assist.classList.toggle('on', Boolean(riding));

  const target = state.dockTarget;
  hud.dockPrompt.textContent = target && !ship.dockedAt
    ? `In range of ${target.name} — press F to dock`
    : '';
  hud.dockPrompt.classList.toggle('on', Boolean(target) && !ship.dockedAt);

  hud.autopilot.textContent = ship.autopilot
    ? `AUTOPILOT → ${state.worlds.find((w) => w.id === ship.autopilot)?.name ?? ''}  (X to cancel)`
    : '';
  hud.autopilot.classList.toggle('on', Boolean(ship.autopilot));

  hud.fuelWarn.classList.toggle('on', ship.fuel < 25 && !ship.dockedAt);
  hud.scanBtn.disabled = state.phase !== 'playing' || Boolean(ship.dockedAt);
}

/** Resource chip labels, built once for the HUD bar. */
export function resourceChips() {
  return RESOURCE_KEYS.map((key) => ({ key, ...RESOURCES[key] }));
}
