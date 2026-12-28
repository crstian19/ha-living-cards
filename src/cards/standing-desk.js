import { LivingCard, esc } from '../base.js';
import { COLORS, STYLE } from '../styles.js';

// The desk reports 0 % at min_height and 100 % at max_height.
export function deskPosition(cm, min, max) {
  return Math.round(((Math.min(max, Math.max(min, cm)) - min) / (max - min)) * 100);
}

const DESK_STYLE = `
  .pic{position:relative;flex:none;width:126px;height:98px;overflow:hidden} .floor{position:absolute;left:4px;right:4px;bottom:2px;height:3px;border-radius:2px;background:rgba(127,127,127,.4)}
  .leg{position:absolute;bottom:5px;width:7px;height:var(--h);border-radius:2px;transition:height .35s linear;background:linear-gradient(90deg,#8e99a8,#c4ccd6)} .leg::after{content:'';position:absolute;left:-9px;bottom:0;width:25px;height:4px;border-radius:2px;background:#7b8694}
  .table{position:absolute;left:8px;right:8px;bottom:calc(var(--h) + 5px);height:6px;border-radius:3px;background:rgb(var(--c));transition:bottom .35s linear}
  .screen{position:absolute;left:50%;bottom:calc(var(--h) + 17px);width:46px;height:27px;margin-left:-23px;border-radius:4px;box-sizing:border-box;border:3px solid #4a5563;background:linear-gradient(135deg,#7fd3ff,#5a7bff);transition:bottom .35s linear} .stand{position:absolute;left:50%;bottom:calc(var(--h) + 11px);width:16px;height:6px;margin-left:-8px;background:#4a5563;transition:bottom .35s linear}
  .btns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px} .pre{grid-template-columns:1fr 1fr;margin-bottom:12px}
  button{all:unset;cursor:pointer;height:46px;display:flex;align-items:center;justify-content:center;gap:6px;border-radius:14px;font-size:13px;font-weight:600;background:rgba(127,127,127,.12);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:pan-y;-webkit-tap-highlight-color:transparent} button:focus-visible{outline:2px solid rgb(var(--c))} button.sel,button.held{background:rgba(var(--c),.85);color:#fff} button small{font-weight:400;opacity:.8} button[disabled]{opacity:.35;pointer-events:none}
  .lost .pic{filter:grayscale(1);opacity:.45}`;

export class StandingDeskCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((e) => e.startsWith('cover.')) || '', height_entity: '', min_height: 62, max_height: 127 }; }
  parse(config) {
    if (config.entity === undefined || config.height_entity === undefined || !(config.max_height > config.min_height)) throw new Error('entity, height_entity, min_height and max_height are required');
    return { presets: [], standing_from: 95, ...config };
  }
  watched() { const c = this._config; return [c.entity, c.height_entity, c.sitting_entity, c.standing_entity]; }
  getCardSize() { return 5; }
  forget() { this._release(); }
  disconnectedCallback() { super.disconnectedCallback(); this._release(); clearTimeout(this._still); }
  build() {
    const t = this.i.t, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
    this._cells = null;
    root.innerHTML = `<style>${STYLE}${DESK_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t('desk'))}</div><div class="w"><span class="num"></span><small>cm</small></div></div><div class="pic"><div class="floor"></div><div class="leg" style="left:28px"></div><div class="leg" style="right:28px"></div><div class="stand"></div><div class="screen"></div><div class="table"></div></div></div>
      <div class="btns"><button data-h="close_cover" aria-label="${t('hold_lower')}"><ha-icon icon="mdi:arrow-down"></ha-icon></button><button class="stop" aria-label="${t('stop')}"><ha-icon icon="mdi:stop"></ha-icon></button><button data-h="open_cover" aria-label="${t('hold_raise')}"><ha-icon icon="mdi:arrow-up"></ha-icon></button></div>
      <div class="btns pre">${c.presets.map((p, i) => `<button data-p="${i}">${esc(p.name)} <small>${this.i.nf(p.height, p.height % 1 ? 1 : 0)}</small></button>`).join('')}</div><div class="cells"></div></ha-card>`;
    $('ha-card').onclick = () => this.more(c.entity);
    root.querySelectorAll('.btns').forEach((x) => { x.onclick = (e) => e.stopPropagation(); });
    $('.stop').onclick = () => this._call('stop_cover');
    root.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => this._call('set_cover_position', { position: deskPosition(c.presets[b.dataset.p].height, c.min_height, c.max_height) }); });
    // Moves only while held. The short delay lets a scroll that starts on the button pass without moving the desk.
    root.querySelectorAll('[data-h]').forEach((b) => {
      b.onpointerdown = (e) => { if (e.button) return; this._release(); b.setPointerCapture(e.pointerId); this._hold = setTimeout(() => { this._moving = b; b.classList.add('held'); this._call(b.dataset.h); }, 250); };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => this._release();
      b.oncontextmenu = (e) => e.preventDefault();
    });
  }
  _release() { clearTimeout(this._hold); if (!this._moving) return; this._moving.classList.remove('held'); this._moving = null; this._call('stop_cover'); }
  _call(service, data) { this.call('cover', service, data); }
  // The desk has no reliable "moving" state: it moves while the height keeps changing.
  changed(old) {
    const id = this._config.height_entity, from = parseFloat(old[id]?.state), to = parseFloat(this._hass.states[id]?.state);
    if (Number.isNaN(from) || Number.isNaN(to) || from === to) return;
    this._dir = to > from ? 'going_up' : 'going_down';
    clearTimeout(this._still);
    this._still = setTimeout(() => { this._dir = null; this.render(); }, 1500);
  }
  render() {
    const t = this.i.t, c = this._config, S = this._hass.states, st = S[c.entity], cm = parseFloat(S[c.height_entity]?.state), lost = !st || st.state === 'unavailable' || st.state === 'unknown' || Number.isNaN(cm), $ = (q) => this.shadowRoot.querySelector(q);
    const near = c.presets.findIndex((p) => Math.abs(p.height - cm) <= 2), up = cm >= c.standing_from;
    $('ha-card').className = lost ? 'lost' : 'on'; $('ha-card').style.setProperty('--c', lost ? COLORS.lost : up ? '0,150,136' : '92,107,192');
    $('ha-card').style.setProperty('--h', `${Math.round(18 + ((Math.min(c.max_height, Math.max(c.min_height, cm || c.min_height)) - c.min_height) / (c.max_height - c.min_height)) * 34)}px`);
    $('.pill').textContent = lost ? t('offline') : (this._dir && t(this._dir)) || (up ? t('standing') : t('sitting'));
    $('.num').textContent = Number.isNaN(cm) ? '–' : this.i.nf(cm, 1);
    this.shadowRoot.querySelectorAll('[data-p]').forEach((b, i) => b.classList.toggle('sel', !lost && i === near));
    this.shadowRoot.querySelectorAll('button').forEach((b) => { b.disabled = lost; });
    const cell = (k, e) => { const v = parseFloat(S[e]?.state); return e ? `<div><span>${k}</span><b>${Number.isNaN(v) ? '–' : v * 60 < 1 ? '0 min' : this.i.dur(v * 3600e3)}</b></div>` : ''; };
    const cells = cell(t('sitting_today'), c.sitting_entity) + cell(t('standing_today'), c.standing_entity);
    if (this._cells !== cells) { this._cells = cells; $('.cells').innerHTML = cells; }
  }
}
