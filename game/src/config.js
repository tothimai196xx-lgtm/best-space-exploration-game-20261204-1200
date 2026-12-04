// KESTREL REACH — config.js
// Every constant and every piece of content data for the game: the star system,
// its 12 worlds, 24 discovery points, 4 resources, 8 upgrades, 12 side missions
// and the log-event texts. No code in here reads the network or the DOM.

export const GAME_TITLE = 'KESTREL REACH';
export const GAME_SUBTITLE = 'A Slingshot Drift expedition to the edge of the charted Reach';

// ---- physics & play tuning -------------------------------------------------
export const PHYSICS = {
  thrustAccel: 150,      // px per second squared while thrusting
  maxSpeed: 340,         // soft speed cap, px per second
  drag: 0.012,           // gentle drift decay per second
  fuelBurnPerSecond: 5,  // fuel spent while thrusting
  scanFuelCost: 3,
  scanCooldownSeconds: 1.5,
  scanRadius: 420,       // base scan reach in px
  dockRadiusExtra: 30,   // dock ring beyond a world's surface
  dockMaxSpeed: 70,      // must be slower than this to dock
  starMass: 12000000,  // gravity strength of Kestrel Prime
  assistRingInner: 1.15, // gravity-assist ring, in world radii
  assistRingOuter: 2.6,
  assistFuelFactor: 0.5, // thrust costs half fuel inside an assist ring
  collisionDamage: 18,   // hull lost on a hard impact
  bounceFactor: 0.45,
};

// ---- resources -------------------------------------------------------------
export const RESOURCES = {
  he3:  { key: 'he3',  name: 'Helium-3',      short: 'He3',  glyph: 'He3', color: '#7dd3fc', blurb: 'Fusion fuel, scooped from gas giants and wrecks.' },
  ti:   { key: 'ti',   name: 'Titanium',      short: 'Ti',   glyph: 'Ti',  color: '#cbd5e1', blurb: 'Hull plate and station stock. Every crew wants it.' },
  xc:   { key: 'xc',   name: 'Xenocrystal',   short: 'XC',   glyph: 'XC',  color: '#c084fc', blurb: 'Alien lattice that hums when the ship is near.' },
  data: { key: 'data', name: 'Ancient Data',  short: 'Data', glyph: 'DATA', color: '#fbbf24', blurb: 'Recovered archives, star charts and dead languages.' },
};
export const RESOURCE_KEYS = ['he3', 'ti', 'xc', 'data'];

