import { LivingCard, esc } from '../base.js';
import { clip, dayPeriods } from '../history.js';
import { COLORS, ORB_STYLE, STYLE, orbHtml } from '../styles.js';

// Next step (half a degree by default) in the direction of `delta`, inside the limits.
export function stepTarget(value, delta, min, max, step = 0.5) {
  const n = delta > 0 ? Math.floor(value / step + 1e-6) + 1 : Math.ceil(value / step - 1e-6) - 1;
  return Math.min(max, Math.max(min, n * step));
}

const HEATING_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px}
  .ctl{display:grid;grid-template-columns:1fr auto;gap:8px} .set{display:grid;grid-template-columns:48px 1fr 48px;align-items:center;border-radius:14px;background:rgba(127,127,127,.12);text-align:center}
  .off .set{opacity:.4} .set b{font-size:17px} .set span{display:block;font-size:11px;opacity:.7}
  button{all:unset;cursor:pointer;height:48px;display:flex;align-items:center;justify-content:center;border-radius:14px;box-sizing:border-box;-webkit-tap-highlight-color:transparent} button:focus-visible{outline:2px solid rgb(var(--c))} button:active{background:rgba(127,127,127,.22)} button[disabled]{cursor:default;pointer-events:none}
  .pow{width:52px;background:rgba(127,127,127,.12)} .on .pow,.ready .pow{background:rgba(var(--c),.85);color:#fff}
  .bar i{background:#ff7043!important}`;

export class HeatingCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((e) => e.startsWith('climate.')) || '' }; }
  parse(config) { return super.parse({ icon: 'mdi:radiator', ...config }); }
  watched() { return [this._config.entity, this._config.action_entity]; }
  reload(old) { const a = this._config.action_entity; return a && old?.[a]?.state !== this._hass.states[a]?.state; }
  getCardSize() { return 5; }
  forget() { this._periods = this._pending = undefined; clearTimeout(this._send); }
  build() {
    const t = this.i.t, c = this._config, root = this.shadowRoot;
    root.innerHTML = `<style>${STYLE}${ORB_STYLE}${HEATING_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? t('heating_name'))}</div><div class="w"><span class="num"></span><small></small></div><div class="hum"></div></div>${orbHtml(esc(c.icon))}</div>
      <div class="strip"></div><div class="ctl"><div class="set"><button class="less" aria-label="${t('lower')}"><ha-icon icon="mdi:minus"></ha-icon></button><div><span>${t('target')}</span><b></b></div><button class="more" aria-label="${t('raise')}"><ha-icon icon="mdi:plus"></ha-icon></button></div>
      <button class="pow" aria-label="${t('toggle')}"><ha-icon icon="mdi:power"></ha-icon></button></div></ha-card>`;
    root.querySelector('ha-card').onclick = () => this.more(c.entity);
    root.querySelector('.ctl').onclick = (e) => e.stopPropagation();
    root.querySelector('.less').onclick = () => this._step(-1);
    root.querySelector('.more').onclick = () => this._step(1);
    root.querySelector('.pow').onclick = () => this._hass.callService('climate', 'set_hvac_mode', { hvac_mode: this._hass.states[c.entity].state === 'off' ? 'heat' : 'off' }, { entity_id: c.entity });
  }
  _unit() { return this._hass.config?.unit_system?.temperature || '°C'; }
  _step(delta) {
    const at = this._hass.states[this._config.entity].attributes;
    const from = this._pending ?? at.temperature;
    if (typeof from !== 'number') return;
    this._pending = stepTarget(from, delta, at.min_temp, at.max_temp, at.target_temp_step || (this._unit() === '°F' ? 1 : 0.5));
    this.render();
    clearTimeout(this._send);
    // One call for several quick taps.
    this._send = setTimeout(() => {
      const temperature = this._pending;
      this._hass.callService('climate', 'set_temperature', { temperature }, { entity_id: this._config.entity });
      this._send = setTimeout(() => { this._pending = undefined; this.render(); }, 4000);
    }, 800);
  }
  async load() { const id = this._config.action_entity; return id ? dayPeriods(this._hass, id, 'heating') : undefined; }
  loaded(periods) { this._periods = periods ?? this._periods; }
  render() {
    const t = this.i.t, c = this._config, S = this._hass.states, st = S[c.entity], at = st?.attributes || {}, act = S[c.action_entity], now = Date.now();
    const lost = !st || st.state === 'unavailable' || st.state === 'unknown', on = !lost && st.state !== 'off';
    const heating = on && (act && act.state !== 'unavailable' && act.state !== 'unknown' ? act.state : at.hvac_action) === 'heating';
    const phase = lost ? 'lost' : heating ? 'warm' : on ? 'ready' : 'off', target = this._pending ?? at.temperature;
    const since = heating && act ? Date.parse(act.last_changed) : 0;
    const text = lost ? t('offline') : at.window_open && on ? t('window_open') : heating ? `${t('heating')}${since ? ` · ${t('since', { time: this.i.hm(since) })} (${this.i.dur(now - since)})` : ''}` : on ? t('heating_ready') : t('off');
    const num = (v) => (typeof v === 'number' ? this.i.nf(v, 1) : '–');
    const v = { cls: `${lost ? 'lost' : heating ? 'on' : on ? 'ready' : 'off'} p-${phase}`, phase, text, now: num(at.current_temperature), target: `${num(target)}°`, hum: at.current_humidity ? `${t('humidity')} ${this.i.nf(at.current_humidity, 0)} %` : '', disabled: !on || typeof target !== 'number', strip: c.action_entity ? this.i.strip(clip(this._periods, now), now, this._periods ? t('heating_for') : null) : '' };
    const root = this.shadowRoot, o = this._shown, $ = (q) => root.querySelector(q);
    if (o.cls !== v.cls) { $('ha-card').className = v.cls; $('ha-card').style.setProperty('--c', COLORS[phase]); }
    if (o.text !== v.text) $('.pill').textContent = v.text;
    if (o.now !== v.now) $('.num').textContent = v.now;
    $('.w small').textContent = this._unit();
    if (o.hum !== v.hum) $('.hum').textContent = v.hum;
    if (o.target !== v.target) $('.set b').textContent = v.target;
    if (o.strip !== v.strip) $('.strip').innerHTML = v.strip;
    if (o.disabled !== v.disabled) root.querySelectorAll('.set button').forEach((x) => { x.disabled = v.disabled; });
    $('.pow').disabled = lost;
    this._shown = v;
  }
}
