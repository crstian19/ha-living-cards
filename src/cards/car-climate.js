import { ACTION_STYLE, actionsHtml, askFirst, bindActions, checkActions, renderActions } from '../actions.js';
import { LivingCard, esc } from '../base.js';
import { known, num, oldData, readAt } from '../car.js';
import { BUTTON_STYLE, ORB_STYLE, STYLE, orbHtml } from '../styles.js';
import { stepTarget } from './heating.js';

// What the car does to reach the target, from the two temperatures.
export const airMode = (on, inside, target) => (!on ? 'off' : Number.isNaN(inside) || Number.isNaN(target) || Math.abs(target - inside) < 1 ? 'keep' : target > inside ? 'heat' : 'cool');
const COLOR = { off: '158,158,158', keep: '67,160,71', heat: '255,112,67', cool: '33,150,243' };
const CLIMATE_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px} .hum:empty{display:none} .off .w{opacity:.8} .on .orb ha-icon{animation:turn 2.4s linear infinite;transform-origin:50% 50%}
  .ctl{display:grid;grid-template-columns:1fr 104px;gap:8px;margin-bottom:8px} .set{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;border-radius:14px;background:rgba(127,127,127,.12);text-align:center} .set button{background:none;height:48px} .set b{font-size:17px} .set span{display:block;font-size:11px;opacity:.7} .ctl>button{height:48px} .apply{grid-column:1/-1;height:48px;background:rgb(230,120,0);color:#fff} [hidden]{display:none!important}
  .word .num{font-size:.75em} .sets .ro{min-width:0;padding:7px 9px;border-radius:12px;background:rgba(127,127,127,.09);cursor:pointer} .sets .ro b{display:block;height:19px;line-height:19px;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .save{margin-bottom:8px;width:100%;height:auto;min-height:48px;padding:8px 12px;box-sizing:border-box;text-align:center} .sets{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px;margin-bottom:8px} .sets:empty{display:none} .sets label{display:block;min-width:0;padding:7px 9px;border-radius:12px;background:rgba(127,127,127,.09);cursor:pointer} .sets span{display:block;font-size:11px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .sets select{display:block;width:100%;height:19px;line-height:19px;border-radius:4px;background:none;font-size:12.5px} .sets option{color:#111;background:#fff}
  @media (prefers-reduced-motion:reduce){.orb ha-icon{animation:none!important}}`;

export class CarClimateCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((e) => e.startsWith('climate.')) || '' }; }
  parse(config) {
    if (config.settings !== undefined && !Array.isArray(config.settings)) throw new Error('settings must be a list');
    return super.parse({ settings: [], ...config, actions: checkActions(config.actions ?? []) });
  }
  watched() { const c = this._config; return [c.entity, c.inside_entity, c.outside_entity, c.running_entity, c.status_entity, c.since_entity, c.updated_entity, ...c.settings.map((x) => x.entity), ...c.actions.map((a) => a.entity)].filter(Boolean); }
  getCardSize() { return 6; }
  forget() { this._target = this._pick = undefined; clearTimeout(this._wait); }
  disconnectedCallback() { super.disconnectedCallback(); this.forget(); if (this.i) this.render(); }
  build() {
    const { t } = this.i, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
    root.innerHTML = `<style>${STYLE}${ORB_STYLE}${BUTTON_STYLE}${ACTION_STYLE}${CLIMATE_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t('car_climate'))}</div><div class="w"><span class="num"></span><small></small></div><div class="hum"></div></div>${orbHtml('mdi:fan')}</div>
      <div class="ctl"><div class="set"><button class="less" aria-label="${t('lower')}"><ha-icon icon="mdi:minus"></ha-icon></button><div><span>${t('target')}</span><b></b></div><button class="more" aria-label="${t('raise')}"><ha-icon icon="mdi:plus"></ha-icon></button></div><button class="pow" data-ask="${t('confirm')}"><ha-icon icon="mdi:power"></ha-icon><span></span></button><button class="apply" hidden></button></div>
      <div class="sets"></div><button class="save apply" hidden></button>${actionsHtml(c.actions, t)}</ha-card>`;
    $('ha-card').onclick = (e) => { if (!e.target.closest('.ctl,.sets,.save,.acts')) this.more(c.entity); const id = e.target.closest('.sets [data-e]')?.dataset.e; if (id) this.more(id); };
    $('.less').onclick = () => this._step(-1);
    $('.more').onclick = () => this._step(1);
    $('.ctl .apply').onclick = () => { const temperature = this._target; if (temperature === undefined) return; this._target = undefined; this.render(); this.call('climate', 'set_temperature', { temperature }); };
    askFirst($('.pow'), () => { const st = this._hass.states[c.entity]; this.call('climate', 'set_hvac_mode', { hvac_mode: this._on() ? 'off' : (st.attributes.hvac_modes || []).find((m) => m !== 'off') ?? 'heat_cool' }); });
    bindActions(this, c.actions);
    // Choosing only proposes: the car can be asleep far away, so the button below sends it.
    $('.sets').onchange = (e) => { const { id } = e.target.dataset; this._pick = { ...this._pick, [id]: { option: e.target.value, text: `${e.target.previousElementSibling.textContent}: ${e.target.selectedOptions[0].textContent}` } }; this._later(); this.render(); };
    $('.save').onclick = () => { const picks = Object.entries(this._pick ?? {}); this._pick = undefined; this.render(); for (const [id, p] of picks) this._hass.callService('select', 'select_option', { option: p.option }, { entity_id: id }); };
  }
  // The car integration forgets the state when the car sleeps; `running_entity` can still know it.
  _on() { const S = this._hass.states, c = this._config; return known(S[c.entity]) ? S[c.entity].state !== 'off' : !oldData(this) && S[c.running_entity]?.state === 'on'; }
  _step(delta) {
    const at = this._hass.states[this._config.entity]?.attributes || {}, from = this._target ?? at.temperature ?? 21;
    this._target = stepTarget(from, delta, at.min_temp ?? 15, at.max_temp ?? 28, at.target_temp_step || 0.5);
    this._later();
    this.render();
  }
  _later() { clearTimeout(this._wait); this._wait = setTimeout(() => { this.forget(); this.render(); }, 15000); }
  render() {
    const { t, nf } = this.i, c = this._config, S = this._hass.states, st = S[c.entity], at = st?.attributes || {}, unit = S[c.inside_entity]?.attributes.unit_of_measurement ?? this._hass.config?.unit_system?.temperature ?? '°C';
    const inside = known(S[c.inside_entity]) ? num(S[c.inside_entity]) : parseFloat(at.current_temperature), outside = num(S[c.outside_entity]), target = parseFloat(this._target ?? at.temperature), on = this._on(), mode = airMode(on, inside, target), gone = !st || st.state === 'unavailable';
    const option = (x) => { const id = `opt_${String(x).toLowerCase()}`, s = t(id); return s === id ? x : s; };
    // Not every car tells its inside temperature: then the big text says what the climate does.
    const blind = Number.isNaN(inside), stamp = oldData(this) || (blind ? readAt(this) : '');
    const v = {
      mode, pill: stamp || t(`air_${mode}`), word: blind, num: blind ? (on || known(st) || known(S[c.running_entity]) ? t(on ? 'air_keep' : 'air_off') : '–') : nf(inside, 1), unit: blind ? '' : unit, hum: Number.isNaN(outside) ? '' : t('outside', { n: `${nf(outside, 1)} ${unit}` }), target: Number.isNaN(target) ? '–' : `${nf(target, 1)}°`, power: t(on ? 'turn_off' : 'turn_on'), gone, save: this._pick ? `${Object.values(this._pick).map((p) => p.text).join(', ')} · ${t('confirm')}` : '', apply: this._target === undefined ? '' : t('set_to', { n: `${nf(this._target, 1)}°` }),
      sets: c.settings.filter((x) => S[x.entity]).map((x) => { const s = S[x.entity]; if (!s.attributes.options || !x.entity.includes('select.')) return `<div class="ro" data-e="${esc(x.entity)}"><span>${esc(x.name ?? s.attributes.friendly_name ?? x.entity)}</span><b>${known(s) ? esc(option(s.state)) : '–'}</b></div>`; const list = s.attributes.options, chosen = this._pick?.[x.entity]?.option ?? s.state; return `<label><span>${esc(x.name ?? s.attributes.friendly_name ?? x.entity)}</span><select data-id="${esc(x.entity)}"${s.state === 'unavailable' ? ' disabled' : ''}>${list.includes(chosen) ? '' : '<option value="" selected disabled>–</option>'}${list.map((o) => `<option value="${esc(o)}"${o === chosen ? ' selected' : ''}>${esc(option(o))}</option>`).join('')}</select></label>`; }).join(''),
    };
    const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q), card = $('ha-card');
    if (old.mode !== mode) { card.className = on ? 'on' : 'off'; card.style.setProperty('--c', COLOR[mode]); }
    for (const [k, q] of [['pill', '.pill'], ['num', '.num'], ['unit', '.w small'], ['hum', '.hum'], ['target', '.set b'], ['power', '.pow span']]) if (old[k] !== v[k]) $(q).textContent = v[k];
    if (old.word !== v.word) $('.w').classList.toggle('word', v.word);
    if (old.apply !== v.apply) { $('.ctl .apply').hidden = !v.apply; $('.ctl .apply').textContent = v.apply; }
    if (old.save !== v.save) { $('.save').hidden = !v.save; $('.save').textContent = v.save; }
    if (old.gone !== gone) root.querySelectorAll('.ctl button').forEach((b) => { b.disabled = gone; });
    if (old.sets !== v.sets) $('.sets').innerHTML = v.sets;
    renderActions(this, c.actions);
    this._shown = v;
  }
}
