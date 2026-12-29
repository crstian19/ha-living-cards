import { LivingCard, esc } from '../base.js';
import { carPhase, hoursLeft, known, lower, num, oldData, readAt } from '../car.js';
import { DAY, dayHistory, readings, stepPath } from '../history.js';
import { ORB_STYLE, STYLE, orbHtml } from '../styles.js';
import { batteryColor } from './battery.js';

const COLOR = { charging: '0,190,140', driving: '33,150,243', asleep: '121,134,203', away: '158,158,158' }, SPAN = 7 * DAY;
const CAR_STYLE = `
  .main{margin:8px 0 0;align-items:flex-end} .main>div{min-width:0} .hum{font-size:12px;opacity:.75;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .old .w{opacity:.8} .far{font-size:20px;font-weight:700;text-align:right;white-space:nowrap} .far span{display:block;font-size:12px;font-weight:400;opacity:.75}
  .main .orb{display:none} .plain .main .orb{display:block} .plain .main{align-items:center} .plain .far{margin-left:auto} .plain .scene{display:none} .plain .soc{margin-top:14px}
  .scene{position:relative;margin:6px 0 14px;text-align:center} .scene img{display:block;width:100%;max-width:400px;max-height:170px;margin:0 auto;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.25))} .asleep .scene img{filter:brightness(.7)}
  .road{height:3px;border-radius:2px;margin-top:4px;opacity:0} .driving .road{opacity:1;background:repeating-linear-gradient(90deg,rgba(var(--c),.9) 0 26px,transparent 26px 48px);animation:road .5s linear infinite} .driving .scene img{animation:drive 1s ease-in-out infinite} @keyframes road{to{background-position:48px 0}} @keyframes drive{50%{translate:0 -1.5px}}
  .soc{position:relative;height:16px;border-radius:8px;overflow:hidden;background:rgba(127,127,127,.18)} .soc i{position:absolute;inset:0 auto 0 0;border-radius:8px;background:rgb(var(--b));transition:width 1s} .soc b{position:absolute;top:0;bottom:0;width:2px;background:var(--primary-text-color);opacity:.65} .charging .soc i::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent) 0/90px 100% no-repeat;animation:flow 1.6s linear infinite} @keyframes flow{from{background-position:-90px 0}to{background-position:420px 0}}
  .week{margin:14px 0 10px} .week svg{display:block;width:100%;height:46px;border-radius:8px;background:rgba(127,127,127,.09)} .week path{fill:none;stroke:rgb(var(--b));stroke-width:2;vector-effect:non-scaling-stroke} .week path.a{fill:rgba(var(--b),.16);stroke:none}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important}}`;

