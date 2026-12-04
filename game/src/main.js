// KESTREL REACH — main.js
// The expedition itself: game state, the frame loop, start / win / lose,
// scanning, docking, the shop, the mission board, and the demo states the
// screenshots are taken from (?demo=cover|scan|dock|win) plus a scripted
// self-test (?selftest=1) that plays the game with fixed steps and reports
// into #selftest. Nothing here fetches anything over the network.

import { GAME_TITLE, RESOURCES, RESOURCE_KEYS, UPGRADES, LOG_TEXTS, PHYSICS } from './config.js';
import { buildWorlds, buildDiscoveries, dockableWorld, worldAt, STAR } from './world.js';
import { createShip, stepShip, autopilotInput, isStranded, shipStats } from './ship.js';
import { fireScanner, drainReveals, collectDiscovery, dockAt, undock, gainSummary, dockTarget } from './scan.js';
import { createMissions, checkMissions, buyUpgrade, shopList, missionProgress, upgradePriceLine } from './missions.js';
import { createLog, addLog, formatClock } from './log.js';
import { bindHud, updateHud } from './hud.js';
import { createInput, bindInput, thrustFromKeys, takeWheel, takeClick } from './input.js';
import { buildBackdrop, makeCamera, renderFrame } from './render.js';
import { initAudio, playScan, playDiscovery, playDock, playWarning, playClick, playWin, setThrustSound, toggleMute } from './audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const backdrop = buildBackdrop(2048);
const hud = bindHud(document);
const input = createInput();
const log = createLog(document.getElementById('log-list'));

let state = null;
let demoFreeze = false; // demo screenshots hold a frozen, composed frame
let rafId = 0;
let lastTs = 0;

window.addEventListener('error', (e) => { window.__kestrelErrors = window.__kestrelErrors || []; window.__kestrelErrors.push(String(e.message)); });
window.addEventListener('unhandledrejection', (e) => { window.__kestrelErrors = window.__kestrelErrors || []; window.__kestrelErrors.push('rejection: ' + String(e.reason)); });

/** A brand-new expedition. */
function createState() {
  const ship = createShip();
  const s = {
    phase: 'start', // start | playing | won | lost
    time: 0,
    ship,
    worlds: buildWorlds(),
    discoveries: buildDiscoveries(),
    resources: { he3: 0, ti: 0, xc: 0, data: 0 },
    collected: { he3: 0, ti: 0, xc: 0, data: 0 },
    salvaged: 0,
    upgrades: [],
    missions: createMissions(),
    stats: shipStats(ship, []),
    scanRings: [],
    pendingReveals: [],
    lastScanAt: -99,
    dockTarget: null,
    zoom: 1,
    loseReason: '',
    warnedFuel: false,
    warnedHull: false,
    camera: null,
  };
  s.camera = makeCamera(canvas, ship, s.zoom);
  return s;
}

