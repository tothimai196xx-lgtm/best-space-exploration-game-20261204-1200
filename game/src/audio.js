// KESTREL REACH — audio.js
// All sound is synthesized with WebAudio: no audio files, no network.
// A soft thruster wash, a scanner ping, a discovery chime, a dock thud,
// warnings and a small win fanfare. The context starts on the first user
// gesture (the Start button), as browsers require.

let ctx = null;
let master = null;
let muted = false;
let thrustNodes = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  } catch (e) { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.35;
  return muted;
}

export function isMuted() { return muted; }

/** A short oscillator blip with an exponential fade. */
function blip(freqStart, freqEnd, seconds, type = 'sine', volume = 0.5, delay = 0) {
  if (!ctx || !master || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export function playScan() {
  blip(1320, 320, 0.55, 'sine', 0.5);
  blip(660, 660, 0.18, 'triangle', 0.2, 0.05);
}

/** A discovery lands: a rising three-note chime. */
export function playDiscovery() {
  blip(523, 523, 0.22, 'sine', 0.45);
  blip(659, 659, 0.22, 'sine', 0.45, 0.09);
  blip(784, 784, 0.4, 'sine', 0.5, 0.18);
}

export function playDock() {
  blip(180, 60, 0.3, 'triangle', 0.6);
  blip(90, 45, 0.35, 'sine', 0.5, 0.05);
}

export function playWarning() {
  blip(440, 440, 0.14, 'square', 0.18);
  blip(440, 440, 0.14, 'square', 0.18, 0.2);
}

export function playClick() {
  blip(880, 880, 0.06, 'triangle', 0.25);
}

/** A small fanfare for completing the Reach Chart. */
export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.5, 'sine', 0.45, i * 0.13));
}

/** Start the thruster wash while the ship burns, stop it when it coasts. */
export function setThrustSound(on) {
  if (!ctx || !master) return;
  if (on && !thrustNodes) {
    const src = ctx.createBufferSource();
    const len = ctx.sampleRate * 1;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = muted ? 0 : 0.12;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    thrustNodes = { src, gain };
  } else if (!on && thrustNodes) {
    try { thrustNodes.src.stop(); } catch (e) { /* already stopped */ }
    thrustNodes = null;
  }
}