// ---- the 12 worlds of the Reach -------------------------------------------
// orbit: distance from Kestrel Prime in px. angle: degrees around the star.
// radius: drawn size in px. yield: resources granted on first docking.
// fuelStation: refuels and repairs on dock. gravity: pull strength (star = 260000).
export const WORLDS = [
  { id: 'ashen',    name: 'Ashen',         kind: 'scorched rock', orbit: 520,  angle: 205, radius: 26, color: '#b45309', color2: '#451a03', gravity: 121700,  fuelStation: false, yield: { ti: 6 },                 blurb: 'A scorched cinder world, cracked by solar flares. Its basalt hides titanium veins.' },
  { id: 'vireo',    name: 'Vireo',         kind: 'desert world',  orbit: 780,  angle: 40,  radius: 30, color: '#d97706', color2: '#78350f', gravity: 162000,  fuelStation: false, yield: { ti: 8, he3: 4 },        blurb: 'Dune seas under a thin amber sky. Old rovers still crawl its equator.' },
  { id: 'harbor',   name: 'Kestrel Harbor',kind: 'home station',  orbit: 1040, angle: 300, radius: 24, color: '#38bdf8', color2: '#0c4a6e', gravity: 103700,  fuelStation: true,  yield: { he3: 6 },                blurb: 'Home port. The Reach Authority refuels, repairs and buys salvage here.' },
  { id: 'brine',    name: 'Brine',         kind: 'ocean world',   orbit: 1350, angle: 120, radius: 38, color: '#0ea5e9', color2: '#164e63', gravity: 259900,  fuelStation: false, yield: { he3: 6, data: 3 },       blurb: 'One endless ocean. Something glints far below the storm line.' },
  { id: 'thistle',  name: 'Thistledown',   kind: 'jungle world',  orbit: 1620, angle: 250, radius: 32, color: '#22c55e', color2: '#14532d', gravity: 184300,  fuelStation: false, yield: { data: 5, ti: 4 },        blurb: 'A green tangle of a world. Spore clouds drift for kilometres above the canopy.' },
  { id: 'cinder',   name: 'Cinder',        kind: 'volcanic world',orbit: 1900, angle: 15,  radius: 30, color: '#ef4444', color2: '#450a0a', gravity: 162000,  fuelStation: false, yield: { ti: 10 },                blurb: 'Lava rivers light the night side. The forges here never cooled.' },
  { id: 'ferrum',   name: 'Ferrum',        kind: 'iron world',    orbit: 2180, angle: 175, radius: 34, color: '#94a3b8', color2: '#334155', gravity: 208100,  fuelStation: false, yield: { ti: 12 },               blurb: 'A ball of exposed iron. The deep shafts go down further than any chart admits.' },
  { id: 'glace',    name: 'Glace',         kind: 'ice world',     orbit: 2500, angle: 285, radius: 36, color: '#bae6fd', color2: '#1e3a5f', gravity: 233300,  fuelStation: false, yield: { xc: 5, data: 3 },        blurb: 'Glacier vaults under a pale sun. The ice keeps what it takes.' },
  { id: 'halo',     name: 'Halo Ring',     kind: 'ring station',  orbit: 2820, angle: 75,  radius: 26, color: '#f59e0b', color2: '#78350f', gravity: 121700,  fuelStation: true,  yield: { he3: 8 },                blurb: 'A trade ring around a dead moon. Fuel, gossip and black-market charts.' },
  { id: 'nyx',      name: 'Nyx',           kind: 'dark world',    orbit: 3120, angle: 335, radius: 30, color: '#6d28d9', color2: '#1e1b4b', gravity: 162000,  fuelStation: false, yield: { xc: 8 },                 blurb: 'A world that drinks the light. Its monoliths predate every known culture.' },
  { id: 'aurelia',  name: 'Aurelia',       kind: 'gas giant',     orbit: 3480, angle: 145, radius: 64, color: '#fbbf24', color2: '#92400e', gravity: 737300, fuelStation: false, yield: { he3: 14 },               blurb: 'A banded giant. Scoop ships skim its storms for helium-3.' },
  { id: 'farwatch', name: 'Farwatch',      kind: 'edge outpost',  orbit: 3920, angle: 225, radius: 22, color: '#e879f9', color2: '#701a75', gravity: 87100,  fuelStation: true,  yield: { data: 6, xc: 4 },       blurb: 'The last lit window in the Reach. Beyond it, the charts are blank.' },
];

