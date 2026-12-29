import { LivingCard, esc } from '../base.js';
import { airQuality } from '../air.js';
import { DAY, dayHistory, hourlyMax } from '../history.js';
import { STYLE } from '../styles.js';

const BLUE = '33,150,243', GREEN = '67,160,71', AMBER = '214,140,0', RED = '229,57,53';
const pick = (v, bands) => (Number.isNaN(v) ? ['no_data', '158,158,158'] : bands.find(([max]) => v < max).slice(1));
export const METRICS = {
  temperature: { icon: 'mdi:thermometer', digits: 1, unit: '°C', level: (v, unit) => pick(unit === '°F' ? ((v - 32) * 5) / 9 : v, [[18, 'm_cold', BLUE], [20, 'm_cool', '0,172,193'], [25, 'm_comfortable', GREEN], [27, 'm_warm', AMBER], [Infinity, 'm_hot', RED]]) },
  humidity: { icon: 'mdi:water-percent', digits: 0, unit: '%', level: (v) => pick(v, [[30, 'm_dry', AMBER], [60.5, 'm_fine', '0,150,190'], [70, 'm_humid', AMBER], [Infinity, 'm_very_humid', RED]]) },
  co2: { icon: 'mdi:molecule-co2', digits: 0, unit: 'ppm', level: (v) => pick(v, [[800, 'm_fresh_air', GREEN], [1200, 'm_stuffy', AMBER], [Infinity, 'm_ventilate', RED]]) },
  viewers: { icon: 'mdi:play-network', digits: 0, unit: '', level: (v) => (v === 0 ? ['m_nobody', '158,158,158'] : pick(v, [[Infinity, 'm_watching', '0,150,190']])) },
  pm25: { icon: 'mdi:blur', digits: 0, unit: 'µg/m³', level: airQuality },
};

// Smooth line through the points, inside a w x h box.
export function sparkline(values, w, h, pad = 3) {
  if (values.length < 2) return '';
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
  const p = values.map((v, i) => [(i / (values.length - 1)) * w, hi === lo ? h / 2 : h - pad - ((v - lo) / span) * (h - 2 * pad)]);
  const f = (n) => Math.round(n * 10) / 10;
  return p.slice(1).reduce((d, [x, y], i) => { const [a, b] = p[i], m = f((a + x) / 2); return `${d}C${m},${f(b)} ${m},${f(y)} ${f(x)},${f(y)}`; }, `M${f(p[0][0])},${f(p[0][1])}`);
}

const METRIC_STYLE = `
  ha-card{padding:14px 14px 0!important;min-height:168px;box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start}
  .glow{background:radial-gradient(circle at 100% 0,rgba(var(--c),.26),transparent 70%)} .head{display:flex;align-items:center;gap:8px;width:100%}
  .dot{flex:none;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(var(--c),.18);color:rgb(var(--c));--mdc-icon-size:20px}
  .name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .w{font-size:1.95em!important;margin:6px 0 4px} .pill{padding:3px 9px!important;font-size:11.5px!important;white-space:nowrap}
  svg{position:absolute!important;left:0;bottom:0;width:100%;height:46px} svg path{fill:none;stroke:rgba(var(--c),.75);stroke-width:2.5;vector-effect:non-scaling-stroke;stroke-linecap:round} svg path.a{fill:rgba(var(--c),.13);stroke:none}`;

export class MetricCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.values(hass.states).find((s) => s.attributes.device_class === 'temperature')?.entity_id || '', kind: 'temperature' }; }
  parse(config) {
    if (config.entity === undefined || !METRICS[config.kind]) throw new Error(`entity and kind (${Object.keys(METRICS).join(', ')}) are required`);
    return { ...config };
  }
  getCardSize() { return 3; }
  getGridOptions() { return { columns: 6, rows: 'auto' }; }
  build() {
    const t = this.i.t, c = this._config, root = this.shadowRoot;
    root.innerHTML = `<style>${STYLE}${METRIC_STYLE}</style><ha-card><div class="glow"></div><div class="head"><div class="dot"><ha-icon icon="${esc(c.icon ?? METRICS[c.kind].icon)}"></ha-icon></div><div class="name">${esc(c.name ?? t(c.kind))}</div></div>
      <div class="w"><span class="num"></span><small></small></div><div class="pill"></div><svg viewBox="0 0 200 46" preserveAspectRatio="none"><path class="a"></path><path class="l"></path></svg></ha-card>`;
    root.querySelector('ha-card').onclick = () => this.more(c.entity);
  }
  async load() {
    const id = this._config.entity;
    if (this._config.kind === 'viewers') { const now = Date.now(); return hourlyMax(await dayHistory(this._hass, id, now), now).map((mean) => ({ mean })); }
    return (await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(Date.now() - DAY).toISOString(), statistic_ids: [id], period: 'hour', types: ['mean'] }))[id] || [];
  }
  loaded(hours) {
    if (!hours) return;
    const line = sparkline(hours.map((x) => x.mean).filter((x) => typeof x === 'number'), 200, 46);
    this.shadowRoot.querySelector('.l').setAttribute('d', line);
    this.shadowRoot.querySelector('.a').setAttribute('d', line && `${line}L200,46L0,46Z`);
  }
  render() {
    const m = METRICS[this._config.kind], n = parseFloat(this._hass.states[this._config.entity]?.state), unit = (this._config.kind === 'temperature' && this._hass.states[this._config.entity]?.attributes?.unit_of_measurement) || m.unit, [text, color] = m.level(n, unit);
    const card = this.shadowRoot.querySelector('ha-card'), num = Number.isNaN(n) ? '–' : this.i.nf(n, m.digits), key = [num, text, unit].join();
    if (this._shown === key) return;
    this._shown = key; card.className = Number.isNaN(n) ? 'lost' : 'on'; card.style.setProperty('--c', color);
    this.shadowRoot.querySelector('.w small').textContent = unit;
    this.shadowRoot.querySelector('.num').textContent = num; this.shadowRoot.querySelector('.pill').textContent = this.i.t(text);
  }
}
