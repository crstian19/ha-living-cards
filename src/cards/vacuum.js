import { LivingCard, esc } from '../base.js';
import { BUTTON_STYLE, STYLE } from '../styles.js';

const COLOR = { cleaning: '33,150,243', returning: '0,172,193', paused: '214,140,0', error: '229,57,53', docked: '67,160,71', idle: '158,158,158', lost: '219,68,55' };
const FINE = new Set(['none', 'ok', 'off', 'unknown', 'unavailable', '', 'no_error']);

// Rooms are picked first and sent together, so one tap by mistake does not start the robot.
export const cleanOrder = (segments) => (segments.length ? ['send_command', { command: 'app_segment_clean', params: [{ segments, repeat: 1 }] }] : ['start', {}]);
export const pretty = (s) => { const x = String(s).replaceAll('_', ' '); return x[0].toUpperCase() + x.slice(1); };
// Share of life left of a brush or a filter. Below zero it is overdue.
export const lifeOf = (hours, max) => Math.round(Math.min(100, Math.max(0, (hours / max) * 100)));

const ROBOT = '<svg viewBox="0 0 76 76"><g class="robot"><circle class="shell" cx="38" cy="38" r="26"/><path class="bumper" d="M14.5 28A25.5 25.5 0 0 1 61.5 28"/><circle class="turret" cx="38" cy="34" r="8.5"/><circle class="eye" cx="38" cy="34" r="3.5"/><rect class="led" x="35" y="50" width="6" height="3" rx="1.5"/><g class="brush"><path d="M58 20l7-6M58 20l8 3M58 20l1-9"/></g></g></svg>';
const VACUUM_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px} .w small{font-weight:600}
  .bot{position:relative;flex:none;width:92px;height:84px} .bot svg{position:absolute;right:0;top:4px;width:80px;height:80px;overflow:visible} .bot::before{content:'';position:absolute;right:20px;top:-2px;width:40px;height:9px;border-radius:4px;background:#78808f;opacity:0;transition:opacity .6s} .docked .bot::before,.returning .bot::before{opacity:1}
  .shell{fill:#f4f5f7;stroke:#aeb4bf;stroke-width:2} .bumper{fill:none;stroke:#8d95a3;stroke-width:3;stroke-linecap:round} .turret{fill:#dfe2e8;stroke:#aeb4bf;stroke-width:1.5} .eye{fill:#59606e} .led{fill:rgb(var(--c))} .brush{stroke:#59606e;stroke-width:1.6;stroke-linecap:round;transform-origin:58px 20px} .robot{transform-origin:38px 38px}
  .cleaning .robot{animation:roam 7s ease-in-out infinite} .cleaning .eye,.cleaning .turret{animation:scan 1.4s ease-in-out infinite alternate} .cleaning .brush{animation:turn .5s linear infinite} .returning .robot{animation:home 2.4s ease-in-out infinite} .error .robot{animation:stuck .5s ease-in-out infinite} .error .led,.charging .led{animation:blink 1.4s ease-in-out infinite} .lost .bot{filter:grayscale(1);opacity:.5}
  @keyframes roam{0%,100%{transform:translate(0,0) rotate(0)}20%{transform:translate(-14px,3px) rotate(-80deg)}45%{transform:translate(-10px,-5px) rotate(-190deg)}70%{transform:translate(4px,-3px) rotate(-300deg)}90%{transform:translate(3px,2px) rotate(-360deg)}100%{transform:translate(0,0) rotate(-360deg)}} @keyframes turn{to{transform:rotate(360deg)}} @keyframes scan{to{opacity:.55}} @keyframes home{0%{transform:translateY(9px)}70%,100%{transform:translateY(0)}} @keyframes stuck{25%{transform:translateX(-2px)}75%{transform:translateX(2px)}} @keyframes blink{50%{opacity:.3}}
  .warn{display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:9px 12px;border-radius:14px;font-size:12.5px;font-weight:600;background:rgba(230,140,0,.16);--mdc-icon-size:19px} .warn ha-icon{color:rgb(230,140,0);flex:none} .warn:empty,.map:not([src]),.rooms:empty,.sets:empty,.parts:empty{display:none}
  .map{display:block;width:100%;max-height:300px;object-fit:contain;border-radius:14px;margin-bottom:10px;background:rgba(127,127,127,.09)}
  .rooms{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px} .rooms button{flex:1 1 auto;min-width:88px;padding:0 8px;height:40px;font-size:12px;gap:5px;--mdc-icon-size:18px} .rooms span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .btns{display:grid;grid-template-columns:1fr 52px 52px;gap:8px} .go{background:rgba(var(--c),.85)!important;color:#fff} .idle .go,.docked .go{background:rgb(33,150,243)!important}
  .sets{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px;margin-top:8px} .sets label{position:relative;display:block;padding:7px 9px;border-radius:12px;background:rgba(127,127,127,.09);cursor:pointer;min-width:0} .sets span{display:block;font-size:11px;opacity:.7} .sets select{display:block;width:100%;height:19px;line-height:19px;border-radius:4px;background:none;font-size:12.5px;text-overflow:ellipsis;white-space:nowrap;overflow:hidden} .sets option{color:#111;background:#fff}
  .parts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;margin-top:12px} .parts div{min-width:0} .parts p{display:flex;justify-content:space-between;gap:6px;margin:0;font-size:12px;white-space:nowrap} .parts p span{overflow:hidden;text-overflow:ellipsis;opacity:.85} .parts .late b{color:rgb(225,110,0)} .life{height:6px;border-radius:4px;background:rgba(127,127,127,.18);margin-top:4px;overflow:hidden} .life i{display:block;height:100%;border-radius:4px}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important}}`;

export class VacuumCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((e) => e.startsWith('vacuum.')) || '' }; }
  parse(config) {
    for (const key of ['rooms', 'parts', 'settings', 'problems']) if (config[key] !== undefined && !Array.isArray(config[key])) throw new Error(`${key} must be a list`);
    if ((config.rooms || []).some((r) => !Number.isInteger(r.segment))) throw new Error('every room needs a segment number');
    return super.parse({ rooms: [], parts: [], settings: [], problems: [], ...config });
  }
  watched() { const c = this._config; return [c.entity, c.battery_entity, c.map_entity, c.room_entity, c.area_entity, c.time_entity, c.finished_entity, ...c.problems, ...c.settings.map((x) => x.entity), ...c.parts.map((x) => x.entity)].filter(Boolean); }
  getCardSize() { return 8; }
  forget() { this._picked = new Set(); }
  build() {
    const { t } = this.i, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
    root.innerHTML = `<style>${STYLE}${BUTTON_STYLE}${VACUUM_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t('vacuum'))}</div><div class="w"><span class="num"></span><small>% ${t('battery')}</small></div><div class="hum"></div></div><div class="bot">${ROBOT}</div></div>
      <div class="warn"></div><img class="map" alt="${t('map')}"><div class="rooms">${c.rooms.map((r) => `<button data-r="${r.segment}" aria-pressed="false">${r.icon ? `<ha-icon icon="${esc(r.icon)}"></ha-icon>` : ''}<span>${esc(r.name)}</span></button>`).join('')}</div>
      <div class="btns"><button class="go"><ha-icon></ha-icon><span></span></button><button data-s="return_to_base" aria-label="${t('go_home')}" title="${t('go_home')}"><ha-icon icon="mdi:home-import-outline"></ha-icon></button><button data-s="locate" aria-label="${t('locate')}" title="${t('locate')}"><ha-icon icon="mdi:map-marker-radius"></ha-icon></button></div>
      <div class="sets"></div><div class="parts"></div></ha-card>`;
    $('ha-card').onclick = (e) => this.more(e.target.closest('[data-e]')?.dataset.e || (e.target.closest('.map') ? c.map_entity : c.entity));
    $('.map').onerror = (e) => e.target.removeAttribute('src');
    $('.rooms').onclick = (e) => { e.stopPropagation(); const r = Number(e.target.closest('button')?.dataset.r); if (Number.isNaN(r)) return; if (!this._picked.delete(r)) this._picked.add(r); this.render(); };
    $('.btns').onclick = (e) => {
      e.stopPropagation();
      const b = e.target.closest('button'), state = this._hass.states[c.entity]?.state;
      if (!b) return;
      if (b.dataset.s) this.call('vacuum', b.dataset.s);
      else if (['cleaning', 'returning'].includes(state)) this.call('vacuum', 'pause');
      else { this.call('vacuum', ...cleanOrder(['paused', 'error'].includes(state) ? [] : [...this._picked])); this._picked.clear(); this.render(); }
    };
    $('.sets').onclick = (e) => e.stopPropagation();
    $('.sets').onchange = (e) => {
      const id = e.target.dataset.id, value = e.target.value;
      const sent = id ? this._hass.callService('select', 'select_option', { option: value }, { entity_id: id }) : this.call('vacuum', 'set_fan_speed', { fan_speed: value });
      // A rejected order leaves the list on a value the robot does not have.
      sent?.catch?.(() => { this._shown.sets = null; this.render(); });
    };
  }
  _option(x) { const id = `opt_${x}`, s = this.i.t(id); return s === id ? pretty(x) : s; }
  _problem(id) {
    const st = this._hass.states[id];
    if (!st || FINE.has(st.state)) return '';
    if (id.startsWith('binary_sensor.')) return st.attributes.friendly_name || id;
    const key = `err_${st.state}`, s = this.i.t(key);
    return s === key ? this._hass.formatEntityState?.(st) ?? pretty(st.state) : s;
  }
  render() {
    const { t, nf, when } = this.i, c = this._config, S = this._hass.states, st = S[c.entity], now = Date.now(), num = (id) => parseFloat(S[id]?.state);
    const phase = !st || ['unavailable', 'unknown'].includes(st.state) ? 'lost' : COLOR[st.state] ? st.state : 'idle', busy = phase === 'cleaning' || phase === 'returning', ready = phase === 'docked' || phase === 'idle';
    const battery = c.battery_entity ? num(c.battery_entity) : parseFloat(st?.attributes.battery_level), area = num(c.area_entity), time = num(c.time_entity), ended = Date.parse(S[c.finished_entity]?.state), room = S[c.room_entity]?.state;
    const inside = c.rooms.find((r) => r.room === room)?.name ?? room, work = [area > 0 && `${nf(area, area < 10 ? 1 : 0)} m²`, time > 0 && `${nf(time, 0)} min`].filter(Boolean), charging = phase === 'docked' && battery < 100;
    const picked = ready ? c.rooms.filter((r) => this._picked.has(r.segment)) : [], life = (x) => num(x.entity);
    const [icon, label] = busy ? ['mdi:pause', t('pause')] : phase === 'paused' || phase === 'error' ? ['mdi:play', t('resume')] : ['mdi:play', picked.length === 1 ? t('clean_one', { room: picked[0].name }) : picked.length ? t('clean_rooms', { n: picked.length }) : t('clean_all')];
    const set = (id, name, list, value) => `<label><span>${esc(name)}</span><select data-id="${esc(id)}"${phase === 'lost' ? ' disabled' : ''}>${list.includes(value) ? '' : '<option value="" selected disabled>–</option>'}${list.map((x) => `<option value="${esc(x)}"${x === value ? ' selected' : ''}>${esc(this._option(x))}</option>`).join('')}</select></label>`;
    const speeds = st?.attributes.fan_speed_list || [];
    const v = {
      cls: `${phase} ${phase === 'lost' ? 'lost' : phase === 'idle' ? 'off' : 'on'}${charging ? ' charging' : ''}`, text: phase === 'cleaning' && inside && !['unknown', 'unavailable'].includes(room) ? `${t('vac_cleaning')} · ${inside}` : t(phase === 'lost' ? 'offline' : charging ? 'vac_charging' : `vac_${phase}`),
      num: Number.isNaN(battery) || phase === 'lost' ? '–' : nf(battery, 0), hum: busy ? work.join(' · ') : [Number.isNaN(ended) ? '' : t('last_clean', { time: when(ended, now) }), ...work].filter(Boolean).join(' · '),
      warn: phase === 'lost' ? '' : c.problems.map((id) => [id, this._problem(id)]).filter(([, x]) => x).slice(0, 1).map(([id, x]) => `<ha-icon icon="mdi:alert"></ha-icon><span data-e="${esc(id)}">${esc(x)}</span>`).join(''),
      map: S[c.map_entity]?.attributes.entity_picture ? `${S[c.map_entity].attributes.entity_picture}&state=${encodeURIComponent(S[c.map_entity].state)}` : '', icon, label, picked: picked.map((r) => r.segment).join(),
      sets: (speeds.length ? set('', t('suction'), speeds, st.attributes.fan_speed) : '') + c.settings.filter((x) => S[x.entity]?.attributes.options).map((x) => set(x.entity, x.name ?? S[x.entity].attributes.friendly_name ?? x.entity, S[x.entity].attributes.options, S[x.entity].state)).join(''),
      parts: c.parts.filter((x) => !Number.isNaN(life(x))).map((x) => { const h = life(x), p = lifeOf(h, x.max ?? 200); return `<div data-e="${esc(x.entity)}"${h <= 0 ? ' class="late"' : ''}><p><span>${esc(x.name)}</span><b>${h > 0 ? `${nf(h, 0)} h` : t(x.clean ? 'part_clean' : 'part_replace')}</b></p><div class="life"><i style="width:${p}%;background:rgb(${p <= 10 ? '229,57,53' : p <= 25 ? '251,140,0' : '67,160,71'})"></i></div></div>`; }).join(''),
    };
    const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q);
    if (old.cls !== v.cls) { $('ha-card').className = v.cls; $('ha-card').style.setProperty('--c', COLOR[phase]); root.querySelectorAll('.btns button').forEach((b) => { b.disabled = phase === 'lost'; }); root.querySelectorAll('.rooms button').forEach((b) => { b.disabled = !ready; }); }
    for (const [k, q] of [['text', '.pill'], ['num', '.num'], ['hum', '.hum'], ['label', '.go span']]) if (old[k] !== v[k]) $(q).textContent = v[k];
    if (old.icon !== v.icon) $('.go ha-icon').setAttribute('icon', v.icon);
    if (old.map !== v.map) { if (v.map) $('.map').src = v.map; else $('.map').removeAttribute('src'); }
    if (old.picked !== v.picked) root.querySelectorAll('.rooms button').forEach((b) => { const on = picked.some((r) => String(r.segment) === b.dataset.r); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
    for (const k of ['warn', 'sets', 'parts']) if (old[k] !== v[k]) $(`.${k}`).innerHTML = v[k];
    this._shown = v;
  }
}
