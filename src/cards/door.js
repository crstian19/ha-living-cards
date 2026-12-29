import { LivingCard, esc } from '../base.js';
import { dayHistory, knownStates, livePeriods, periodsOf } from '../history.js';
import { STYLE } from '../styles.js';

const DOOR_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px} .state{font-size:1.7em;font-weight:700;line-height:1.3} .bar i{background:rgb(230,140,0)!important}
  .frame{position:relative;flex:none;width:58px;height:84px;margin-right:12px;border:5px solid rgba(140,150,165,.6);border-bottom-width:0;border-radius:6px 6px 0 0;box-sizing:border-box;perspective:260px;background:linear-gradient(#ffe9b0,#ffd36b)} .frame::after{content:'';position:absolute;left:-14px;right:-14px;bottom:-3px;height:3px;border-radius:2px;background:rgba(140,150,165,.6)}
  .leaf{position:absolute;inset:0;transform-origin:0 50%;transition:transform 1.2s cubic-bezier(.3,.8,.4,1);background:linear-gradient(90deg,#8d6e63,#a1887f)} .leaf::before{content:'';position:absolute;inset:8px 9px 44px;border-radius:3px;box-shadow:inset 0 0 0 2px rgba(0,0,0,.16),0 38px 0 -0px rgba(0,0,0,.08)} .leaf::after{content:'';position:absolute;right:5px;top:50%;width:6px;height:6px;border-radius:50%;background:#ffd54f}
  .open .leaf{transform:rotateY(-62deg)} .lost .frame{filter:grayscale(1);opacity:.5}
  .window .frame{width:76px;height:72px;margin-right:4px;border-bottom-width:5px;background:linear-gradient(#4fb3f0,#bfe6fb)} .window .frame::after{display:none} .window .leaf{background:rgba(210,235,250,.55);box-shadow:inset 0 0 0 5px #eceff1} .window .leaf::before{display:none} .window .leaf::after{background:#90a4ae;height:14px;border-radius:3px;margin-top:-7px;right:0}
  @media (prefers-reduced-motion:reduce){.leaf{transition:none}}`;

export class DoorCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.values(hass.states).find((s) => ['door', 'opening', 'window', 'garage_door'].includes(s.attributes.device_class))?.entity_id || '' }; }
  parse(config) {
    if (config.kind !== undefined && !['door', 'window'].includes(config.kind)) throw new Error('kind must be door or window');
    return super.parse(config);
  }
  reload(old) { const e = this._config.entity; return old && old[e]?.state !== this._hass.states[e]?.state; }
  getCardSize() { return 3; }
  forget() { this._periods = undefined; }
  build() {
    const c = this._config, root = this.shadowRoot;
    this._window = (c.kind ?? this._hass.states[c.entity]?.attributes.device_class) === 'window';
    root.innerHTML = `<style>${STYLE}${DOOR_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? this.i.t(this._window ? 'window' : 'door'))}</div><div class="state"></div><div class="hum"></div></div><div class="frame"><div class="leaf"></div></div></div><div class="strip"></div></ha-card>`;
    root.querySelector('ha-card').onclick = () => this.more(c.entity);
  }
  async load() { return periodsOf(knownStates(await dayHistory(this._hass, this._config.entity)), 'on', Infinity); }
  loaded(periods) { this._periods = periods ?? this._periods; }
  render() {
    const { t, when, dur, strip } = this.i, st = this._hass.states[this._config.entity], now = Date.now(), lost = !st || !['on', 'off'].includes(st.state), open = st?.state === 'on', $ = (q) => this.shadowRoot.querySelector(q);
    // Home Assistant forgets when it changed on a restart; the history does not.
    const changed = Date.parse(st?.last_changed), periods = livePeriods(this._periods, open, changed, now), last = periods[periods.length - 1], since = (open ? last?.a : last?.b) ?? changed;
    const midnight = new Date(now).setHours(0, 0, 0, 0), today = periods.filter((x) => x.a >= midnight).length;
    const v = {
      cls: `${lost ? 'lost' : open ? 'on open' : 'off'}${this._window ? ' window' : ''}`,
      pill: lost ? t('offline') : open ? `${t('since_when', { time: when(since, now, true) })} (${dur(now - since)})` : last || !this._periods ? t('since_when', { time: when(since, now, true) }) : t('closed_all_day'),
      state: lost ? '–' : t(open ? 'is_open' : 'is_closed'), hum: lost || !this._periods || (open && !today) ? '' : t(['opened_never', 'opened_once'][today] ?? 'opened_times', { n: today }), strip: strip(periods, now, this._periods ? t('open_for') : null, t('not_opened')),
    };
    const old = this._shown;
    if (old.cls !== v.cls) { $('ha-card').className = v.cls; $('ha-card').style.setProperty('--c', lost ? '219,68,55' : open ? '230,140,0' : '67,160,71'); }
    for (const [k, q] of [['pill', '.pill'], ['state', '.state'], ['hum', '.hum']]) if (old[k] !== v[k]) $(q).textContent = v[k];
    if (old.strip !== v.strip) $('.strip').innerHTML = v.strip;
    this._shown = v;
  }
}
