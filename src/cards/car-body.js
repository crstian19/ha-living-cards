import { ACTION_STYLE, actionsHtml, bindActions, checkActions, renderActions } from '../actions.js';
import { LivingCard, esc } from '../base.js';
import { known, num, oldData, readAt } from '../car.js';
import { BUTTON_STYLE, STYLE } from '../styles.js';

const SPOTS = ['tyre_fl', 'tyre_fr', 'tyre_rl', 'tyre_rr'], GROUPS = [['doors', 'mdi:car-door'], ['windows', 'mdi:car-windshield-outline'], ['trunk', 'mdi:car-back'], ['frunk', 'mdi:car']];
// Some cars tell each door apart and others only that one is open. Null when a missing one could be open.
export function openState(states) {
  const list = states.filter(known), open = list.filter((s) => !['off', 'closed'].includes(s.state)).length; // opening and closing count too
  return open || (list.length && list.length === states.length) ? { open, of: list.length } : null;
}
const PER_BAR = { bar: 1, psi: 14.5038, kPa: 100, hPa: 1000, Pa: 1e5 };
export const tyreRange = (unit) => [2.5, 3.3].map((v) => v * (PER_BAR[unit] ?? 1));
// A summary sensor next to the list opens with any of them, and must not be counted as one more.
function partsOf(list, own, S) {
  const each = Array.isArray(list) && openState(list.map((id) => S[id]));
  return each?.open ? each : openState(own.map((id) => S[id]));
}
export const tyreState = (v, [min, max]) => (Number.isNaN(v) ? 'none' : v < min ? 'low' : v > max ? 'high' : 'fine');
// A lock sensor is `on` when it is not locked; a lock entity says so in words.
export const lockedState = (st) => (!known(st) ? null : st.entity_id?.startsWith('lock.') || st.state.includes('lock') ? st.state === 'locked' : st.state === 'off');

