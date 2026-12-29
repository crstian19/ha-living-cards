import { ACTION_STYLE, actionsHtml, askFirst, bindActions, checkActions, renderActions } from '../actions.js';
import { LivingCard, esc } from '../base.js';
import { away, hoursLeft, known, num, oldData } from '../car.js';
import { bindRange } from '../range.js';
import { BUTTON_STYLE, ORB_STYLE, RANGE_STYLE, STYLE, orbHtml } from '../styles.js';

const COLOR = { charging: '0,190,140', done: '67,160,71', plugged: '33,150,243', unplugged: '158,158,158' };
export function chargePhase(status, power, plugged, gone = false) {
  const s = known(status) ? status.state.toLowerCase() : '', charging = ['charging', 'starting', 'on'].includes(s);
  if (gone && (charging || power > 0)) return 'plugged'; // it was charging when the connection was lost
  if (power > 0 || charging) return 'charging';
  if (s === 'complete') return 'done';
  return plugged?.state === 'on' || ['stopped', 'no_power'].includes(s) ? 'plugged' : 'unplugged';
}
// Energy and money of each tariff from the daily changes: today, this month and since the meter began.
export function chargeSums(meters, days, midnight, month) {
  const sum = (from) => meters.map((m, i) => ({ kwh: (days[i] || []).filter((d) => d.start >= from).reduce((n, d) => n + (d.change || 0), 0), price: m.price ?? 0 }));
  const add = (list) => ({ kwh: list.reduce((n, x) => n + x.kwh, 0), cost: list.reduce((n, x) => n + x.kwh * x.price, 0) });
  return { today: add(sum(midnight)), month: add(sum(month)) };
}

