export const BUCKET = 5 * 60e3;
export const DAY = 24 * 3600e3;
export const REFRESH_MS = 5 * 60e3;

// Buckets are 5-minute maxima; pauses shorter than `gap` belong to the same cycle.
export function findCycles(buckets, threshold, gap = 10 * 60e3) {
  const out = [];
  for (const b of buckets) {
    if (!(b.max >= threshold)) continue;
    const last = out[out.length - 1];
    if (last && b.start - last.b <= gap) last.b = b.start + BUCKET;
    else out.push({ a: b.start, b: b.start + BUCKET });
  }
  return out;
}

// Periods in which a state history equals `value`, or passes it when it is a function.
export function periodsOf(history, value, end) {
  const out = [], hit = typeof value === 'function' ? value : (s) => s === value;
  history.forEach((p, i) => { if (hit(p.s)) { const a = p.lu * 1000, b = i + 1 < history.length ? history[i + 1].lu * 1000 : end, last = out[out.length - 1]; if (last && last.b === a) last.b = b; else out.push({ a, b }); } });
  return out;
}

export async function dayHistory(hass, id, end = Date.now(), span = DAY) {
  return (await hass.callWS({ type: 'history/history_during_period', start_time: new Date(end - span).toISOString(), end_time: new Date(end).toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true }))[id] || [];
}
export const dayPeriods = async (hass, id, value) => periodsOf(await dayHistory(hass, id), value, Infinity);

// Highest value in each of the last 24 hours, for sensors without statistics.
export function hourlyMax(history, end) {
  const points = history.map((p) => ({ v: parseFloat(p.s), a: p.lu * 1000 }));
  return Array.from({ length: 24 }, (_, i) => {
    const from = end - (24 - i) * 3600e3, to = from + 3600e3;
    return Math.max(0, ...points.filter((p, n) => p.a < to && (points[n + 1]?.a ?? Infinity) > from && !Number.isNaN(p.v)).map((p) => p.v));
  });
}

// The history arrives after the state and only covers a day, so the end of it is corrected with the current state.
export function livePeriods(periods, on, changed, now) {
  const out = (periods || []).map((x) => ({ ...x })), last = out[out.length - 1], open = last?.b === Infinity;
  if (on && !open) out.push({ a: changed, b: Infinity });
  else if (!on && open) last.b = Math.max(last.a, changed);
  // A period that was already running a day ago began earlier than the history says.
  else if (on && last.a <= now - DAY + 2 * REFRESH_MS) last.a = Math.min(last.a, changed);
  return clip(out, now);
}
// Losing the sensor for a while neither opens nor closes a door.
export const knownStates = (history) => history.filter((p) => !['unavailable', 'unknown'].includes(p.s));

export const clip = (periods, now) => (periods || []).map((x) => ({ a: x.a, b: Math.min(x.b, now) }));

export const readings = (history) => history.map((p) => ({ at: p.lu * 1000, v: parseFloat(p.s) })).filter((p) => !Number.isNaN(p.v));
// A value stays until the next reading, so the line goes in steps. Values go from 0 to 100.
export function stepPath(points, from, to, w, h) {
  const f = (n) => Math.round(n * 10) / 10, x = (at) => f(((Math.min(to, Math.max(from, at)) - from) / (to - from)) * w), y = (v) => f(h - (Math.min(100, Math.max(0, v)) / 100) * h);
  return points.length ? `${points.map((p, i) => (i ? `H${x(p.at)}V${y(p.v)}` : `M${x(p.at)},${y(p.v)}`)).join('')}H${f(w)}` : '';
}
