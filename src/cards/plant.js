import { LivingCard, esc } from '../base.js';
import { DAY } from '../history.js';
import { ORB_STYLE, STYLE } from '../styles.js';

const DAYS = 14, FRESH = 2 * 3600e3;
const GREEN = '67,160,71', AMBER = '230,140,0', RED = '229,80,40', BLUE = '33,150,243', LOST = '158,158,158';

// Most urgent first. The daily light and the light of this moment are the same problem for the reader.
const KINDS = [['moisture', 'moisture'], ['temperature', 'temperature'], ['dli', 'light'], ['illuminance', 'light'], ['conductivity', 'food'], ['humidity', 'air']];

// What the plant integration complains about: { light: 'low' }. It already leaves out what the user silenced and the dark of the
// night, but only in `problems`; older versions have just one status for each reading.
export function problemsOf(attributes) {
  const raw = Array.isArray(attributes.problems) ? Object.fromEntries(attributes.problems.map((p) => [p.sensor_type, p.status])) : Object.fromEntries(KINDS.filter(([k]) => k !== 'illuminance').map(([k]) => [k, attributes[`${k}_status`]]));
  const out = {};
  for (const [key, kind] of KINDS) { const s = String(raw[key] ?? '').toLowerCase(); if (s === 'low' || s === 'high') out[kind] ??= s; }
  return out;
}

// Points of the line, by time, so hours without readings do not move the rest. `top` is the value at the upper edge.
export function soilPath(hours, from, to, top, w, h) {
  const f = (n) => Math.round(n * 10) / 10;
  return hours.filter((x) => typeof x.mean === 'number' && x.start >= from).map((x, i) => `${i ? 'L' : 'M'}${f(((x.start - from) / (to - from)) * w)},${f(h - (Math.min(x.mean, top) / top) * h)}`).join('');
}

export const daysAgo = (ts, now) => { const day = (x) => { const d = new Date(x); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); }; return Math.round((day(now) - day(ts)) / DAY); };

const leaf = (x, y, angle, size = 1) => `<path class="leaf" transform="translate(${x} ${y}) rotate(${angle}) scale(${size})" d="M0 0C4-8 13-9 19-4C14 3 6 5 0 0Z"/>`;
const SHAPES = {
  leafy: `<g class="top-growth"><path class="stem" d="M38 54C37 44 39 34 38 22"/>${leaf(38, 48, -8)}${leaf(38, 46, 188)}${leaf(38, 38, -24, 0.95)}${leaf(38, 36, 204, 0.95)}${leaf(38, 27, -50, 0.8)}${leaf(38, 27, 230, 0.8)}</g><path class="pot" d="M26 53h24l-3 15a3 3 0 0 1-3 2H32a3 3 0 0 1-3-2Z"/><path class="rim" d="M24 51h28v5H24Z"/>`,
  bonsai: `<g class="top-growth"><path class="trunk" d="M35 58C34 50 44 48 41 40C39 35 33 34 34 27"/><path class="trunk thin" d="M41 44C46 42 50 41 54 38M37 34C31 36 27 37 23 36"/><g class="pads"><ellipse cx="35" cy="22" rx="14" ry="7.5"/><ellipse cx="22" cy="35" rx="10" ry="5.5"/><ellipse cx="54" cy="36" rx="11" ry="6"/></g><g class="pads light"><ellipse cx="33" cy="19.5" rx="9" ry="4"/><ellipse cx="20.5" cy="33" rx="6" ry="2.8"/><ellipse cx="52.5" cy="33.5" rx="7" ry="3"/></g></g><path class="pot" d="M20 60h36l-3 7a3 3 0 0 1-3 2H26a3 3 0 0 1-3-2Z"/><path class="rim" d="M18 57h40v4H18Z"/>`,
};