const BODY_STYLE = `
  .photo{display:block;width:100%;max-width:340px;max-height:170px;object-fit:contain;margin:8px auto 14px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.25))} .photo.none{display:none}
  .pill{margin-bottom:12px} .stamp:not(:empty){margin:-4px 0 12px} .parts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px} .part{display:flex;align-items:center;gap:9px;min-width:0;padding:9px 10px;border-radius:14px;background:rgba(127,127,127,.09);--mdc-icon-size:22px} .part ha-icon{flex:none;opacity:.6} .part div{min-width:0} .part span{display:block;font-size:11px;opacity:.75} .part b{font-size:13.5px} .part.open{background:rgba(255,160,0,.2)} .part.open ha-icon{opacity:1;color:rgb(240,140,0);animation:warn 2.4s ease-in-out infinite} @keyframes warn{50%{opacity:.5}}
  .tyres{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-bottom:12px;text-align:center} .tyres:empty{display:none} .p{padding:8px 2px;border-radius:12px;background:rgba(127,127,127,.09);border-bottom:3px solid transparent} .p b{display:block;font-size:15px} .p span{display:block;font-size:10.5px;opacity:.75;white-space:nowrap} .p.fine{border-color:rgb(67,160,71)} .p.low{border-color:rgb(229,57,53);background:rgba(229,57,53,.16)} .p.high{border-color:rgb(251,140,0);background:rgba(251,140,0,.16)}
  .facts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px} .facts:empty{display:none} .facts span{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:12px;font-size:12px;font-weight:600;background:rgba(127,127,127,.12);--mdc-icon-size:17px} .facts .bad{background:rgba(255,160,0,.2)} .stamp{font-size:12px;opacity:.75} .stamp:empty{display:none}
  @media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

export class CarBodyCard extends LivingCard {
  static getStubConfig() { return { tyres: [] }; }
  parse(config) {
    for (const key of ['tyres', 'doors', 'windows']) if (config[key] !== undefined && (!Array.isArray(config[key]) || config[key].length > 4)) throw new Error(`${key} must be a list of up to four entities`);
    const c = { tyres: [], doors: [], windows: [], actions: [], ...config };
    if (c.tyre_range !== undefined && (!Array.isArray(c.tyre_range) || c.tyre_range.length !== 2)) throw new Error('tyre_range must be [lowest, highest]');
    checkActions(c.actions);
    return c;
  }
  watched() { const c = this._config; return [...c.tyres, ...c.doors, ...c.windows, c.doors_entity, c.windows_entity, c.trunk_entity, c.frunk_entity, c.lock_entity, c.sentry_entity, c.status_entity, c.since_entity, c.updated_entity, ...c.actions.map((a) => a.entity)].filter(Boolean); }
  getCardSize() { return 8; }
  build() {
    const c = this._config, root = this.shadowRoot, { t } = this.i;
    root.innerHTML = `<style>${STYLE}${BUTTON_STYLE}${ACTION_STYLE}${BODY_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="stamp"></div>${c.picture ? `<img class="photo" alt="" src="${esc(c.picture)}">` : ''}<div class="parts"></div><div class="tyres"></div><div class="facts"></div>${actionsHtml(c.actions, t)}</ha-card>`;
    bindActions(this, c.actions);
    const img = root.querySelector('.photo');
    if (img) img.onerror = () => img.classList.add('none');
    root.querySelector('ha-card').onclick = (e) => {
      const id = e.target.closest('[data-e]')?.dataset.e || c.lock_entity || c.doors_entity;
      if (id && !e.target.closest('.acts')) this.more(id);
    };
  }
  render() {
    const { t, nf } = this.i, c = this._config, S = this._hass.states, root = this.shadowRoot, $ = (q) => root.querySelector(q);
    const ids = { doors: [...c.doors, c.doors_entity], windows: [...c.windows, c.windows_entity], trunk: [c.trunk_entity], frunk: [c.frunk_entity] };
    const groups = GROUPS.map(([key, icon]) => { const own = ids[key].filter(Boolean); return { key, icon, id: own.find((id) => known(S[id]) && !['off', 'closed'].includes(S[id].state)) ?? own[0], has: own.length > 0, now: partsOf(c[key], own, S) }; }).filter((g) => g.has);
    const locked = lockedState(S[c.lock_entity]), values = c.tyres.map((id) => num(S[id])), tyres = values.map((x, i) => tyreState(x, c.tyre_range ?? tyreRange(S[c.tyres[i]]?.attributes.unit_of_measurement)));
    const issues = [...groups.filter((g) => g.now?.open).map((g) => `${g.key}_open`), tyres.includes('low') && 'tyre_low', tyres.includes('high') && 'tyre_high'].filter(Boolean), seen = groups.some((g) => g.now) || values.some((x) => !Number.isNaN(x));
    const word = (g) => (!g.now ? '–' : g.now.open ? (c[g.key]?.length > 1 ? t('n_open', { n: g.now.open }) : t(`open_${g.key}`)) : t(`closed_${g.key}`));
    const v = {
      pill: issues.length ? `${t(issues[0])}${issues[1] ? ` · ${t(issues[1])}` : ''}${issues.length > 2 ? ` +${issues.length - 2}` : ''}` : t(!seen || groups.some((g) => !g.now) ? 'no_data' : groups.length ? 'all_closed' : 'tyres_fine'), color: issues.length ? '240,140,0' : seen && groups.every((g) => g.now) ? '67,160,71' : '158,158,158', stamp: oldData(this) || readAt(this),
      parts: groups.map((g) => `<div class="part${g.now?.open ? ' open' : ''}" data-e="${esc(g.id)}"><ha-icon icon="${g.icon}"></ha-icon><div><span>${t(g.key)}</span><b>${word(g)}</b></div></div>`).join(''),
      tyres: values.map((x, i) => `<div class="p ${tyres[i]}" data-e="${esc(c.tyres[i])}"><b>${Number.isNaN(x) ? '–' : nf(x, x < 10 ? 2 : 0)}</b><span>${t(SPOTS[i])}</span></div>`).join(''),
      facts: (locked === null ? '' : `<span class="${locked ? '' : 'bad'}"><ha-icon icon="mdi:${locked ? 'lock' : 'lock-open-variant'}"></ha-icon><b>${t(locked ? 'locked' : 'unlocked')}</b></span>`) + (known(S[c.sentry_entity]) ? `<span><ha-icon icon="mdi:cctv"></ha-icon><b>${t(S[c.sentry_entity].state === 'on' ? 'sentry_on' : 'sentry_off')}</b></span>` : ''),
    };
    const old = this._shown;
    if (old.color !== v.color) { $('ha-card').className = seen ? 'on' : 'off'; $('ha-card').style.setProperty('--c', v.color); }
    for (const k of ['pill', 'stamp']) if (old[k] !== v[k]) $(`.${k}`).textContent = v[k];
    for (const k of ['parts', 'tyres', 'facts']) if (old[k] !== v[k]) $(`.${k}`).innerHTML = v[k];
    renderActions(this, c.actions);
    this._shown = v;
  }
}
