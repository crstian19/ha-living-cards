import { LivingCard, esc } from '../base.js';
import { dayPeriods, livePeriods } from '../history.js';
import { ORB_STYLE, STYLE } from '../styles.js';

const COLOR = { printing: '126,87,194', preparing: '255,152,0', paused: '214,140,0', done: '67,160,71', failed: '229,57,53', idle: '158,158,158', lost: '219,68,55' };

// Every integration has its own names for the steps of a print.
export function printerPhase(status) {
  const s = String(status ?? '').toLowerCase();
  if (!s || /^(unavailable|offline|disconnected)$/.test(s)) return 'lost';
  if (/pause|pausing/.test(s)) return 'paused';
  if (/error|fail|stopp|cancel/.test(s)) return 'failed';
  if (/^(print_)?completed?$|finish|success|^done/.test(s)) return 'done';
  if (/^(printing|running|exposing|print_started|printing_recovery|resuming|lifting|dropping)$/.test(s)) return 'printing';
  if (/heat|level|homing|prepar|slicing|load|feeding|check|init|completed|testing|transfer/.test(s)) return 'preparing';
  return 'idle';
}

const BOAT = '<path d="M11 47c2 9 5 16 9 20h34c5-4 9-12 11-22l-13 3H13Z"/><path d="M27 31h20v18H27Zm5 5v7h10v-7Z" fill-rule="evenodd"/><path d="M24 26h26v5H24Z"/><path d="M38 17h7v9h-7Z"/>';
const PRINTER_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .hum:empty{display:none} .main>div:first-child{min-width:0} .state{font-size:1.7em;font-weight:700;line-height:1.3} .idle .state{opacity:.45} .bar i{background:rgb(${COLOR.printing})!important}
  .orb svg{position:absolute;inset:0;width:100%;height:100%} .ghost{fill:rgba(127,127,127,.18)} .solid{fill:rgb(var(--c));clip-path:inset(var(--cut) 0 0 0);transition:clip-path 1.5s} .bed{stroke:rgba(127,127,127,.7);stroke-width:2.5;stroke-linecap:round}
  .head{transform:translateY(var(--at));transition:transform 1.5s} .nozzle{fill:#78808f} .tip{fill:#ffb74d;opacity:0} .printing .tip{opacity:1} .printing .nozzle-x{animation:pass 2.2s ease-in-out infinite} .preparing .nozzle-x{animation:pass 6s ease-in-out infinite} @keyframes pass{0%,100%{transform:translateX(-17px)}50%{transform:translateX(17px)}}
  .orb.empty .solid,.orb.empty .ghost{opacity:.6}
  .cam{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:14px;margin-bottom:12px;background:rgba(127,127,127,.12)} .cam:not([src]){display:none}
  @media (prefers-reduced-motion:reduce){.nozzle-x{animation:none!important}}`;

export class PrinterCard extends LivingCard {
  static getStubConfig(hass) { const id = Object.keys(hass.states).find((e) => /^sensor\..*(print_status|print_stage|current_stage)$/.test(e)) || ''; return { status_entity: id }; }
  parse(config) {
    if (config.status_entity === undefined) throw new Error('status_entity is required');
    return { ...config };
  }
  watched() { const c = this._config; return [c.status_entity, c.progress_entity, c.remaining_entity, c.nozzle_entity, c.bed_entity, c.layer_entity, c.layers_entity, c.file_entity, c.camera_entity].filter(Boolean); }
  reload(old) { const e = this._config.status_entity; return old && old[e]?.state !== this._hass.states[e]?.state; }
  getCardSize() { return 4; }
  forget() { this._periods = undefined; }
  build() {
    const c = this._config, root = this.shadowRoot;
    root.innerHTML = `<style>${STYLE}${ORB_STYLE}${PRINTER_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? this.i.t('printer'))}</div><div class="state"></div><div class="hum"></div></div>
      <div class="orb"><svg class="ghost" viewBox="0 0 76 76">${BOAT}</svg><svg class="solid" viewBox="0 0 76 76">${BOAT}</svg><svg viewBox="0 0 76 76"><path class="bed" d="M14 69h48"/><g class="head"><g class="nozzle-x"><path class="nozzle" d="M33-12h10v6l-3 4h-4l-3-4Z"/><circle class="tip" cx="38" cy="-1" r="1.8"/></g></g></svg></div></div>
      <img class="cam" alt=""><div class="strip"></div><div class="cells"></div></ha-card>`;
    root.querySelector('ha-card').onclick = (e) => this.more(e.target.closest('[data-e]')?.dataset.e || (e.target.closest('.cam') ? c.camera_entity : c.status_entity));
    root.querySelector('.cam').onerror = (e) => e.target.removeAttribute('src');
  }
  load() { return dayPeriods(this._hass, this._config.status_entity, (s) => ['printing', 'preparing', 'paused'].includes(printerPhase(s))); }
  loaded(periods) { this._periods = periods ?? this._periods; }
  render() {
    const { t, nf, dur, when, strip } = this.i, c = this._config, S = this._hass.states, now = Date.now(), num = (id) => parseFloat(S[id]?.state), known = (id) => { const s = S[id]?.state; return s && !['unknown', 'unavailable', 'none', ''].includes(s) ? s : ''; };
    const phase = printerPhase(S[c.status_entity]?.state), busy = ['printing', 'preparing', 'paused'].includes(phase), progress = num(c.progress_entity), p = phase === 'done' ? 100 : busy && !Number.isNaN(progress) ? Math.min(100, Math.max(0, progress)) : 0;
    const left = num(c.remaining_entity) * ({ s: 1 / 60, h: 60, d: 1440 }[S[c.remaining_entity]?.attributes.unit_of_measurement] ?? 1), periods = livePeriods(this._periods, busy, Date.parse(S[c.status_entity]?.last_changed), now), last = periods[periods.length - 1];
    const temp = (key, id) => { const v = num(id); return id && S[id] ? `<div data-e="${esc(id)}"><span>${t(key)}</span><b>${Number.isNaN(v) ? '–' : `${nf(v, 0)} ${esc(S[id].attributes.unit_of_measurement ?? '°C')}`}</b></div>` : ''; };
    const layer = num(c.layer_entity), layers = num(c.layers_entity);
    const v = {
      phase, text: phase === 'idle' && last ? `${t('last_used')} ${when(last.b, now)}` : `${t(phase === 'lost' ? 'offline' : `printer_${phase}`)}${phase === 'printing' && left > 0 ? ` · ${t('time_left', { time: dur(left * 60e3) })}` : ''}`,
      state: phase === 'lost' ? '–' : busy && !Number.isNaN(progress) ? `${nf(p, 0)} %` : t(phase === 'idle' ? 'printer_ready' : `printer_${phase}`), hum: busy || phase === 'done' ? known(c.file_entity) : '',
      cut: `${((67 - 50 * (p / 100)) / 76) * 100}%`, at: `${phase === 'printing' || phase === 'paused' ? 67 - 50 * (p / 100) : phase === 'preparing' ? 60 : 14}px`,
      cam: busy && S[c.camera_entity]?.attributes.entity_picture ? `${S[c.camera_entity].attributes.entity_picture}&t=${Math.floor(now / 10e3)}` : '',
      strip: strip(periods, now, this._periods ? t('printing_for') : null), cells: phase === 'lost' ? '' : temp('nozzle', c.nozzle_entity) + temp('bed', c.bed_entity) + (busy && layers > 0 ? `<div data-e="${esc(c.layer_entity)}"><span>${t('layer')}</span><b>${nf(layer || 0, 0)}/${nf(layers, 0)}</b></div>` : ''),
    };
    const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q), card = $('ha-card');
    if (old.phase !== phase) { card.className = `${phase} ${phase === 'lost' ? 'lost' : phase === 'idle' ? 'off' : 'on'}`; card.style.setProperty('--c', COLOR[phase]); }
    if (old.cut !== v.cut) card.style.setProperty('--cut', v.cut);
    if (old.at !== v.at) card.style.setProperty('--at', v.at);
    for (const [k, q] of [['text', '.pill'], ['state', '.state'], ['hum', '.hum']]) if (old[k] !== v[k]) $(q).textContent = v[k];
    if (old.cam !== v.cam) { if (v.cam) $('.cam').src = v.cam; else $('.cam').removeAttribute('src'); }
    for (const k of ['strip', 'cells']) if (old[k] !== v[k]) $(`.${k}`).innerHTML = v[k];
    this._shown = v;
  }
}
