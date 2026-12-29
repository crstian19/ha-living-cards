// What the car cards share. A car sleeps and loses the network, so its readings are often old.
export const known = (st) => !!st && !['unavailable', 'unknown', ''].includes(st.state);
export const away = (st) => !!st && ['offline', 'unavailable', 'unknown'].includes(String(st.state).toLowerCase());
const ASLEEP = ['asleep', 'suspended'];
export const num = (st) => (known(st) ? parseFloat(st.state) : NaN);

export function carPhase(status, power) {
  const s = String(status ?? '').toLowerCase();
  // A power reading from before the connection was lost is not a charge.
  if (away({ state: s || 'online' })) return 'away';
  if (power > 0 || s === 'charging') return 'charging';
  if (s === 'driving') return 'driving';
  return ASLEEP.includes(s) ? 'asleep' : 'parked';
}
const HOURS = { s: 1 / 3600, min: 1 / 60, h: 1, d: 24 };
export const hoursLeft = (st) => num(st) * (HOURS[st?.attributes?.unit_of_measurement] ?? 1);
// "Last data: 25 Dec, 19:51" while the car sleeps or cannot be reached.
export function oldData(card) {
  const c = card._config, S = card._hass.states, st = S[c.status_entity];
  if (!away(st) && !ASLEEP.includes(st?.state?.toLowerCase())) return '';
  const at = Date.parse(known(S[c.since_entity]) ? S[c.since_entity].state : st.last_changed);
  return card.i.t('data_from', { time: card.i.when(at) });
}
// Some cars tell when they were last read instead of whether they are connected.
export function readAt(card) {
  const st = card._hass.states[card._config.updated_entity], at = known(st) ? Date.parse(st.state) : NaN;
  return Number.isNaN(at) ? '' : card.i.t('data_from', { time: card.i.when(at) });
}
export const lower = (s) => s && s[0].toLowerCase() + s.slice(1);
