// Stand-in for the parts of Home Assistant the cards use: <ha-card>, <ha-icon> and the hass object.
import * as mdi from '@mdi/js';
import '../dist/ha-living-cards.js';
import { HOME, SCENES, forecast } from './scenes.js';

const MIN = 60e3, HOUR = 60 * MIN;
const query = new URLSearchParams(location.search);
document.documentElement.dataset.theme = query.get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

customElements.define('ha-card', class extends HTMLElement {
  constructor() {
    super().attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:block;border-radius:24px;background:var(--card-background-color);box-shadow:var(--shadow)}</style><slot></slot>';
  }
});
customElements.define('ha-icon', class extends HTMLElement {
  static observedAttributes = ['icon'];
  attributeChangedCallback() {
    const name = `mdi${(this.getAttribute('icon') || '').slice(4).split('-').map((x) => x[0]?.toUpperCase() + x.slice(1)).join('')}`;
    if (!mdi[name]) console.error(`unknown icon ${this.getAttribute('icon')}`);
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>span{display:inline-flex;vertical-align:middle;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)}svg{width:100%;height:100%;fill:currentcolor}</style><span><svg viewBox="0 0 24 24"><path d="${mdi[name] || ''}"/></svg></span>`;
  }
});

const all = Object.values(SCENES);
const night = query.has('night');
let states = Object.assign({ 'sun.sun': { state: night ? 'below_horizon' : 'above_horizon', attributes: { next_rising: new Date(new Date().setHours(32, 10)).toISOString(), next_setting: new Date(new Date().setHours(20, 5)).toISOString() } } }, ...all.map((s) => s.states));
for (const [id, s] of Object.entries(states)) s.entity_id = id;

function statistics({ statistic_ids: [id], period }) {
  const now = Date.now(), scene = all.find((s) => s.states[id]);
  if (scene.soil) return scene.soil;
  if (period === '5minute') return (scene.cycles || []).toReversed().flatMap(([from, to]) => Array.from({ length: Math.ceil((from - to) / 5) }, (_, i) => ({ start: now - from * MIN + i * 5 * MIN, max: 500 })));
  if (scene.curve) return scene.curve.flatMap((v, i, c) => [0, 1, 2].map((k) => ({ mean: v + (((c[i + 1] ?? v) - v) * k) / 3 })));
  const daily = scene.config.always_on ? 0.003 : 0.05, hours = Math.ceil((now - new Date(new Date(now).setDate(1)).setHours(0, 0, 0, 0)) / HOUR);
  return Array.from({ length: hours }, (_, i) => ({ start: now - (hours - i) * HOUR, change: daily, state: parseFloat(states[id].state) }));
}
function history(id) {
  const values = all.find((s) => s.values?.[id])?.values[id];
  if (values) return values.map(([min, v]) => ({ s: String(v), lu: (Date.now() - min * MIN) / 1000 }));
  const [rest, active, ...periods] = all.find((s) => s.states[id])?.history || ['off', 'on'];
  const at = (min) => (Date.now() - min * MIN) / 1000;
  return [{ s: rest, lu: at(24 * 60) }, ...periods.toReversed().flatMap(([from, to]) => [{ s: active, lu: at(from) }, ...(to ? [{ s: rest, lu: at(to) }] : [])])];
}

const cards = [];
window.calls = [];
const patch = (id, state, attributes = {}) => {
  states = { ...states, [id]: { ...states[id], state: state ?? states[id].state, ...(state && state !== states[id].state ? { last_changed: new Date().toISOString() } : {}), attributes: { ...states[id].attributes, ...attributes } } };
  update();
};
function hass() {
  return {
    states, language: query.get('lang') || 'en', config: { currency: 'EUR' },
    async callWS(m) { return m.type === 'plant/get_info' ? { result: all.find((s) => s.states[m.entity_id]).info } : m.type.startsWith('recorder/') ? { [m.statistic_ids[0]]: statistics(m) } : { [m.entity_ids[0]]: history(m.entity_ids[0]) }; },
    connection: { async subscribeMessage(cb, m) { setTimeout(() => cb({ forecast: forecast(m.forecast_type) })); return () => {}; } },
    // Enough of the services to make the demo react.
    callService(domain, service, data, { entity_id: id }) {
      window.calls.push({ service: `${domain}.${service}`, data, id });
      if (service === 'turn_off') patch(id, 'off');
      else if (service === 'turn_on') patch(id, 'on', { ...data, ...(data.brightness_pct ? { brightness: data.brightness_pct * 2.55 } : {}), ...(data.percentage ? { preset_mode: null } : {}), ...(data.hs_color || data.color_temp_kelvin ? { effect: '*Solid*' } : {}) });
      else if (service === 'set_cover_position') patch(id, 'open', { current_position: data.position });
      else if (service === 'set_temperature') patch(id, null, data);
      else if (service === 'set_hvac_mode') patch(id, data.hvac_mode);
    },
  };
}
function update() { const h = hass(); for (const c of cards) c.hass = h; }
window.setState = patch;

const only = query.get('only');
const home = document.getElementById('home');
if (query.get('cols')) {
  home.className = 'grid';
  home.style.gridTemplateColumns = `repeat(${Number(query.get('cols'))}, minmax(0, 1fr))`;
}
for (const group of only ? only.split(',').map((g) => g.split('.')) : HOME) {
  const cell = home.appendChild(document.createElement('div'));
  cell.className = group[0].startsWith('orb') ? 'orbs' : group.length > 1 ? 'pair' : 'cell';
  for (const id of group) {
    const scene = SCENES[id], card = document.createElement(scene.type === 'dehumidifier-orb' ? 'living-dehumidifier-orb' : `living-${scene.type}-card`);
    card.dataset.scene = id;
    card.setConfig({ ...scene.config });
    cell.append(card);
    cards.push(card);
  }
}
update();