export class CarCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.values(hass.states).find((s) => s.attributes.device_class === 'battery')?.entity_id || '' }; }
  parse(config) {
    if (config.extra !== undefined && (!Array.isArray(config.extra) || config.extra.some((x) => !x.entity || !x.name))) throw new Error('every extra needs entity and name');
    return super.parse({ icon: 'mdi:car-electric', extra: [], ...config });
  }
  watched() { const c = this._config; return [c.entity, c.range_entity, c.status_entity, c.since_entity, c.updated_entity, c.driving_entity, c.location_entity, c.limit_entity, c.power_entity, c.time_entity, c.speed_entity, c.odometer_entity, c.version_entity, c.update_entity, ...c.extra.map((x) => x.entity)].filter(Boolean); }
  getCardSize() { return 6; }
  forget() { this._battery = this._km = undefined; }
  build() {
    const c = this._config, root = this.shadowRoot, { t } = this.i;
    root.innerHTML = `<style>${STYLE}${ORB_STYLE}${CAR_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t('car'))}</div><div class="w"><span class="num"></span><small>%</small></div><div class="hum"></div></div><div class="far"></div>${orbHtml(esc(c.icon))}</div>
      <div class="scene">${c.picture ? `<img alt="" src="${esc(c.picture)}">` : ''}<div class="road"></div></div><div class="soc"><i></i></div>
      <div class="week"><div class="top"><span>${t('last_7_days')}</span><span class="trip"></span></div><svg viewBox="0 0 300 46" preserveAspectRatio="none"><path class="a"></path><path class="l"></path></svg></div><div class="cells"></div></ha-card>`;
    const card = root.querySelector('ha-card'), img = root.querySelector('img');
    this._plain = !c.picture;
    if (img) img.onerror = () => { this._plain = true; this.render(); };
    card.onclick = (e) => this.more(e.target.closest('[data-e]')?.dataset.e || c.entity);
  }
  async load() {
    const c = this._config, now = Date.now(), get = async (id) => (id ? readings(await dayHistory(this._hass, id, now, SPAN)) : []);
    return Promise.all([get(c.entity), get(c.odometer_entity)]);
  }
  loaded(data) { if (data) [this._battery, this._km] = data; }
  render() {
    const { t, nf, dur } = this.i, c = this._config, S = this._hass.states, now = Date.now(), unit = (id) => S[id]?.attributes.unit_of_measurement ?? '';
    const soc = num(S[c.entity]), range = num(S[c.range_entity]), power = num(S[c.power_entity]), left = hoursLeft(S[c.time_entity]), speed = num(S[c.speed_entity]), limit = num(S[c.limit_entity]), km = num(S[c.odometer_entity]), last = Number.isNaN(km) ? this._km?.at(-1)?.v : km;
    const phase = carPhase(S[c.status_entity]?.state ?? (S[c.driving_entity]?.state === 'on' ? 'driving' : undefined), power), old = oldData(this), read = old || readAt(this), place = S[c.location_entity], first = this._km?.[0]?.v, line = this._battery ? stepPath(this._battery, now - SPAN, now, 300, 46) : '';
    const v = {
      cls: `${phase} ${phase === 'away' ? 'old' : 'on'}${this._plain ? ' plain' : ''}${phase === 'charging' ? ' p-water' : ''}`, color: COLOR[phase] ?? batteryColor(soc), battery: batteryColor(Number.isNaN(soc) ? 100 : soc),
      pill: phase === 'away' ? `${t('offline')} · ${lower(old)}` : [t(`car_${phase}`), ['asleep', 'parked'].includes(phase) && lower(read), phase === 'charging' && power > 0 && `${nf(power, 1)} ${unit(c.power_entity)}`, phase === 'charging' && left > 0 && t('time_left', { time: dur(left * 3600e3) }), phase === 'driving' && speed > 0 && `${nf(speed, 0)} ${unit(c.speed_entity)}`].filter(Boolean).join(' · '),
      num: Number.isNaN(soc) ? '–' : nf(soc, 0), hum: !known(place) ? '' : place.state === 'home' || place.state === 'not_home' ? t(`place_${place.state}`) : place.state, far: Number.isNaN(range) ? '' : `${nf(range, 0)} ${esc(unit(c.range_entity))}<span>${t('range')}</span>`,
      soc: `<i style="width:${Number.isNaN(soc) ? 0 : soc}%"></i>${limit > 0 && limit < 100 ? `<b style="left:${limit}%" title="${t('limit')}"></b>` : ''}`, line,
      trip: last - first >= 1 ? t('driven', { n: `${nf(last - first, 0)} ${unit(c.odometer_entity)}` }) : first === undefined ? '' : t('not_driven'),
      cells: (Number.isNaN(km) ? '' : `<div data-e="${esc(c.odometer_entity)}"><span>${t('odometer')}</span><b>${nf(km, 0)} ${esc(unit(c.odometer_entity))}</b></div>`) + (known(S[c.version_entity]) ? `<div data-e="${esc(c.version_entity)}"><span>${S[c.update_entity]?.state === 'on' ? t('update_ready') : t('software')}</span><b>${esc(S[c.version_entity].state)}</b></div>` : '') + c.extra.filter((x) => known(S[x.entity])).map((x) => { const n = Number(S[x.entity].state); return `<div data-e="${esc(x.entity)}"><span>${esc(x.name)}</span><b>${esc(Number.isNaN(n) ? S[x.entity].state : nf(n, Math.min(3, (S[x.entity].state.split('.')[1] ?? '').length)))} ${esc(unit(x.entity))}</b></div>`; }).join(''),
    };
    const root = this.shadowRoot, shown = this._shown, $ = (q) => root.querySelector(q), card = $('ha-card');
    if (shown.cls !== v.cls) card.className = v.cls;
    if (shown.color !== v.color) card.style.setProperty('--c', v.color);
    if (shown.battery !== v.battery) card.style.setProperty('--b', v.battery);
    if (shown.num !== v.num) card.style.setProperty('--level', `${Number.isNaN(soc) ? 0 : soc}%`);
    for (const [k, q] of [['pill', '.pill'], ['num', '.num'], ['hum', '.hum'], ['trip', '.trip']]) if (shown[k] !== v[k]) $(q).textContent = v[k];
    for (const k of ['far', 'soc', 'cells']) if (shown[k] !== v[k]) $(`.${k}`).innerHTML = v[k];
    if (shown.line !== v.line) { $('.l').setAttribute('d', v.line); $('.a').setAttribute('d', v.line && `${v.line}V46H${v.line.match(/^M([\d.]+)/)[1]}Z`); }
    this._shown = v;
  }
}