// ---- the 24 discovery points ----------------------------------------------
// orbit/angle place each point in the system; offset nudges it off the orbit
// line so points read as distinct sites. reward is granted when the point is
// scanned and logged. flavor is the log entry the crew writes on discovery.
export const DISCOVERIES = [
  { id: 'd01', name: 'Wreck of the ISV Meridian', type: 'derelict', orbit: 560,  angle: 218, ox: 60,  oy: -40, reward: { ti: 6 },          flavor: 'A survey ship, cold for a decade. Her cargo racks are intact — titanium plate, stacked neat.' },
  { id: 'd02', name: 'Solar Flare Cache',         type: 'cache',    orbit: 480,  angle: 190, ox: -70, oy: 55,  reward: { he3: 8 },         flavor: 'A shielded pod tucked in Ashen\'s shadow, full of refined helium-3. Someone meant to come back.' },
  { id: 'd03', name: 'Vireo Dust Mine',           type: 'mine',     orbit: 820,  angle: 52,  ox: 50,  oy: 60,  reward: { ti: 8 },          flavor: 'An open pit mine, abandoned mid-shift. The drills are still warm from the sun.' },
  { id: 'd04', name: 'Nomad Signal',              type: 'signal',   orbit: 740,  angle: 28,  ox: -60, oy: -70, reward: { data: 4 },        flavor: 'A repeating signal in no known code. It counts down, then starts over. We recorded all of it.' },
  { id: 'd05', name: 'Harbor Debris Field',       type: 'derelict', orbit: 1080, angle: 312, ox: 70,  oy: 30,  reward: { ti: 5 },          flavor: 'Old hull panels and a docking clamp, drifting in formation like a parade that never ended.' },
  { id: 'd06', name: 'Old Survey Beacon',         type: 'beacon',   orbit: 1000, angle: 288, ox: -80, oy: 40,  reward: { data: 3 },        flavor: 'A first-generation beacon, still chirping its position. Its archive names three sites we had not charted.' },
  { id: 'd07', name: 'Sunken Archive',            type: 'ruin',     orbit: 1390, angle: 132, ox: 55,  oy: -65, reward: { data: 6 },        flavor: 'A structure under Brine\'s shallows, older than the colony. Its walls are covered in star maps.' },
  { id: 'd08', name: 'Brine Vent Field',          type: 'anomaly',  orbit: 1310, angle: 108, ox: -65, oy: 70,  reward: { he3: 6 },         flavor: 'Hydrothermal vents boiling helium-3 out of the deep. The water glows faint blue around them.' },
  { id: 'd09', name: 'Overgrown Colony',          type: 'ruin',     orbit: 1660, angle: 262, ox: 60,  oy: 50,  reward: { data: 5, ti: 4 }, flavor: 'A colony swallowed by the jungle. The greenhouses still grow something — we took cuttings and data.' },
  { id: 'd10', name: 'Spore Cloud',               type: 'anomaly',  orbit: 1580, angle: 238, ox: -70, oy: -55, reward: { he3: 5 },        flavor: 'A drifting cloud of spores, kilometres wide. Filtered right, it refines into clean fuel.' },
  { id: 'd11', name: 'Magma Forge',               type: 'mine',     orbit: 1940, angle: 27,  ox: 65,  oy: -50, reward: { ti: 10 },        flavor: 'A forge built into a lava flow, still stamping plates. We loaded the finished stack.' },
  { id: 'd12', name: 'Cinder Obelisk',            type: 'ruin',     orbit: 1860, angle: 3,   ox: -60, oy: 65,  reward: { data: 6 },        flavor: 'A black obelisk that is warm to the touch and covered in writing no one can read. Yet.' },
  { id: 'd13', name: 'Ferrum Deep Shaft',         type: 'mine',     orbit: 2220, angle: 187, ox: 70,  oy: -45, reward: { ti: 12 },        flavor: 'The deepest shaft in the Reach. Its lift still runs, and its bins are full of dressed iron.' },
  { id: 'd14', name: 'Abandoned Hauler',          type: 'derelict', orbit: 2140, angle: 163, ox: -75, oy: 60,  reward: { he3: 6 },        flavor: 'A hauler with her tanks full and her crew gone. The log ends mid-sentence. We took the fuel.' },
  { id: 'd15', name: 'Glacier Vault',             type: 'cache',    orbit: 2540, angle: 297, ox: 60,  oy: -60, reward: { xc: 5 },         flavor: 'A vault sunk in the ice, holding xenocrystal in stasis cradles. It hums when the hatch opens.' },
  { id: 'd16', name: 'Frozen Signal',             type: 'signal',   orbit: 2460, angle: 273, ox: -65, oy: -50, reward: { data: 5 },       flavor: 'A signal frozen into the ice itself, repeating a star chart of a system no one has found.' },
  { id: 'd17', name: 'Ring Scrapyard',            type: 'derelict', orbit: 2860, angle: 87,  ox: 75,  oy: 45,  reward: { ti: 8 },          flavor: 'A scrapyard of decommissioned ships, parked in a ring. The good plate is still good.' },
  { id: 'd18', name: 'Halo Listening Post',       type: 'signal',   orbit: 2780, angle: 63,  ox: -70, oy: -60, reward: { data: 4 },       flavor: 'A listening post aimed at the dark between stars. It heard something once. The tape is in our hold.' },
  { id: 'd19', name: 'Nyx Monolith',              type: 'ruin',     orbit: 3160, angle: 347, ox: 60,  oy: 55,  reward: { xc: 8 },         flavor: 'A monolith that drinks light and gives back a low, steady note. Xenocrystal veins run through its base.' },
  { id: 'd20', name: 'Dark Matter Wisp',          type: 'anomaly',  orbit: 3080, angle: 323, ox: -70, oy: 70,  reward: { he3: 8 },        flavor: 'A wisp of something that bends starlight. It condenses into fuel if you are patient and careful.' },
  { id: 'd21', name: 'Storm Diver Wreck',         type: 'derelict', orbit: 3520, angle: 157, ox: 70,  oy: -55, reward: { xc: 6 },         flavor: 'A storm-diver that went too deep into Aurelia and came back up empty-handed — except for her crystal hold.' },
  { id: 'd22', name: 'He3 Scoop Array',           type: 'mine',     orbit: 3440, angle: 133, ox: -80, oy: 60,  reward: { he3: 14 },       flavor: 'A scoop array left running in Aurelia\'s upper storms. Its tanks are full and waiting.' },
  { id: 'd23', name: 'Farwatch Log Buoy',         type: 'beacon',   orbit: 3960, angle: 237, ox: 65,  oy: -50, reward: { data: 6 },       flavor: 'A buoy holding a century of Farwatch logs — every ship that ever went beyond, and whether it came back.' },
  { id: 'd24', name: 'The Last Lighthouse',       type: 'ruin',     orbit: 3880, angle: 213, ox: -60, oy: 65,  reward: { xc: 10, data: 6 }, flavor: 'A lighthouse at the edge of everything, still turning. Its lamp is a single flawless xenocrystal.' },
];

