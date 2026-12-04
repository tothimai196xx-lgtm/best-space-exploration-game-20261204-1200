// KESTREL REACH — input.js
// Keyboard and mouse: WASD/arrows thrust the ship, E scans, F docks,
// X cancels the autopilot, wheel zooms the chart, and clicking a world
// sets the autopilot to fly there. Keys are tracked as a held set so
// diagonal thrust and held thrust both feel right.

/** A fresh input state: held keys, mouse position, wheel zoom. */
export function createInput() {
  return {
    keys: new Set(),
    mouseX: 0, mouseY: 0,
    clickX: null, clickY: null, // set on click, consumed by main.js
    wheelDelta: 0,
  };
}

const THRUST_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

/** Thrust direction from the keys currently held, or null when coasting. */
export function thrustFromKeys(input) {
  let x = 0; let y = 0;
  for (const code of input.keys) {
    const dir = THRUST_KEYS[code];
    if (dir) { x += dir[0]; y += dir[1]; }
  }
  if (x === 0 && y === 0) return null;
  return { x, y };
}

/**
 * Wire the listeners. `handlers` is { onScan, onDock, onCancelAutopilot,
 * onMute, onAnyGesture } — main.js supplies the game actions; this file
 * only translates hardware into calls.
 */
export function bindInput(input, canvas, handlers) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyE') handlers.onScan();
    if (e.code === 'KeyF') handlers.onDock();
    if (e.code === 'KeyX') handlers.onCancelAutopilot();
    if (e.code === 'KeyM') handlers.onMute();
    if (handlers.onAnyGesture) handlers.onAnyGesture();
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clickX = e.clientX - r.left;
    input.clickY = e.clientY - r.top;
    if (handlers.onAnyGesture) handlers.onAnyGesture();
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.wheelDelta += e.deltaY;
  }, { passive: false });
}

/** Read and clear the accumulated wheel delta (pixels scrolled). */
export function takeWheel(input) {
  const d = input.wheelDelta;
  input.wheelDelta = 0;
  return d;
}

/** Read and clear a pending click (screen coords), or null. */
export function takeClick(input) {
  if (input.clickX === null) return null;
  const c = { x: input.clickX, y: input.clickY };
  input.clickX = null;
  input.clickY = null;
  return c;
}
