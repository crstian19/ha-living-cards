import { LivingCard, esc } from '../base.js';
import { airQuality } from '../air.js';
import { clip, dayPeriods } from '../history.js';
import { COLORS, ORB_STYLE, STYLE, orbHtml } from '../styles.js';

// Seconds per turn of the fan icon.
export const spinOf = (rpm) => Math.round(Math.min(4, Math.max(0.5, 1200 / Math.max(rpm, 1))) * 100) / 100;
// Chip to highlight: the preset, or the closest fixed speed when it runs in manual.
export function activeChip(on, preset, percentage, speeds) {
  if (!on) return null;
  if (preset) return preset;
  return percentage > 0 ? speeds.reduce((a, b) => (Math.abs(b - percentage) < Math.abs(a - percentage) ? b : a)) : null;
}

const SPEEDS = [25, 50, 75, 100];
const PURIFIER_STYLE = `
  .orb ha-icon{transition:color .5s} .on .orb ha-icon{animation:turn var(--spin) linear infinite} @keyframes turn{to{transform:rotate(360deg)}}
  .chips{display:grid;grid-template-columns:repeat(6,1fr);gap:6px} button{all:unset;cursor:pointer;min-width:0;height:44px;display:flex;align-items:center;justify-content:center;border-radius:13px;font-size:12.5px;font-weight:600;background:rgba(127,127,127,.12);-webkit-tap-highlight-color:transparent;--mdc-icon-size:21px} button:focus-visible{outline:2px solid rgb(var(--c))} button:active{background:rgba(var(--c),.35)} button.sel{background:rgba(var(--c),.85);color:#fff} button[disabled]{opacity:.35;pointer-events:none}
  .right{display:flex;align-items:center;gap:12px} .pow{width:48px;height:48px;border-radius:50%} .on .pow{background:rgba(var(--c),.85);color:#fff}
  .hum{font-size:12px;opacity:.75;margin-top:2px} .bar i{background:rgb(38,166,154)!important}
  .life{margin-top:12px} .filter{display:flex;justify-content:space-between;font-size:12px;opacity:.85} .fbar{height:6px;border-radius:4px;background:rgba(127,127,127,.18);margin-top:5px;overflow:hidden} .fbar i{display:block;height:100%;border-radius:4px;background:rgb(var(--f))}
  @media (prefers-reduced-motion:reduce){.orb ha-icon{animation:none!important}}`;

export class PurifierCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((e) => e.startsWith('fan.')) || '' }; }
  parse(config) { return super.parse({ auto_preset: 'Auto', silent_preset: 'Silent', ...config }); }
  watched() { const c = this._config; return [c.entity, c.pm_entity, c.rpm_entity, c.filter_entity]; }
  reload(old) { const e = this._config.entity; return old && old[e]?.state !== this._hass.states[e]?.state; }
  getCardSize() { return 5; }
  forget() { this._periods = undefined; }
  build() {
    const t = this.i.t, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
    const chip = (key, label, inner) => `<button data-k="${key}" aria-label="${label}" title="${label}">${inner}</button>`;
    root.innerHTML = `<style>${STYLE}${ORB_STYLE}${PURIFIER_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? t('purifier'))}</div><div class="w"><span class="num"></span><small>µg/m³</small></div><div class="hum"></div></div><div class="right"><button class="pow" aria-label="${t('toggle')}"><ha-icon icon="mdi:power"></ha-icon></button>${orbHtml('mdi:fan')}</div></div>
      <div class="strip"></div><div class="chips">${chip(esc(c.auto_preset), t('auto'), 'Auto')}${chip(esc(c.silent_preset), t('silent'), '<ha-icon icon="mdi:weather-night"></ha-icon>')}${SPEEDS.map((n) => chip(n, `${n} %`, `${n}%`)).join('')}</div>
      <div class="life"><div class="filter"><span>${t('filter')}</span><span class="ft"></span></div><div class="fbar"><i></i></div></div></ha-card>`;
    $('ha-card').onclick = () => this.more(c.entity);
    // turn_on also starts the purifier when it is off.
    $('.chips').onclick = (e) => { e.stopPropagation(); const k = e.target.closest('button')?.dataset.k; if (k) this._call('turn_on', Number.isNaN(Number(k)) ? { preset_mode: k } : { percentage: Number(k) }); };
    $('.pow').onclick = (e) => { e.stopPropagation(); this._call(this._hass.states[c.entity].state === 'on' ? 'turn_off' : 'turn_on'); };
    $('.life').onclick = (e) => { if (c.filter_entity) { e.stopPropagation(); this.more(c.filter_entity); } };
  }
  _call(service, data) { this.call('fan', service, data); }
  load() { return dayPeriods(this._hass, this._config.entity, 'on'); }
  loaded(periods) { this._periods = periods ?? this._periods; }
  render() {
    const t = this.i.t, c = this._config, S = this._hass.states, st = S[c.entity], at = st?.attributes || {}, now = Date.now(), val = (e) => parseFloat(S[e]?.state);
    const lost = !st || st.state === 'unavailable' || st.state === 'unknown', on = !lost && st.state === 'on';
    const pm = val(c.pm_entity), rpm = val(c.rpm_entity) || 0, filter = val(c.filter_entity), [label, color] = airQuality(lost ? NaN : pm);
    const mode = t(at.preset_mode === c.auto_preset ? 'auto' : at.preset_mode === c.silent_preset ? 'silent' : 'manual').toLowerCase();
    const v = { cls: lost ? 'lost' : on ? 'on' : 'off', text: lost ? t('offline') : on ? `${t('on')} · ${mode}` : t('off'), num: lost || Number.isNaN(pm) ? '–' : this.i.nf(pm, 0), hum: `${t('air')}: ${t(label).toLowerCase()}${on && rpm ? ` · ${this.i.nf(rpm, 0)} rpm` : ''}`, color: lost ? COLORS.lost : on ? color : COLORS.off, spin: `${spinOf(rpm || 300)}s`, sel: String(activeChip(on, [c.auto_preset, c.silent_preset].includes(at.preset_mode) ? at.preset_mode : null, at.percentage, SPEEDS)), filter: Number.isNaN(filter) ? null : Math.round(filter), strip: this.i.strip(clip(this._periods, now), now, this._periods ? t('on_for') : null) };
    const root = this.shadowRoot, o = this._shown, $ = (q) => root.querySelector(q);
    if (o.cls !== v.cls) { $('ha-card').className = v.cls; root.querySelectorAll('button').forEach((x) => { x.disabled = lost; }); }
    if (o.color !== v.color) $('ha-card').style.setProperty('--c', v.color);
    if (o.spin !== v.spin) $('ha-card').style.setProperty('--spin', v.spin);
    if (o.text !== v.text) $('.pill').textContent = v.text;
    if (o.num !== v.num) $('.num').textContent = v.num;
    if (o.hum !== v.hum) $('.hum').textContent = v.hum;
    if (o.strip !== v.strip) $('.strip').innerHTML = v.strip;
    if (o.sel !== v.sel) root.querySelectorAll('.chips button').forEach((x) => x.classList.toggle('sel', x.dataset.k === v.sel));
    if (o.filter !== v.filter) { $('.life').style.display = v.filter === null ? 'none' : ''; $('.ft').textContent = v.filter <= 10 ? t('filter_replace', { n: v.filter }) : t('filter_left', { n: v.filter }); $('.fbar i').style.cssText = `width:${v.filter}%;--f:${v.filter <= 10 ? '229,57,53' : v.filter <= 25 ? '251,140,0' : '67,160,71'}`; }
    this._shown = v;
  }
}