// Discovery type icons (single letters drawn on the map) and colours.
export const DISCOVERY_TYPES = {
  derelict: { glyph: 'W', color: '#f87171', label: 'derelict wreck' },
  mine:     { glyph: 'M', color: '#fbbf24', label: 'mine' },
  ruin:     { glyph: 'R', color: '#c084fc', label: 'ruin' },
  signal:   { glyph: 'S', color: '#7dd3fc', label: 'signal' },
  anomaly:  { glyph: 'A', color: '#34d399', label: 'anomaly' },
  cache:    { glyph: 'C', color: '#f472b6', label: 'cache' },
  beacon:   { glyph: 'B', color: '#fde68a', label: 'beacon' },
};

// ---- upgrades (buyable at fuel stations) -----------------------------------
export const UPGRADES = [
  { id: 'tanks',     name: 'Extended Tanks',     cost: { ti: 10 },           desc: '+60 max fuel. Carry the Reach in your hold.' },
  { id: 'thrusters', name: 'Efficient Thrusters',cost: { ti: 8, he3: 6 },   desc: 'Thrust burns 25% less fuel.' },
  { id: 'scanner',   name: 'Long-Range Scanner',cost: { data: 6, xc: 4 },   desc: '+45% scan radius. See further, find more.' },
  { id: 'cargo',     name: 'Cargo Racks',        cost: { ti: 10 },           desc: '+50% resources from every dock and discovery.' },
  { id: 'hull',      name: 'Reinforced Hull',    cost: { ti: 12 },           desc: '+50 max hull. Bounce off the rocks, gently.' },
  { id: 'survey',    name: 'Survey Computer',    cost: { data: 8 },          desc: 'Scans reveal points 25% further out, and auto-mark them.' },
  { id: 'afterburn', name: 'Ion Afterburner',    cost: { he3: 8, xc: 6 },    desc: '+35% thrust. Get there before the window closes.' },
  { id: 'deeparray', name: 'Deep Array',         cost: { data: 10, xc: 8 },  desc: 'Undiscovered points glimmer faintly at twice scan range.' },
];