const PLANT_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px}
  .orb svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible} .leaf{fill:#43a047} .leaf:nth-of-type(even){fill:#66bb6a} .stem{fill:none;stroke:#388e3c;stroke-width:2.5;stroke-linecap:round}
  .trunk{fill:none;stroke:#8d6e63;stroke-width:5;stroke-linecap:round} .trunk.thin{stroke-width:2.8} .pads{fill:#388e3c} .pads.light{fill:#66bb6a} .pot{fill:#c1694f} .rim{fill:#d9826a}
  .top-growth{transform-box:view-box;transform-origin:38px 56px;transition:transform 2s,filter 2s;animation:sway 6s ease-in-out infinite} @keyframes sway{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}
  .dry .top-growth{animation:none;transform:rotate(9deg) scaleY(.86);filter:sepia(.75) saturate(.9) brightness(.95)} .lost .top-growth{animation:none;filter:grayscale(1)} .lost .pot,.lost .rim{filter:grayscale(1)}
  .soil{position:absolute;left:0;right:0;bottom:0;height:var(--level);background:rgba(${BLUE},.32);border-top:2px solid rgba(${BLUE},.65);transition:height 1.5s} .lost .soil{display:none}
  .orb.photo{width:96px;height:96px} .photo img{position:absolute;inset:7px;width:82px;height:82px;border-radius:50%;object-fit:cover;transition:filter 2s} .dry .photo img{filter:sepia(.55) saturate(.7)} .lost .photo img{filter:grayscale(1);opacity:.5}
  .orb:not(.photo) img,.orb:not(.photo) .ring,.photo .drawing,.photo .soil{display:none} .on .orb.photo{box-shadow:none}
  .ring{fill:none;stroke-width:4} .ring circle{stroke:rgba(127,127,127,.22)} .ring .level{stroke:rgb(${BLUE});stroke-linecap:round;stroke-dasharray:var(--dash) 100;transform:rotate(-90deg);transform-origin:50% 50%;transition:stroke-dasharray 1.5s} .lost .ring .level{display:none}
  .sun{position:absolute;top:9px;right:12px;width:12px;height:12px;border-radius:50%;background:#ffc107;opacity:0;transition:opacity 2s} .bright .sun{opacity:1;animation:shine 3s ease-in-out infinite} @keyframes shine{0%,100%{box-shadow:0 0 0 2px rgba(255,193,7,.25)}50%{box-shadow:0 0 0 6px rgba(255,193,7,.25)}}
  .fresh .fx i{top:4px;width:4px;height:8px;border-radius:50% 50% 50% 50%/70% 70% 40% 40%;background:rgb(${BLUE});animation:drop 1.7s ease-in infinite} @keyframes drop{0%{transform:translateY(-8px);opacity:0}20%{opacity:.95}80%{opacity:.8}100%{transform:translateY(50px);opacity:0}}
  .chart{display:block;width:100%;height:46px;border-radius:7px;background:rgba(127,127,127,.1)} .chart rect{fill:rgba(${GREEN},.2)} .chart path{fill:none;stroke:rgb(${BLUE});stroke-width:2;vector-effect:non-scaling-stroke;stroke-linejoin:round}
  .cells .bad b{color:rgb(225,110,0)}
  @media (prefers-reduced-motion:reduce){.top-growth,.sun{animation:none!important}}`;

export class PlantCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((id) => id.startsWith('plant.')) || '' }; }
  parse(config) {
    if (config.shape !== undefined && !SHAPES[config.shape]) throw new Error(`shape must be one of ${Object.keys(SHAPES).join(', ')}`);
    return super.parse(config);
  }
  getCardSize() { return 4; }
  forget() { this._info = this._hours = undefined; }
  watched() { const i = this._info || {}; return [this._config.entity, i.care?.events?.water, i.care?.next_watering, ...KINDS.map(([k]) => i[k]?.sensor), i.dli_24h?.sensor].filter(Boolean); }
  reload(old) { const e = this._info?.care?.events?.water; return !!(old && e && old[e]?.state !== this._hass.states[e]?.state); }
  build() {
    const root = this.shadowRoot;
    root.innerHTML = `<style>${STYLE}${ORB_STYLE}${PLANT_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name"></div><div class="w"><span class="num"></span><small>%</small></div><div class="hum">${this.i.t('soil_moisture')}</div></div><div class="orb"><div class="soil"></div><svg class="drawing" viewBox="0 0 76 76">${SHAPES[this._config.shape] || SHAPES.leafy}</svg><img alt=""><svg class="ring" viewBox="0 0 76 76"><circle cx="38" cy="38" r="35.5"/><circle class="level" cx="38" cy="38" r="35.5" pathLength="100"/></svg><div class="sun"></div><div class="fx"><i></i><i></i><i></i><i></i><i></i></div></div></div>
      <div class="history"></div><div class="cells"></div></ha-card>`;
    // Photos often come from the internet: without it, the drawing takes over.
    root.querySelector('img').onerror = () => root.querySelector('.orb').classList.remove('photo');
    root.querySelector('ha-card').onclick = (e) => this.more(e.target.closest('[data-e]')?.dataset.e || this._config.entity);
  }
  async load() {
    const answer = await this._hass.callWS({ type: 'plant/get_info', entity_id: this._config.entity }), info = answer?.result ?? answer, id = info?.moisture?.sensor;
    const hours = id ? (await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(Date.now() - DAYS * DAY).toISOString(), statistic_ids: [id], period: 'hour', types: ['mean'] }))[id] : [];
    return { info, hours: hours || [] };
  }
  loaded(data) { this._info = data?.info ?? this._info; this._hours = data?.hours ?? this._hours; }
  _value(kind) { const x = this._info?.[kind]; return x ? parseFloat(this._hass.states[x.sensor]?.state ?? x.current) : Number.NaN; }
  render() {
    const { t, nf } = this.i, S = this._hass.states, st = S[this._config.entity], now = Date.now(), info = this._info || {}, care = info.care;
    const lost = !st || ['unavailable', 'unknown'].includes(st.state), bad = lost ? {} : problemsOf(st.attributes), kinds = Object.keys(bad);
    const soil = lost ? Number.NaN : this._value('moisture'), watered = Date.parse(S[care?.events?.water]?.state);
    const [lo, hi] = ['min', 'max'].map((k) => parseFloat(info.moisture?.[k]));
    const cls = [lost ? 'lost' : 'on', bad.moisture === 'low' && 'dry', !lost && now - watered < FRESH && 'fresh', !lost && this._value('illuminance') >= parseFloat(info.illuminance?.min) && 'bright'].filter(Boolean).join(' ');
    const text = lost ? t('offline') : kinds.length ? kinds.slice(0, 2).map((k) => t(`plant_${k}_${bad[k]}`)).join(' · ') + (kinds.length > 2 ? ` +${kinds.length - 2}` : '') : st.state === 'problem' ? t('plant_check') : t('plant_ok');
    this._paint({
      picture: this._config.picture ?? (this._config.shape ? '' : st?.attributes.entity_picture ?? this._shown?.picture ?? ''),
      cls, text, color: lost ? LOST : bad.moisture ? RED : kinds.length || st.state === 'problem' ? AMBER : GREEN, name: this._config.name ?? st?.attributes.friendly_name ?? t('plant'),
      num: Number.isNaN(soil) ? '–' : nf(soil, 0), level: Math.min(100, Math.max(0, soil || 0)), history: lost ? '' : this._history(lo, hi, soil, now), cells: lost ? '' : this._light(bad) + this._food(bad) + this._water(watered, now),
    });
  }
  _history(lo, hi, soil, now) {
    // Statistics are up to an hour late, and a watering should show at once.
    const hours = [...(this._hours || []), { start: now, mean: Number.isNaN(soil) ? null : soil }], from = now - DAYS * DAY, values = hours.map((x) => x.mean).filter((x) => typeof x === 'number');
    if (values.length < 2) return '';
    const known = !Number.isNaN(lo) && !Number.isNaN(hi), top = Math.min(100, Math.max(...values, known ? hi : 0) * 1.08) || 1, y = (v) => 46 - (Math.min(v, top) / top) * 46;
    let ticks = '';
    for (const n of [12, 8, 4]) { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); ticks += `<span style="left:${((d - from) / (now - from)) * 100}%">${this.i.date(d)}</span>`; }
    return `<div data-e="${esc(this._info.moisture.sensor)}"><div class="top"><span>${this.i.t('last_days', { n: DAYS })}</span><span>${known ? this.i.t('ideal', { min: lo, max: hi }) : ''}</span></div><svg class="chart" viewBox="0 0 300 46" preserveAspectRatio="none">${known ? `<rect x="0" width="300" y="${y(hi)}" height="${y(lo) - y(hi)}"/>` : ''}<path d="${soilPath(hours, from, now, top, 300, 46)}"/></svg><div class="ticks">${ticks}</div></div>`;
  }
  _cell(id, title, value, note, bad) { return `<div data-e="${esc(id)}"${bad ? ' class="bad"' : ''}><span>${title}</span><b>${value}</b><span>${note}</span></div>`; }
  // Raw units say little to most people, so a problem is told as a share of the limit it crosses.
  _reading(title, kind, status, digits, unit) {
    const x = this._info?.[kind], v = this._value(kind), { t, nf } = this.i;
    if (!x) return '';
    const limit = parseFloat(status === 'low' ? x.min : x.max);
    if (Number.isNaN(v)) return this._cell(x.sensor, title, '–', t('no_data'));
    if (status && limit > 0) return this._cell(x.sensor, title, `${nf((v / limit) * 100, 0)} %`, t(status === 'low' ? 'of_minimum' : 'of_maximum'), true);
    return this._cell(x.sensor, title, t('m_fine'), `${nf(v, digits)} ${esc(unit)}`);
  }
  // The light of a whole day is what counts: at any given moment it may just be night.
  _light(bad) { return this._info?.dli_24h ? this._reading(this.i.t('light'), 'dli_24h', bad.light, 1, 'mol/m²') : this._reading(this.i.t('light'), 'illuminance', bad.light, 0, 'lx'); }
  _food(bad) { return this._reading(this.i.t('fertilizer'), 'conductivity', bad.food, 0, 'µS/cm'); }
  _water(watered, now) {
    const { t, day, date } = this.i, { events, next_watering: id } = this._info?.care || {}, next = this._hass.states[id], due = Date.parse(next?.state);
    if (!events?.water) return '';
    if (Number.isNaN(watered)) return this._cell(events.water, t('watering'), '–', t('no_data'));
    const n = daysAgo(watered, now), when = n < 1 ? t('today') : n === 1 ? t('yesterday') : t('days_ago', { n });
    // The integration says itself when its forecast is only a guess: then it is not worth showing.
    const sure = next?.attributes.confident && !Number.isNaN(due) && due - now < 6 * DAY;
    return this._cell(events.water, t('watering'), when, sure ? t('next_time', { day: day(new Date(Math.max(due, now)).toISOString(), now).toLowerCase() }) : date(watered));
  }
  _paint(v) {
    const root = this.shadowRoot, card = root.querySelector('ha-card'), old = this._shown || {};
    if (old.cls !== v.cls) card.className = v.cls;
    if (old.color !== v.color) card.style.setProperty('--c', v.color);
    if (old.level !== v.level) { card.style.setProperty('--level', `${v.level}%`); card.style.setProperty('--dash', v.level); }
    if ((old.picture ?? '') !== v.picture) { root.querySelector('.orb').classList.toggle('photo', !!v.picture); if (v.picture) root.querySelector('img').src = v.picture; else root.querySelector('img').removeAttribute('src'); }
    for (const [key, selector] of [['text', '.pill'], ['name', '.name'], ['num', '.num']]) if (old[key] !== v[key]) root.querySelector(selector).textContent = v[key];
    for (const key of ['history', 'cells']) if (old[key] !== v[key]) root.querySelector(`.${key}`).innerHTML = v[key];
    this._shown = v;
  }
}