const KWH = { Wh: 0.001, kWh: 1, MWh: 1000 };
const SLIDERS = [['limit', 'charge_limit', '%'], ['fast_limit', 'fast_charge_limit', '%'], ['current', 'charge_current', 'A']];
const CHARGE_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px} .hum:empty{display:none} .state{font-size:1.7em;font-weight:700;line-height:1.3} .main>div:first-child{min-width:0}
  .sl{margin-bottom:8px} .sl p{display:flex;justify-content:space-between;align-items:center;margin:0;font-size:12px;min-height:30px} .sl p b{font-size:14px} .sl .apply{height:30px;padding:0 12px;border-radius:10px;font-size:12.5px;background:rgb(230,120,0);color:#fff} [hidden]{display:none!important}
  .row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;font-size:13px;font-weight:600} .row button{flex:none;width:112px;height:38px} .row small{display:block;font-size:11px;font-weight:400;opacity:.7}
  .row button.sel{background:rgb(67,160,71);color:#fff} .cells{margin-bottom:10px} .cells small{font-size:11px;opacity:.75} .share{margin-bottom:12px} .share:empty{display:none} .share .mix{display:flex;height:10px;border-radius:5px;overflow:hidden;gap:2px} .share i{background:rgb(var(--m))}`;
const MIX = ['67,160,71', '251,140,0', '229,57,53'];

export class CarChargeCard extends LivingCard {
  static getStubConfig(hass) { return { battery_entity: Object.values(hass.states).find((s) => s.attributes.device_class === 'battery')?.entity_id || '' }; }
  parse(config) {
    if (config.battery_entity === undefined) throw new Error('battery_entity is required');
    if (config.meters !== undefined && (!Array.isArray(config.meters) || config.meters.some((m) => !m.entity || !m.name))) throw new Error('every meter needs entity and name');
    return { meters: [], ...config, actions: checkActions(config.actions ?? []) };
  }
  watched() { const c = this._config; return [c.battery_entity, c.charging_entity, c.power_entity, c.plugged_entity, c.time_entity, c.limit_entity, c.limit_sensor, c.fast_limit_entity, c.fast_limit_sensor, c.current_entity, c.current_sensor, c.schedule_entity, c.status_entity, c.since_entity, ...c.meters.map((m) => m.entity), ...c.actions.map((a) => a.entity)].filter(Boolean); }
  getCardSize() { return 7; }
  forget() { this._sums = undefined; this._new = {}; clearTimeout(this._wait); }
  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this._wait); this._new = {}; if (this.i) this.render(); }
  build() {
    const { t } = this.i, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q), sliders = SLIDERS.filter(([k]) => c[`${k}_entity`]);
    root.innerHTML = `<style>${STYLE}${ORB_STYLE}${RANGE_STYLE}${BUTTON_STYLE}${ACTION_STYLE}${CHARGE_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t('charge'))}</div><div class="state"></div><div class="hum"></div></div>${orbHtml('mdi:ev-station')}</div>
      <div class="cells"></div><div class="share"></div>${sliders.map(([k, label]) => `<div class="sl" data-k="${k}"><p><span>${t(label)}</span><b></b><button class="apply" hidden></button></p><input type="range" aria-label="${t(label)}"></div>`).join('')}
      ${c.schedule_entity ? `<div class="row"><span>${esc(c.schedule_name ?? t('schedule'))}<small></small></span><button class="plan" data-ask="${t('confirm')}"><span></span></button></div>` : ''}${actionsHtml(c.actions, t)}</ha-card>`;
    $('ha-card').onclick = (e) => { if (!e.target.closest('.acts,.sl,.row')) this.more(e.target.closest('[data-e]')?.dataset.e || c.charging_entity || c.battery_entity); };
    bindActions(this, c.actions);
    if (c.schedule_entity) askFirst($('.plan'), () => this._hass.callService('homeassistant', this._hass.states[c.schedule_entity]?.state === 'on' ? 'turn_off' : 'turn_on', {}, { entity_id: c.schedule_entity }));
    for (const [k] of sliders) {
      const range = $(`[data-k=${k}] input`), forget = () => { delete this._new[k]; this.render(); };
      // Moving the slider only proposes a value; the button next to it sends it.
      const propose = (v) => { this._new[k] = v; this.render(); clearTimeout(this._wait); this._wait = setTimeout(() => { this._new = {}; this.render(); }, 15000); };
      bindRange(range, { preview: propose, commit: propose, reset: forget });
      $(`[data-k=${k}] .apply`).onclick = (e) => { e.stopPropagation(); const value = this._new[k]; if (value === undefined) return; forget(); this._hass.callService('number', 'set_value', { value }, { entity_id: c[`${k}_entity`] }); };
    }
  }
  async load() {
    const list = this._config.meters;
    if (!list.length) return undefined;
    const now = new Date(), midnight = new Date(now).setHours(0, 0, 0, 0), month = new Date(now.getFullYear(), now.getMonth(), 1).getTime(), ids = list.map((m) => m.entity);
    const days = await this._hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(month).toISOString(), statistic_ids: ids, period: 'day', types: ['change'], units: { energy: 'kWh' } });
    return chargeSums(list, ids.map((id) => days[id]), midnight, month);
  }
  loaded(sums) { this._sums = sums ?? this._sums; }
  render() {
    const { t, nf, dur, money } = this.i, c = this._config, S = this._hass.states, unit = (id) => S[id]?.attributes.unit_of_measurement ?? '';
    const soc = num(S[c.battery_entity]), power = num(S[c.power_entity]), left = hoursLeft(S[c.time_entity]), phase = chargePhase(S[c.charging_entity], power, S[c.plugged_entity], away(S[c.status_entity])), stamp = oldData(this);
    const totals = c.meters.map((m) => ({ ...m, kwh: (num(S[m.entity]) || 0) * (KWH[unit(m.entity)] ?? 1) })), all = totals.reduce((n, m) => n + m.kwh, 0), cost = totals.reduce((n, m) => n + m.kwh * (m.price ?? 0), 0);
    const cell = (label, x) => `<div><span>${t(label)}</span><b>${nf(x.kwh, x.kwh < 100 ? 1 : 0)} kWh</b><small>${money(x.cost, c.currency)}</small></div>`;
    const v = {
      phase, pill: stamp || (phase === 'charging' && left > 0 ? t('time_left', { time: dur(left * 3600e3) }) : phase === 'charging' ? t('car_charging') : t(phase === 'done' ? 'charge_done' : 'charge_idle')),
      state: phase === 'charging' && power > 0 ? `${nf(power, 1)} ${unit(c.power_entity)}` : t(`charge_${phase}`), hum: phase === 'charging' && !Number.isNaN(soc) ? `${nf(soc, 0)} %` : '', level: `${Number.isNaN(soc) ? 0 : soc}%`,
      cells: c.meters.length ? (this._sums ? cell('today', this._sums.today) + cell('month', this._sums.month) : '') + cell('total', { kwh: all, cost }) : '',
      share: all > 0 && totals.length > 1 ? `<div class="top">${totals.map((m) => `<span>${esc(m.name)}: ${nf((m.kwh / all) * 100, 0)} %</span>`).join('')}</div><div class="mix">${totals.map((m, i) => `<i style="flex:${m.kwh};--m:${MIX[i % 3]}"></i>`).join('')}</div>` : '',
    };
    const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q), card = $('ha-card');
    if (old.phase !== phase) { card.className = phase === 'charging' ? 'on p-water' : phase === 'done' ? 'on p-done' : phase === 'plugged' ? 'on' : 'off'; card.style.setProperty('--c', COLOR[phase]); }
    if (old.level !== v.level) card.style.setProperty('--level', v.level);
    for (const k of ['pill', 'state', 'hum']) if (old[k] !== v[k]) $(`.${k}`).textContent = v[k];
    for (const k of ['cells', 'share']) if (old[k] !== v[k]) $(`.${k}`).innerHTML = v[k];
    for (const [k, , fallback] of SLIDERS) {
      const id = c[`${k}_entity`], box = $(`[data-k=${k}]`), a = S[id]?.attributes || {}, range = box?.querySelector('input');
      if (!box) continue;
      const min = a.min ?? 0, max = a.max ?? 100, real = known(S[id]) ? num(S[id]) : num(S[c[`${k}_sensor`]]), value = this._new[k] ?? real, u = a.unit_of_measurement ?? fallback, apply = box.querySelector('.apply'), fresh = this._new[k] !== undefined && this._new[k] !== real;
      range.min = min; range.max = max; range.step = a.step ?? 1; range.disabled = !S[id] || S[id].state === 'unavailable';
      range.value = Number.isNaN(value) ? min : value;
      range.style.setProperty('--v', `${Number.isNaN(value) ? 0 : ((value - min) / (max - min)) * 100}%`);
      box.querySelector('b').textContent = Number.isNaN(value) ? '–' : `${nf(value, 0)} ${u}`;
      box.querySelector('b').hidden = fresh; apply.hidden = !fresh; apply.textContent = fresh ? t('set_to', { n: `${nf(value, 0)} ${u}` }) : '';
    }
    if (c.schedule_entity) { const st = S[c.schedule_entity], b = $('.plan'), on = st?.state === 'on'; b.disabled = !known(st); b.classList.toggle('sel', on); b.querySelector('span').textContent = t(on ? 'on' : 'off'); $('.row small').textContent = c.schedule_hint ?? ''; }
    renderActions(this, c.actions);
    this._shown = v;
  }
}
