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

// Periods in which a state history equals `value`.
export function periodsOf(history, value, end) {
  const out = [];
  history.forEach((p, i) => { if (p.s === value) { const a = p.lu * 1000, b = i + 1 < history.length ? history[i + 1].lu * 1000 : end, last = out[out.length - 1]; if (last && last.b === a) last.b = b; else out.push({ a, b }); } });
  return out;
}

export async function dayPeriods(hass, id, value) {
  const end = Date.now(), h = await hass.callWS({ type: 'history/history_during_period', start_time: new Date(end - DAY).toISOString(), end_time: new Date(end).toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true });
  return periodsOf(h[id] || [], value, Infinity);
}

export const clip = (periods, now) => (periods || []).map((x) => ({ a: x.a, b: Math.min(x.b, now) }));