function refreshStats() {
  state.stats = shipStats(state.ship, state.upgrades);
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

/* ------------------------------------------------------------------ actions */

function startGame() {
  if (state.phase === 'playing') return;
  initAudio();
  state.phase = 'playing';
  document.getElementById('start-overlay').classList.add('hidden');
  document.getElementById('end-overlay').classList.add('hidden');
  addLog(log, state.time, LOG_TEXTS.launch, 'info');
  addLog(log, state.time, LOG_TEXTS.clickWorld, 'info');
  playClick();
}

function doScan() {
  if (state.phase !== 'playing' || state.ship.dockedAt) return;
  const res = fireScanner(state, state.pendingReveals);
  if (!res.ok) {
    if (res.reason === 'cooldown') addLog(log, state.time, LOG_TEXTS.scanCooldown, 'warning');
    if (res.reason === 'fuel') { addLog(log, state.time, LOG_TEXTS.notEnoughFuel, 'warning'); playWarning(); }
    return;
  }
  playScan();
  if (res.revealed.length === 0) {
    addLog(log, state.time, LOG_TEXTS.scanEmpty, 'info');
  }
}

function doDock() {
  if (state.phase !== 'playing') return;
  if (state.ship.dockedAt) { doUndock(); return; }
  const target = dockTarget(state);
  if (!target) return;
  const report = dockAt(state, target);
  playDock();
  setThrustSound(false);
  if (report.first) {
    addLog(log, state.time, LOG_TEXTS.dockedFirst(target.name), 'success');
    addLog(log, state.time, LOG_TEXTS.worldBlurb(target.name, target.blurb), 'info');
    if (Object.keys(report.gained).length) {
      addLog(log, state.time, `Survey yield: ${gainSummary(report.gained, nameOf)}`, 'success');
    }
  } else {
    addLog(log, state.time, LOG_TEXTS.docked(target.name), 'info');
  }
  if (report.refueled) addLog(log, state.time, LOG_TEXTS.refuel, 'success');
  refreshStats();
  showDockPanel(target);
  checkMissionsNow();
  checkWin();
}

function doUndock() {
  const world = undock(state);
  if (!world) return;
  addLog(log, state.time, LOG_TEXTS.undocked(world.name), 'info');
  hideDockPanel();
  playClick();
}

function setAutopilot(world) {
  if (state.phase !== 'playing' || state.ship.dockedAt) return;
  state.ship.autopilot = world.id;
  addLog(log, state.time, LOG_TEXTS.autopilotSet(world.name), 'info');
  playClick();
}

function cancelAutopilot() {
  if (!state.ship.autopilot) return;
  state.ship.autopilot = null;
  addLog(log, state.time, LOG_TEXTS.autopilotOff, 'info');
}

const nameOf = {};
for (const key of RESOURCE_KEYS) nameOf[key] = RESOURCES[key].name;

/* ------------------------------------------------------------- mission board */

function checkMissionsNow() {
  const done = checkMissions(state);
  for (const m of done) {
    addLog(log, state.time, LOG_TEXTS.missionDone(m.title), 'mission');
    if (Object.keys(m.reward).length) {
      addLog(log, state.time, `Reward: ${gainSummary(m.reward, nameOf)}`, 'success');
    }
    playDiscovery();
  }
  renderMissionBoard();
  return done;
}

function renderMissionBoard() {
  const ul = document.getElementById('mission-list');
  ul.innerHTML = '';
  for (const m of state.missions) {
    const [have, need] = missionProgress(m, state);
    const li = document.createElement('li');
    li.className = m.done ? 'mission done' : 'mission';
    const title = document.createElement('span');
    title.className = 'mission-title';
    title.textContent = (m.done ? '✓ ' : '') + m.title;
    const prog = document.createElement('span');
    prog.className = 'mission-prog';
    prog.textContent = `${have}/${need}`;
    const desc = document.createElement('div');
    desc.className = 'mission-desc';
    desc.textContent = m.desc;
    li.append(title, prog, desc);
    ul.appendChild(li);
  }
}

/* ---------------------------------------------------------------- dock panel */

function showDockPanel(world) {
  const panel = document.getElementById('dock-panel');
  document.getElementById('dock-title').textContent = world.name;
  document.getElementById('dock-kind').textContent = world.kind + (world.fuelStation ? ' · FUEL STATION' : '');
  document.getElementById('dock-blurb').textContent = world.blurb;
  document.getElementById('dock-gained').textContent = world.charted && Object.keys(world.yield).length
    ? `Survey yield on first dock: ${gainSummary(world.yield, nameOf)}`
    : '';
  document.getElementById('dock-refuel').textContent = world.fuelStation
    ? 'Tanks full · Hull repaired · Upgrades fitted here.'
    : 'No refuelling here — stations only: Harbor, Halo Ring, Farwatch.';
  renderShop(world);
  panel.classList.remove('hidden');
}

function renderShop(world) {
  const list = document.getElementById('shop-list');
  list.innerHTML = '';
  const shop = shopList(state);
  const station = world.fuelStation;
  for (const u of shop) {
    const row = document.createElement('div');
    row.className = 'shop-row' + (u.owned ? ' owned' : '');
    const name = document.createElement('span');
    name.className = 'shop-name';
    name.textContent = u.name;
    const price = document.createElement('span');
    price.className = 'shop-price';
    price.textContent = u.owned ? 'INSTALLED' : upgradePriceLine(u);
    const btn = document.createElement('button');
    btn.className = 'shop-buy';
    btn.textContent = u.owned ? '—' : 'Install';
    btn.disabled = u.owned || !station || !u.affordable;
    btn.addEventListener('click', () => {
      const res = buyUpgrade(state, u.id);
      if (res.ok) {
        addLog(log, state.time, LOG_TEXTS.upgradeBought(res.upgrade.name), 'success');
        playDiscovery();
        refreshStats();
      } else if (res.reason === 'poor') {
        addLog(log, state.time, LOG_TEXTS.upgradePoor(u.name), 'warning');
        playWarning();
      } else if (res.reason === 'station') {
        addLog(log, state.time, LOG_TEXTS.upgradeStationOnly, 'warning');
      }
      renderShop(world);
    });
    const desc = document.createElement('div');
    desc.className = 'shop-desc';
    desc.textContent = u.desc;
    row.append(name, price, btn, desc);
    list.appendChild(row);
  }
}

function hideDockPanel() {
  document.getElementById('dock-panel').classList.add('hidden');
}

/* ------------------------------------------------------------------- win/lose */

function checkWin() {
  if (state.phase !== 'playing') return;
  if (state.worlds.every((w) => w.charted)) {
    state.phase = 'won';
    setThrustSound(false);
    addLog(log, state.time, LOG_TEXTS.win, 'success');
    playWin();
    showEnd(true);
  }
}

function checkLose() {
  if (state.phase !== 'playing') return;
  if (state.ship.hull <= 0) {
    state.phase = 'lost';
    state.loseReason = LOG_TEXTS.hullGone;
    showEnd(false);
    return;
  }
  if (isStranded(state.ship, state.worlds)) {
    state.phase = 'lost';
    state.loseReason = LOG_TEXTS.stranded;
    addLog(log, state.time, LOG_TEXTS.stranded, 'warning');
    showEnd(false);
  }
}

function endStatsLine() {
  const charted = state.worlds.filter((w) => w.charted).length;
  const found = state.discoveries.filter((d) => d.found).length;
  const done = state.missions.filter((m) => m.done).length;
  return [
    `Time: ${formatClock(state.time)}`,
    `Worlds charted: ${charted} / 12`,
    `Discoveries: ${found} / 24`,
    `Missions: ${done} / 12`,
    `Helium-3 ${state.resources.he3} · Titanium ${state.resources.ti} · Xenocrystal ${state.resources.xc} · Ancient Data ${state.resources.data}`,
    `Gravity assists: ${state.ship.assistsFlown}`,
  ].join('  ·  ');
}

function showEnd(won) {
  const overlay = document.getElementById('end-overlay');
  document.getElementById('end-title').textContent = won ? 'REACH CHART COMPLETE' : 'EXPEDITION LOST';
  document.getElementById('end-text').textContent = won
    ? 'All twelve worlds charted. The Kestrel turns for home with a full hold and a full chart.'
    : state.loseReason;
  document.getElementById('end-stats').textContent = endStatsLine();
  overlay.classList.remove('hidden');
}

function resetGame() {
  cancelAnimationFrame(rafId);
  const keepLogEl = log.listEl;
  keepLogEl.innerHTML = '';
  state = createState();
  log.entries = [];
  hideDockPanel();
  renderMissionBoard();
  document.getElementById('end-overlay').classList.add('hidden');
  document.getElementById('start-overlay').classList.remove('hidden');
  addLog(log, state.time, LOG_TEXTS.restart, 'info');
  lastTs = 0;
  rafId = requestAnimationFrame(frame);
}

/* ---------------------------------------------------------------------- loop */

function update(dt) {
  if (state.phase !== 'playing') return;
  state.time += dt;

  // --- input: keyboard thrust wins over autopilot
  const keys = thrustFromKeys(input);
  let thrust = keys;
  if (!thrust && state.ship.autopilot) thrust = autopilotInput(state.ship, state.worlds);
  if (thrust && state.ship.fuel <= 0 && state.ship.autopilot) {
    state.ship.autopilot = null;
    addLog(log, state.time, LOG_TEXTS.notEnoughFuel, 'warning');
  }
  stepShip(state.ship, state.worlds, state.upgrades, thrust, dt);
  setThrustSound(state.ship.thrusting && state.phase === 'playing');

  // --- autopilot arrival: coast in and offer the dock
  if (state.ship.autopilot) {
    const target = state.worlds.find((w) => w.id === state.ship.autopilot);
    if (target) {
      const d = Math.hypot(target.x - state.ship.x, target.y - state.ship.y);
      if (d < target.radius + 130 && Math.hypot(state.ship.vx, state.ship.vy) < 90) {
        state.ship.autopilot = null;
        addLog(log, state.time, LOG_TEXTS.autopilotArrived(target.name), 'info');
      }
    }
  }

  // --- click: pick a world for the autopilot
  const click = takeClick(input);
  if (click) {
    const world = worldAt(state.worlds, screenToWorldX(click.x), screenToWorldY(click.y), 30);
    if (world) setAutopilot(world);
  }

  // --- zoom
  const wheel = takeWheel(input);
  if (wheel !== 0) {
    state.zoom = Math.min(1.8, Math.max(0.45, state.zoom * (wheel > 0 ? 0.92 : 1.09)));
  }

  // --- scan reveals land one at a time
  for (const point of drainReveals(state, state.pendingReveals)) {
    collectDiscovery(state, point);
    addLog(log, state.time, `DISCOVERED — ${point.name}: ${point.flavor}`, 'discovery');
    addLog(log, state.time, `Recovered: ${gainSummary(point.reward, nameOf)}`, 'success');
    playDiscovery();
  }
  if (state.pendingReveals.length === 0 && state.lastScanAt > 0 && !state.scanAnnounced) {
    state.scanAnnounced = true;
  }

  // --- dock prompt target
  state.dockTarget = dockTarget(state);

  // --- warnings, once per crossing
  if (state.ship.fuel < 25 && !state.warnedFuel) {
    state.warnedFuel = true;
    addLog(log, state.time, LOG_TEXTS.lowFuel, 'warning');
    playWarning();
  }
  if (state.ship.fuel > 40) state.warnedFuel = false;
  if (state.ship.fuel <= 0 && !state.warnedFuelEmpty) {
    state.warnedFuelEmpty = true;
    addLog(log, state.time, LOG_TEXTS.fuelEmpty, 'warning');
    playWarning();
  }
  if (state.ship.fuel > 0) state.warnedFuelEmpty = false;
  if (state.ship.hull < 30 && !state.warnedHull) {
    state.warnedHull = true;
    addLog(log, state.time, LOG_TEXTS.hullLow, 'warning');
    playWarning();
  }
  if (state.ship.hull > 50) state.warnedHull = false;

  // --- gravity-assist callout
  if (state.ship.inAssist && state.ship.assistNotified) {
    const w = state.ship.inAssist;
    if (state.ship.assistNotified !== state.ship.assistLoggedFor) {
      state.ship.assistLoggedFor = state.ship.assistNotified;
      addLog(log, state.time, LOG_TEXTS.assist(w.name), 'info');
    }
  }

  // --- scan rings age out
  state.scanRings = state.scanRings.filter((r) => state.time - r.born <= 3);

  checkMissionsNow();
  checkWin();
  checkLose();
}

function screenToWorldX(sx) { return (sx - canvas.width / 2) / state.zoom + state.camera.x; }
function screenToWorldY(sy) { return (sy - canvas.height / 2) / state.zoom + state.camera.y; }

function frame(ts) {
  rafId = requestAnimationFrame(frame);
  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
  lastTs = ts;
  if (!demoFreeze) update(dt);
  state.camera = makeCamera(canvas, state.ship, state.zoom);
  renderFrame(ctx, canvas, state, backdrop, state.camera);
  updateHud(hud, state);
}

/* ------------------------------------------------------- demo states (shots) */

function applyDemo(name) {
  demoFreeze = true;
  const harbor = state.worlds.find((w) => w.id === 'harbor');
  const brine = state.worlds.find((w) => w.id === 'brine');
  const cinder = state.worlds.find((w) => w.id === 'cinder');
  const markFound = (id) => { const p = state.discoveries.find((d) => d.id === id); if (p) p.found = true; };
  const grant = (res) => { for (const [k, n] of Object.entries(res)) { state.resources[k] += n; state.collected[k] += n; } };

  if (name === 'cover' || name === 'scan') {
    state.phase = 'playing';
    document.getElementById('start-overlay').classList.add('hidden');
    // park the ship just off Brine, drifting toward it, flame on —
    // Brine lands up-right of the ship, clear of the log and mission panels
    state.ship.x = brine.x - 300;
    state.ship.y = brine.y + 200;
    state.ship.vx = 48; state.ship.vy = -27;
    state.ship.angle = Math.atan2(-27, 48);
    state.ship.thrusting = true;
    state.ship.fuel = 78;
    state.time = 872; // T+14:32
    harbor.charted = true; brine.charted = true;
    state.worlds.find((w) => w.id === 'vireo').charted = true;
    grant({ he3: 24, ti: 18, xc: 6, data: 12 });
    markFound('d05'); markFound('d06'); markFound('d03'); markFound('d04');
    markFound('d07'); markFound('d08');
    state.ship.autopilot = 'cinder';
    addLog(log, state.time, LOG_TEXTS.launch, 'info');
    addLog(log, state.time, LOG_TEXTS.dockedFirst('Kestrel Harbor'), 'success');
    addLog(log, state.time, 'DISCOVERED — Harbor Debris Field: Old hull panels and a docking clamp, drifting in formation like a parade that never ended.', 'discovery');
    addLog(log, state.time, 'Recovered: +5 Titanium', 'success');
    addLog(log, state.time, 'DISCOVERED — Sunken Archive: A structure under Brine\'s shallows, older than the colony. Its walls are covered in star maps.', 'discovery');
    addLog(log, state.time, 'Recovered: +6 Ancient Data', 'success');
    addLog(log, state.time, LOG_TEXTS.autopilotSet('Cinder'), 'info');
    if (name === 'scan') {
      state.scanRings.push({ x: state.ship.x, y: state.ship.y, born: state.time - 0.7, radius: state.stats.scanRadius });
      addLog(log, state.time, LOG_TEXTS.scanFound(2), 'info');
      addLog(log, state.time, 'DISCOVERED — Brine Vent Field: Hydrothermal vents boiling helium-3 out of the deep. The water glows faint blue around them.', 'discovery');
      addLog(log, state.time, 'Recovered: +6 Helium-3', 'success');
    }
    renderMissionBoard();
    return;
  }
  if (name === 'dock') {
    state.phase = 'playing';
    document.getElementById('start-overlay').classList.add('hidden');
    state.time = 301; // T+05:01
    harbor.charted = true;
    grant({ he3: 14, ti: 22, xc: 2, data: 8 });
    markFound('d05'); markFound('d06');
    state.ship.x = harbor.x + 10; state.ship.y = harbor.y + 8;
    state.ship.dockedAt = 'harbor';
    state.ship.fuel = state.ship.maxFuel;
    addLog(log, state.time, LOG_TEXTS.launch, 'info');
    addLog(log, state.time, LOG_TEXTS.dockedFirst('Kestrel Harbor'), 'success');
    addLog(log, state.time, LOG_TEXTS.refuel, 'success');
    addLog(log, state.time, 'DISCOVERED — Old Survey Beacon: A first-generation beacon, still chirping its position. Its archive names three sites we had not charted.', 'discovery');
    showDockPanel(harbor);
    renderMissionBoard();
    return;
  }
  if (name === 'win') {
    state.phase = 'won';
    document.getElementById('start-overlay').classList.add('hidden');
    state.time = 2892; // T+48:12
    for (const w of state.worlds) w.charted = true;
    for (const d of state.discoveries.slice(0, 18)) d.found = true;
    grant({ he3: 61, ti: 74, xc: 31, data: 52 });
    state.ship.assistsFlown = 5;
    for (const m of state.missions) m.done = true;
    state.ship.x = state.worlds.find((w) => w.id === 'farwatch').x + 200;
    state.ship.y = state.worlds.find((w) => w.id === 'farwatch').y - 150;
    addLog(log, state.time, LOG_TEXTS.win, 'success');
    showEnd(true);
    renderMissionBoard();
  }
}

/* ------------------------------------------------------------- self-test mode */

function runSelfTest() {
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: Boolean(ok), detail: detail ?? '' });
  try {
    // 1. launch + thrust: the ship moves and burns fuel
    startGame();
    input.keys.add('KeyW');
    for (let i = 0; i < 90; i++) update(1 / 60);
    input.keys.delete('KeyW');
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    check('thrust-moves-ship', speed > 50, `speed=${speed.toFixed(1)}`);
    check('thrust-burns-fuel', state.ship.fuel < 100, `fuel=${state.ship.fuel.toFixed(1)}`);

    // 2. gravity bends the drift (slingshot): coast past Aurelia, velocity turns
    const aurelia = state.worlds.find((w) => w.id === 'aurelia');
    state.ship.x = aurelia.x + 200; state.ship.y = aurelia.y - 120;
    state.ship.vx = -160; state.ship.vy = 0;
    const v0x = state.ship.vx; const v0y = state.ship.vy;
    for (let i = 0; i < 240; i++) update(1 / 60);
    const turned = Math.abs(state.ship.vy - v0y) > 20 || Math.abs(state.ship.vx - v0x) > 20;
    check('gravity-bends-drift', turned, `dv=(${(state.ship.vx - v0x).toFixed(1)}, ${(state.ship.vy - v0y).toFixed(1)})`);

    // 3. scan finds a discovery and logs it
    const d07 = state.discoveries.find((d) => d.id === 'd07');
    state.ship.x = d07.x + 100; state.ship.y = d07.y + 60;
    state.ship.vx = 0; state.ship.vy = 0;
    const dataBefore = state.resources.data;
    doScan();
    for (let i = 0; i < 180; i++) update(1 / 60);
    check('scan-finds-discovery', d07.found, 'd07 Sunken Archive');
    check('scan-grants-resource', state.resources.data > dataBefore, `data ${dataBefore} -> ${state.resources.data}`);
    check('log-records-discovery', log.entries.some((e) => e.text.includes('Sunken Archive')), 'log has Sunken Archive');

    // 4. dock at Harbor: charts the world, refuels, completes First Light
    const harbor = state.worlds.find((w) => w.id === 'harbor');
    state.ship.x = harbor.x + 20; state.ship.y = harbor.y + 10;
    state.ship.vx = 0; state.ship.vy = 0;
    state.ship.fuel = 40;
    doDock();
    check('dock-charts-world', harbor.charted, 'harbor charted');
    check('dock-refuels', state.ship.fuel === state.ship.maxFuel, `fuel=${state.ship.fuel}`);
    check('mission-first-light', state.missions.find((m) => m.id === 'm01').done, 'm01 done');
    updateHud(hud, state); // the rAF loop does not run in self-test mode
    check('hud-counts', document.getElementById('stat-worlds').textContent.startsWith('1'), 'worlds HUD shows 1');

    // 5. upgrade purchase at the station
    state.resources.ti = 30;
    const bought = buyUpgrade(state, 'tanks');
    check('upgrade-purchase', bought.ok && state.upgrades.includes('tanks'), 'tanks installed');
    check('upgrade-effect', state.ship.maxFuel === 160, `maxFuel=${state.ship.maxFuel}`);

    // 6. win: chart every world
    doUndock();
    for (const w of state.worlds) w.charted = true;
    update(1 / 60);
    check('win-when-chart-complete', state.phase === 'won', `phase=${state.phase}`);

    // 7. lose: stranded with empty tanks, far from any station
    resetGame();
    startGame();
    state.ship.x = 2000; state.ship.y = -1500;
    state.ship.vx = 0; state.ship.vy = 0;
    state.ship.fuel = 0;
    update(1 / 60);
    check('lose-when-stranded', state.phase === 'lost', `phase=${state.phase}`);
  } catch (err) {
    results.push({ name: 'selftest-crashed', ok: false, detail: String(err && err.stack || err) });
  }
  const errors = window.__kestrelErrors || [];
  check('no-console-errors', errors.length === 0, errors.join(' | ').slice(0, 400));
  const el = document.getElementById('selftest');
  el.textContent = JSON.stringify({ passed: results.filter((r) => r.ok).length, total: results.length, results }, null, 2);
  // one last paint so the dumped DOM also shows the final frame's HUD
  state.camera = makeCamera(canvas, state.ship, state.zoom);
  renderFrame(ctx, canvas, state, backdrop, state.camera);
  updateHud(hud, state);
}

