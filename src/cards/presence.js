import { LivingCard, esc } from '../base.js';
import { clip, dayPeriods } from '../history.js';
import { COLORS, ORB_STYLE, STYLE, orbHtml } from '../styles.js';

const PRESENCE_STYLE = `
  .bar i{background:rgb(171,71,188)!important} .hum{font-size:12px;opacity:.75;margin-top:2px} .state{font-size:1.7em;font-weight:700;line-height:1.3} .off .state{opacity:.45}
  .orb{overflow:visible!important} .orb::after{content:'';position:absolute;inset:0;border-radius:50%;border:2px solid rgb(var(--c));opacity:0;pointer-events:none} .on .orb::after{animation:ring 2.4s ease-out infinite} @keyframes ring{0%{transform:scale(.75);opacity:.8}100%{transform:scale(1.25);opacity:0}}
  @media (prefers-reduced-motion:reduce){.orb::after{animation:none!important}}`;

export class PresenceCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.values(hass.states).find((s) => ['occupancy', 'motion', 'presence'].includes(s.attributes.device_class))?.entity_id || '' }; }
  parse(config) { return super.parse({ icon: 'mdi:motion-sensor', ...config }); }
  watched() { return [this._config.entity, this._config.lux_entity]; }
  reload(old) { const e = this._config.entity; return old && old[e]?.state !== this._hass.states[e]?.state; }
  getCardSize() { return 3; }
  forget() { this._periods = undefined; }
  build() {
    const c = this._config, root = this.shadowRoot;
    this._strip = null;
    root.innerHTML = `<style>${STYLE}${ORB_STYLE}${PRESENCE_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? this.i.t('presence'))}</div><div class="state"></div><div class="hum"></div></div>${orbHtml(esc(c.icon))}</div><div class="strip"></div></ha-card>`;
    root.querySelector('ha-card').onclick = () => this.more(c.entity);
  }
  load() { return dayPeriods(this._hass, this._config.entity, 'on'); }
  loaded(periods) { this._periods = periods ?? this._periods; }
  render() {
    const t = this.i.t, S = this._hass.states, st = S[this._config.entity], now = Date.now(), lost = !st || !['on', 'off'].includes(st.state), on = st?.state === 'on', lux = parseFloat(S[this._config.lux_entity]?.state), $ = (q) => this.shadowRoot.querySelector(q);
    const since = lost ? 0 : Date.parse(st.last_changed), strip = this.i.strip(clip(this._periods, now), now, this._periods ? t('occupied_for') : null);
    const cls = lost ? 'lost' : on ? 'on' : 'off'; if ($('ha-card').className !== cls) $('ha-card').className = cls;
    $('ha-card').style.setProperty('--c', lost ? COLORS.lost : on ? '171,71,188' : COLORS.off);
    $('.pill').textContent = lost ? t('offline') : `${t('since_when', { time: this.i.when(since, now, true) })} (${this.i.dur(now - since)})`;
    $('.state').textContent = lost ? '–' : on ? t('occupied') : t('empty');
    $('.hum').textContent = Number.isNaN(lux) ? '' : `${t('light')}: ${this.i.nf(lux, 0)} lx`;
    if (this._strip !== strip) { this._strip = strip; $('.strip').innerHTML = strip; }
  }
}
