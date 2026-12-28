import { LivingCard, esc } from '../base.js';
import { DAY, findCycles } from '../history.js';
import { COLORS, ORB_STYLE, STYLE, orbHtml } from '../styles.js';

// Live readings come in the unit of the entity; statistics are already in W and kWh.
const UNITS = { mW: 0.001, W: 1, kW: 1000, MW: 1e6, Wh: 0.001, kWh: 1, MWh: 1000, MJ: 1 / 3.6, GJ: 1000 / 3.6 };
const reading = (st) => parseFloat(st?.state) * (UNITS[st?.attributes?.unit_of_measurement] ?? 1);

export function costOf(hours, tariff) {
  return hours.reduce((sum, h) => {
    const hour = new Date(h.start).getHours();
    const { cheap_from: from, cheap_to: to } = tariff;
    const cheap = from <= to ? hour >= from && hour < to : hour >= from || hour < to;
    return sum + (h.change || 0) * (cheap ? tariff.cheap_price : tariff.price);
  }, 0);
}

// Hourly statistics lag behind; the meter reading covers the time since the last closed hour.
export function withLive(hours, meter, now) {
  const last = hours[hours.length - 1], extra = meter - last?.state;
  return extra > 0 ? [...hours, { start: now, change: extra }] : hours;
}

// Which animation to play. `watts` is the recent peak, so short dips do not make it flicker.
export function phaseOf(effect, watts, { lost, active, always, doneAgo }) {
  if (lost) return 'lost';
  if (always) return watts > 0 ? (effect === 'water' ? 'water' : 'run') : 'off';
  if (active) {
    if (effect === 'wash') return watts >= 1000 ? 'heat' : watts >= 150 ? 'spin' : 'wash';
    return effect === 'cook' ? 'cook' : 'run';
  }
  return doneAgo < 60 * 60e3 ? 'done' : 'off';
}

// How full the drum looks: elapsed time against the usual length of a cycle.
export function levelOf(cycles, elapsed) {
  const past = cycles.slice(0, -1).map((c) => c.b - c.a).filter((d) => d > 20 * 60e3).sort((a, b) => a - b);
  const usual = past[Math.floor(past.length / 2)] || 90 * 60e3;
  return Math.round(Math.min(90, Math.max(18, (elapsed / usual) * 100)));
}

// Bubbles stop at the surface: 76 px circle, minus the bubble size and its offset.
export const riseOf = (level) => Math.max(4, Math.round((level / 100) * 76 - 10));