/* ---------------------------------------------------------------------- boot */

bindInput(input, canvas, {
  onScan: () => doScan(),
  onDock: () => doDock(),
  onCancelAutopilot: () => cancelAutopilot(),
  onMute: () => { const m = toggleMute(); document.getElementById('mute-btn').textContent = m ? 'SOUND OFF' : 'SOUND ON'; },
  onAnyGesture: () => initAudio(),
});
document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('again-btn').addEventListener('click', resetGame);
document.getElementById('scan-btn').addEventListener('click', doScan);
document.getElementById('undock-btn').addEventListener('click', doUndock);
document.getElementById('mute-btn').addEventListener('click', (e) => {
  const m = toggleMute();
  e.target.textContent = m ? 'SOUND OFF' : 'SOUND ON';
});
document.getElementById('mission-toggle').addEventListener('click', (e) => {
  const panel = document.getElementById('mission-panel');
  panel.classList.toggle('collapsed');
  e.target.textContent = panel.classList.contains('collapsed') ? 'MISSIONS ▸' : 'MISSIONS ▾';
});
document.getElementById('dock-btn').addEventListener('click', doDock);

state = createState();
renderMissionBoard();
document.title = `${GAME_TITLE} — a Slingshot Drift expedition`;

const params = new URLSearchParams(location.search);
if (params.has('selftest')) {
  runSelfTest();
} else {
  const demo = params.get('demo');
  if (demo) applyDemo(demo);
  rafId = requestAnimationFrame(frame);
}
