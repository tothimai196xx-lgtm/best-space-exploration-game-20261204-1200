// KESTREL REACH — log.js
// The expedition log: every discovery, warning and arrival the crew writes
// down, kept in order and shown in the log panel. Kinds colour the entry:
// info, discovery, warning, success, mission.

export const LOG_KINDS = ['info', 'discovery', 'warning', 'success', 'mission'];

/** A fresh log: an empty entry list and its DOM panel. */
export function createLog(listEl) {
  return { entries: [], listEl };
}

/** Format the mission clock: seconds since launch as T+MM:SS. */
export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `T+${mm}:${ss}`;
}

/** Add one entry and paint it into the panel (newest at the bottom). */
export function addLog(log, clockSeconds, text, kind = 'info') {
  const entry = { at: formatClock(clockSeconds), text, kind };
  log.entries.push(entry);
  if (log.entries.length > 200) log.entries.shift();
  if (!log.listEl) return entry;
  const li = document.createElement('div');
  li.className = `log-line log-${kind}`;
  const stamp = document.createElement('span');
  stamp.className = 'log-stamp';
  stamp.textContent = entry.at;
  const body = document.createElement('span');
  body.className = 'log-body';
  body.textContent = text;
  li.append(stamp, body);
  log.listEl.appendChild(li);
  while (log.listEl.children.length > 9) log.listEl.removeChild(log.listEl.firstChild);
  log.listEl.scrollTop = log.listEl.scrollHeight;
  return entry;
}

/** How many entries the log holds (for the README counts and the HUD). */
export function logCount(log) {
  return log.entries.length;
}