export class ApplianceCard extends LivingCard {
  static getStubConfig() { return { power_entity: '', energy_entity: '' }; }
  parse(config) {
    if (config.power_entity === undefined || config.energy_entity === undefined) throw new Error('power_entity and energy_entity are required');
    if (config.tariff && typeof config.tariff.price !== 'number') throw new Error('tariff.price must be a number');
    const tariff = config.tariff && { cheap_from: 0, cheap_to: 0, cheap_price: config.tariff.price, ...config.tariff };
    return { icon: 'mdi:power-plug', threshold: 5, always_on: false, effect: '', ...config, tariff };
  }
  watched() { return [this._config.power_entity]; }
  getCardSize() { return this._config?.always_on ? 3 : 4; }
  build() {
    const c = this._config, root = this.shadowRoot;
    root.innerHTML = `<style>${STYLE}${ORB_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? this.i.t('appliance'))}</div><div class="w"><span class="num"></span><small>W</small></div></div>${orbHtml(esc(c.icon))}</div>
      <div class="strip"></div><div class="cells"></div></ha-card>`;
    root.querySelector('ha-card').onclick = () => this.more(c.power_entity);
  }
  async load() {
    const { power_entity: p, energy_entity: e, threshold } = this._config, now = Date.now();
    const month = new Date(now); month.setDate(1); month.setHours(0, 0, 0, 0);
    const stats = (id, start, period, types) => this._hass.callWS({
      type: 'recorder/statistics_during_period', start_time: new Date(start).toISOString(),
      statistic_ids: [id], period, types, units: { energy: 'kWh', power: 'W' },
    }).then((r) => r[id] || []);
    const [power, energy] = await Promise.all([stats(p, now - 7 * DAY, '5minute', ['max']), stats(e, month, 'hour', ['change', 'state'])]);
    return { cycles: findCycles(power, threshold), energy };
  }
  loaded(data) { this._cycles = data?.cycles ?? this._cycles; this._energy = data?.energy ?? this._energy; this._error = !data; }
  forget() { this._cycles = this._energy = this._peak = this._live = undefined; this._wasOn = false; this._error = false; }
  render() {
    const c = this._config, st = this._hass.states[c.power_entity], now = Date.now();
    const w = reading(st), lost = Number.isNaN(w), on = !lost && w >= c.threshold;
    const cycles = (this._cycles || []).map((x) => ({ ...x }));
    // Statistics arrive minutes late, so the cycle seen live is remembered here until they include it.
    if (on && !(this._live && now - this._live.b < 5 * 60e3) && !this._wasOn) this._live = { a: Math.min(now - 60e3, Date.parse(st.last_changed)) };
    if (on || this._wasOn) this._live.b = now;
    this._wasOn = on;
    let last = cycles[cycles.length - 1];
    if (this._live && (!last || this._live.b > last.b)) {
      if (last && this._live.a - last.b <= 15 * 60e3) last.b = this._live.b; else cycles.push((last = { ...this._live }));
    }
    // Short dips below the threshold during a cycle are not the end of it.
    const pause = !on && !lost && last && now - last.b < 5 * 60e3;
    const active = on || pause;
    const t = this.i.t, running = c.running ?? t('running');
    let state = 'off', text;
    if (lost) { state = 'lost'; text = t('offline'); }
    else if (c.always_on) { state = w > 0 ? 'on' : 'off'; text = w > 0 ? running : t('no_power'); }
    else if (active) { state = 'on'; text = `${running} · ${t('since', { time: this.i.hm(last.a) })} (${this.i.dur(now - last.a)})`; }
    else if (this._error) text = `${t('idle')} · ${t('no_history')}`;
    else if (!this._cycles) text = t('idle');
    else text = last ? `${c.finished ?? t('last_used')} ${this.i.when(last.b, now)}` : t('unused_week');
    const kwh = (list) => list.reduce((n, x) => n + (x.change || 0), 0);
    const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
    const all = withLive(this._energy || [], reading(this._hass.states[c.energy_entity]), now), today = all.filter((x) => x.start >= midnight.getTime());
    const cell = (k, v, s) => `<div><span>${k}</span><b>${v}</b><span>${s}</span></div>`;
    const energy = (k, l) => cell(k, this._energy ? `${this.i.nf(kwh(l), kwh(l) < 10 ? 2 : 1)} kWh` : '–', this._energy && c.tariff ? this.i.money(costOf(l, c.tariff), c.currency) : '');
    let cells = energy(t('today'), today) + energy(t('month'), all);
    if (!c.always_on) cells += cell(t('week'), this._cycles ? cycles.length : '–', esc(cycles.length === 1 ? c.use ?? t('use') : c.uses ?? t('uses')));
    const strip = c.always_on ? '' : this.i.strip(cycles, now, !this._cycles ? null : t('running_for'));
    if (!lost && (!this._peak || w >= this._peak.w || now - this._peak.t > 20e3)) this._peak = { w, t: now };
    const phase = phaseOf(c.effect, lost ? 0 : this._peak.w, { lost, active, always: c.always_on, doneAgo: last ? now - last.b : Infinity });
    const level = phase === 'water' ? 55 : phase === 'done' ? 100 : active && c.effect === 'wash' ? levelOf(cycles, now - last.a) : 0;
    this._paint({ state, phase, level, text, watts: lost ? '–' : this.i.nf(w, 0), strip, cells });
  }
  // Updates in place: rebuilding the nodes would restart the animations on every power reading.
  _paint(v) {
    const root = this.shadowRoot, card = root.querySelector('ha-card'), old = this._shown;
    if (old.state !== v.state || old.phase !== v.phase) { card.className = `${v.state} p-${v.phase}`; card.style.setProperty('--c', COLORS[v.phase]); }
    if (old.level !== v.level) { card.style.setProperty('--level', `${v.level}%`); card.style.setProperty('--rise', `${riseOf(v.level)}px`); }
    if (old.text !== v.text) root.querySelector('.pill').textContent = v.text;
    if (old.watts !== v.watts) root.querySelector('.num').textContent = v.watts;
    if (old.strip !== v.strip) root.querySelector('.strip').innerHTML = v.strip;
    if (old.cells !== v.cells) root.querySelector('.cells').innerHTML = v.cells;
    this._shown = v;
  }
}
