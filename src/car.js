// What the car cards share. A car sleeps and loses the network, so its readings are often old.
export const known = (st) => !!st && !['unavailable', 'unknown', ''].includes(st.state);
export const away = (st) => !!st && ['offline', 'unavailable', 'unknown'].includes(String(st.state).toLowerCase());
export const num = (st) => (known(st) ? parseFloat(st.state) : NaN);

export function carPhase(status, power) {
  const s = String(status ?? '').toLowerCase();
  if (power > 0 || s === 'charging') return 'charging';
  if (s === 'driving') return 'driving';
  if (s === 'asleep' || s === 'suspended') return 'asleep';
  return away({ state: s || 'online' }) ? 'away' : 'parked';
}
// "Data from 25 Dec, 19:51" while the car cannot be reached.
export function oldData(card) {
  const c = card._config, S = card._hass.states, st = S[c.status_entity];
  if (!away(st)) return '';
  const at = Date.parse(known(S[c.since_entity]) ? S[c.since_entity].state : st.last_changed);
  return card.i.t('data_from', { time: card.i.when(at) });
}
