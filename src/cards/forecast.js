import { LivingCard, esc } from '../base.js';
import { ICON_STYLE } from '../styles.js';

const SKY = {
  sunny: ['mdi:weather-sunny', '#ffb300', 'spin'], 'clear-night': ['mdi:weather-night', '#90a4d4', 'sway'], partlycloudy: ['mdi:weather-partly-cloudy', '#f5a623', 'drift'], cloudy: ['mdi:weather-cloudy', '#90a4ae', 'drift'],
  fog: ['mdi:weather-fog', '#90a4ae', 'drift'], rainy: ['mdi:weather-rainy', '#42a5f5', 'bob'], pouring: ['mdi:weather-pouring', '#1e88e5', 'bob'], snowy: ['mdi:weather-snowy', '#4fc3f7', 'bob'], 'snowy-rainy': ['mdi:weather-snowy-rainy', '#4fc3f7', 'bob'], hail: ['mdi:weather-hail', '#4fc3f7', 'bob'],
  night: ['mdi:weather-night-partly-cloudy', '#90a4d4', 'drift'], lightning: ['mdi:weather-lightning', '#ab47bc', 'flash'], 'lightning-rainy': ['mdi:weather-lightning-rainy', '#ab47bc', 'flash'], windy: ['mdi:weather-windy', '#78909c', 'drift'], 'windy-variant': ['mdi:weather-windy-variant', '#78909c', 'drift'], exceptional: ['mdi:alert-circle-outline', '#ef5350', 'flash'],
};

export const upcoming = (hourly, now, n = 6, every = 2) => hourly.filter((x) => Date.parse(x.datetime) > now).filter((_, i) => i % every === 0).slice(0, n);

// Uses the time of day of the next sunrise and sunset, good enough for the next hours.
export function isNight(t, sun) {
  if (!sun?.next_rising || !sun?.next_setting) return false;
  const m = (x) => { const d = new Date(x); return d.getHours() * 60 + d.getMinutes(); };
  return m(t) < m(sun.next_rising) || m(t) >= m(sun.next_setting);
}

const STYLE = `
  ${ICON_STYLE}
  ha-card{padding:14px 12px;cursor:pointer;color:var(--primary-text-color)} .row{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px} .row+.row{margin-top:10px;padding-top:12px;border-top:1px solid rgba(127,127,127,.2)}
  .c{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:6px 0;border-radius:12px;font-size:12px} .days .c:first-child{background:rgba(127,127,127,.1)} .c span{opacity:.75;white-space:nowrap} .c b{font-size:14px} .c small{opacity:.6;font-size:12px} .c em{font-style:normal;font-size:10.5px;color:#1e88e5;min-height:13px;white-space:nowrap}
  .c ha-icon{--mdc-icon-size:28px} .hours ha-icon{--mdc-icon-size:22px} .wait{font-size:12px;opacity:.7;text-align:center;padding:10px}
  .spin{animation:spin 24s linear infinite} .drift{animation:drift 5s ease-in-out infinite} .bob{animation:bob 1.8s ease-in-out infinite} .flash{animation:flash 2.6s ease-in-out infinite} .sway{animation:sway 6s ease-in-out infinite}
  @keyframes spin{to{transform:rotate(360deg)}} @keyframes drift{0%,100%{transform:translateX(-2px)}50%{transform:translateX(2.5px)}} @keyframes bob{50%{transform:translateY(3px)}} @keyframes flash{0%,70%,80%,100%{opacity:1}75%,85%{opacity:.25}} @keyframes sway{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
  @media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

export class ForecastCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((e) => e.startsWith('weather.')) || '' }; }
  parse(config) { return super.parse({ days: 5, ...config }); }
  watched() { return []; }
  getCardSize() { return 4; }
  build() {
    this._stop();
    this._data = {};
    this._html = null;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card><div class="wait">${this.i.t('loading_forecast')}</div></ha-card>`;
    this.shadowRoot.querySelector('ha-card').onclick = () => this.more(this._config.entity);
    this._start();
  }
  connectedCallback() { super.connectedCallback(); if (this.i) this._start(); }
  disconnectedCallback() { super.disconnectedCallback(); this._stop(); }
  _start() {
    if (this._subs || !this.isConnected) return;
    const data = this._data;
    const receive = (type, forecast) => { data[type] = forecast || []; if (data === this._data) this.render(); };
    this._subs = ['daily', 'hourly'].map((type) => this._hass.connection
      .subscribeMessage((m) => receive(type, m.forecast), { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: this._config.entity })
      .catch((err) => { receive(type, []); if (err?.code === 'forecast_not_supported') return; console.warn('living-forecast-card: subscription failed', err); this._again(); }));
  }
  // The weather entity may not exist yet while Home Assistant starts.
  _again() { clearTimeout(this._retry); this._retry = setTimeout(() => { this._stop(); this._start(); }, 30e3); }
  _stop() { clearTimeout(this._retry); this._subs?.forEach((p) => p.then((off) => off?.())); this._subs = null; }
  render() {
    if (!this._data?.daily && !this._data?.hourly) return;
    const now = Date.now(), wet = (x) => x.precipitation >= 0.1, next = upcoming(this._data.hourly || [], now), week = (this._data.daily || []).slice(0, this._config.days);
    // The rain line only takes space in rows where it rains.
    const rain = (x, row) => (row.some(wet) ? `<em>${wet(x) ? `${this.i.nf(x.precipitation, 1)} mm` : ''}</em>` : '');
    const ic = (k) => { const [i, col, an] = SKY[k] || ['mdi:weather-cloudy', '#90a4ae', '']; return `<ha-icon class="${an}" icon="${i}" style="color:${col}"></ha-icon>`; };
    const deg = (t) => (typeof t === 'number' ? `${Math.round(t)}°` : '–');
    const hours = next.map((x) => `<div class="c"><span>${new Date(x.datetime).getHours()} h</span>${ic(x.condition === 'partlycloudy' && isNight(x.datetime, this._hass.states['sun.sun']?.attributes) ? 'night' : x.condition)}<b>${deg(x.temperature)}</b>${rain(x, next)}</div>`).join('');
    const days = week.map((x) => `<div class="c"><span>${esc(this.i.day(x.datetime, now))}</span>${ic(x.condition)}<b>${deg(x.temperature)}</b><small>${deg(x.templow)}</small>${rain(x, week)}</div>`).join('');
    const html = (hours ? `<div class="row hours">${hours}</div>` : '') + (days ? `<div class="row days">${days}</div>` : '') || `<div class="wait">${this.i.t('no_forecast')}</div>`;
    if (html !== this._html) { this._html = html; this.shadowRoot.querySelector('ha-card').innerHTML = html; }
  }
}