// ---- side missions ----------------------------------------------------------
// check kinds: dock (first dock at world), chart (n worlds charted),
// scan (n discoveries found), salvage (n derelict discoveries found),
// hold (own n of a resource right now), collected (n of a resource found total),
// reach (dock at world), slingshot (n gravity assists flown).
export const MISSIONS = [
  { id: 'm01', title: 'First Light',      kind: 'dock',      target: 'harbor',   reward: { he3: 6 },  desc: 'Dock at Kestrel Harbor, your home port.' },
  { id: 'm02', title: 'Cartographer I',   kind: 'chart',     target: 4,          reward: { ti: 6 },   desc: 'Chart any 4 worlds of the Reach.' },
  { id: 'm03', title: 'Salvager',         kind: 'salvage',   target: 3,          reward: { ti: 8 },   desc: 'Recover 3 derelict wrecks.' },
  { id: 'm04', title: 'Deep Scanner',     kind: 'scan',      target: 10,         reward: { data: 5 }, desc: 'Find 10 discovery points with the scanner.' },
  { id: 'm05', title: 'Fuel Baron',       kind: 'hold',      target: 50, resource: 'he3', reward: { xc: 4 }, desc: 'Hold 50 Helium-3 in the cargo hold at once.' },
  { id: 'm06', title: 'Ancient Echoes',   kind: 'collected', target: 20, resource: 'data', reward: { xc: 5 }, desc: 'Recover 20 Ancient Data in total.' },
  { id: 'm07', title: 'Cartographer II',  kind: 'chart',     target: 8,          reward: { ti: 10 },  desc: 'Chart any 8 worlds of the Reach.' },
  { id: 'm08', title: 'Xenologist',       kind: 'collected', target: 15, resource: 'xc',  reward: { he3: 10 }, desc: 'Recover 15 Xenocrystal in total.' },
  { id: 'm09', title: 'Titan Haul',       kind: 'hold',      target: 40, resource: 'ti',  reward: { data: 6 }, desc: 'Hold 40 Titanium in the cargo hold at once.' },
  { id: 'm10', title: 'Slingshot Ace',    kind: 'slingshot', target: 3,          reward: { he3: 8 },  desc: 'Ride 3 gravity assists past the worlds.' },
  { id: 'm11', title: 'The Far Edge',     kind: 'reach',     target: 'farwatch', reward: { xc: 8 },  desc: 'Dock at Farwatch, the last lit window.' },
  { id: 'm12', title: 'Master of the Reach', kind: 'chart',   target: 12,         reward: { xc: 10 }, desc: 'Chart all 12 worlds. Complete the Reach Chart.' },
];

// ---- log-event texts (40+ entries across discoveries, arrivals, warnings) --
export const LOG_TEXTS = {
  launch: 'KESTREL REACH expedition launched from Kestrel Harbor. Twelve worlds, twenty-four rumours. Chart them all.',
  scanEmpty: 'Scan complete — nothing new in range. The Reach keeps its secrets for now.',
  scanFound: (n) => `Scan complete — ${n} new contact${n === 1 ? '' : 's'} on the scope. Marked on the chart.`,
  scanCooldown: 'Scanner is still cycling. Give it a breath.',
  lowFuel: 'WARNING: fuel below 25%. Plot a course to a station — Harbor, Halo Ring or Farwatch.',
  fuelEmpty: 'FUEL EMPTY. The ship is drifting on momentum alone. Find a station or a gravity well.',
  stranded: 'The Kestrel has drifted to a stop with empty tanks, far from any station. The expedition ends here.',
  hullLow: 'WARNING: hull integrity below 30%. Dock at a station to repair.',
  hullGone: 'Hull breach — the Kestrel is coming apart. The expedition ends here.',
  dockPrompt: (name) => `In dock range of ${name}. Slow down and press F to dock.`,
  docked: (name) => `Docked at ${name}.`,
  dockedFirst: (name) => `Docked at ${name} — new world charted.`,
  undocked: (name) => `Undocked from ${name}. The Reach is open again.`,
  refuel: 'Tanks topped up, hull patched. The station crew wave you off.',
  notEnoughFuel: 'Not enough fuel to run the thrusters. Conserve, or drift to a station.',
  autopilotSet: (name) => `Autopilot set: ${name}. Hold on — the drift does the work.`,
  autopilotOff: 'Autopilot off. Manual control.',
  autopilotArrived: (name) => `Autopilot arrival: ${name} in range. Slow down to dock.`,
  assist: (name) => `SLINGSHOT — riding ${name}'s gravity well. Thrust costs half fuel here.`,
  assistDone: (n) => `Gravity assist complete (${n} flown this expedition).`,
  upgradeBought: (name) => `Upgrade installed: ${name}. The ship feels different already.`,
  upgradePoor: (name) => `Cannot afford ${name} — not enough cargo to trade.`,
  upgradeStationOnly: 'Upgrades are fitted at stations only — Harbor, Halo Ring or Farwatch.',
  missionDone: (title) => `MISSION COMPLETE — ${title}. Reward stowed in the hold.`,
  worldBlurb: (name, blurb) => `${name}: ${blurb}`,
  win: 'REACH CHART COMPLETE. All twelve worlds charted. The Kestrel turns for home with a full hold and a full chart.',
  clickWorld: 'Click a world to set the autopilot, or fly by hand with WASD.',
  restart: 'A new expedition begins. The Reach is waiting.',
};
