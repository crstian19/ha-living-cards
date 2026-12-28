import { LivingCard, esc } from '../base.js';
import { bindRange } from '../range.js';
import { COLORS, RANGE_STYLE, STYLE } from '../styles.js';

// Translation key for the state of a blind.
export function blindText(state, position) {
  if (state === 'opening') return 'going_up';
  if (state === 'closing') return 'going_down';
  if (position <= 0) return 'blind_closed';
  return position >= 100 ? 'blind_open' : position >= 70 ? 'blind_mostly_open' : position <= 30 ? 'blind_mostly_closed' : 'blind_half';
}

const BLIND_STYLE = `
  .window{position:relative;flex:none;width:112px;height:92px;border-radius:10px;overflow:hidden;border:4px solid rgba(140,150,165,.55);box-sizing:border-box;background:linear-gradient(#4fb3f0,#bfe6fb);transition:background 2s;isolation:isolate}
  .night .window{background:linear-gradient(#101a3a,#33426f)}
  .astro{position:absolute;right:14px;bottom:12px;width:22px;height:22px;border-radius:50%;background:#ffca28;box-shadow:0 0 14px 4px rgba(255,202,40,.6)} .night .astro{background:#e6ebf5;box-shadow:0 0 10px 2px rgba(220,230,255,.35)}
  .pane{position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1.5px;background:rgba(140,150,165,.55)}
  .slats{position:absolute;left:0;right:0;top:0;height:var(--down);transition:height 2.5s ease-in-out;background:repeating-linear-gradient(#eceff3 0 7px,#c3c9d2 7px 9px);box-shadow:0 2px 5px rgba(0,0,0,.35);border-bottom:3px solid #9aa3b0;box-sizing:border-box} .down0 .slats{border-bottom-width:0}
  .night .slats{background:repeating-linear-gradient(#b9c0cc 0 7px,#959daa 7px 9px)}
  .moving .slats{animation:rattle .35s linear infinite} @keyframes rattle{50%{transform:translateY(1px)}}
  .btns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  button{all:unset;cursor:pointer;height:46px;display:flex;align-items:center;justify-content:center;border-radius:14px;background:rgba(127,127,127,.12);-webkit-tap-highlight-color:transparent} button:focus-visible{outline:2px solid rgb(var(--c))} button:active{background:rgba(var(--c),.35)} button[disabled]{opacity:.35;cursor:default;pointer-events:none}
  .lost .window,.lost input{filter:grayscale(1);opacity:.4} .lost input{pointer-events:none}
  @media (prefers-reduced-motion:reduce){.slats{animation:none!important;transition:none}}`;

export class BlindCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((e) => e.startsWith('cover.')) || '' }; }
  watched() { return [this._config.entity, 'sun.sun']; }
  getCardSize() { return 4; }
  forget() { this._drag = false; this._pending = undefined; clearTimeout(this._wait); }
  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this._wait); this._pending = undefined; }
  build() {
    const t = this.i.t, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
    root.innerHTML = `<style>${STYLE}${RANGE_STYLE}${BLIND_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? t('blind'))}</div><div class="w"><span class="num"></span><small>%</small></div></div><div class="window"><div class="astro"></div><div class="pane"></div><div class="slats"></div></div></div>
      <input type="range" min="0" max="100" step="1" aria-label="${t('position')}"><div class="btns"><button data-s="open_cover" aria-label="${t('raise')}"><ha-icon icon="mdi:arrow-up"></ha-icon></button><button data-s="stop_cover" aria-label="${t('stop')}"><ha-icon icon="mdi:stop"></ha-icon></button><button data-s="close_cover" aria-label="${t('lower')}"><ha-icon icon="mdi:arrow-down"></ha-icon></button></div></ha-card>`;
    $('ha-card').onclick = () => this.more(c.entity);
    $('.btns').onclick = (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (b) { this._pending = undefined; this._call(b.dataset.s); } };
    const range = $('input');
    bindRange(range, {
      preview: (v) => { this._drag = true; range.style.setProperty('--v', `${v}%`); $('.num').textContent = v; },
      commit: (v) => { this._drag = false; this._pending = v; this._call('set_cover_position', { position: v }); clearTimeout(this._wait); this._wait = setTimeout(() => { this._pending = undefined; this.render(); }, 30000); this.render(); },
      reset: () => { this._drag = false; this.render(); },
    });
  }
  _call(service, data) { this.call('cover', service, data); }
  render() {
    if (this._drag) return;
    const t = this.i.t, st = this._hass.states[this._config.entity], lost = !st || st.state === 'unavailable' || st.state === 'unknown';
    const known = st?.attributes.current_position, pos = known ?? (st?.state === 'closed' ? 0 : 100);
    if (this._pending !== undefined && Math.abs(pos - this._pending) <= 3) this._pending = undefined;
    const moving = !lost && (st.state === 'opening' || st.state === 'closing'), night = this._hass.states['sun.sun']?.state === 'below_horizon';
    const v = { cls: `${lost ? 'lost' : 'on'}${night ? ' night' : ''}${moving ? ' moving' : ''}${pos >= 100 ? ' down0' : ''}`, text: lost ? t('offline') : this._pending !== undefined && !moving ? t('moving_to', { n: this._pending }) : t(blindText(st.state, pos)), num: lost ? '–' : String(Math.round(pos)), pos: this._pending ?? pos, down: `${100 - pos}%` };
    const root = this.shadowRoot, o = this._shown, $ = (q) => root.querySelector(q);
    if (o.cls !== v.cls) { $('ha-card').className = v.cls; $('ha-card').style.setProperty('--c', lost ? COLORS.lost : night ? '121,134,203' : '33,150,243'); root.querySelectorAll('button,input').forEach((x) => { x.disabled = lost; }); }
    if (o.text !== v.text) $('.pill').textContent = v.text;
    $('.num').textContent = v.num;
    $('input').value = v.pos;
    $('input').style.setProperty('--v', `${v.pos}%`);
    if (o.down !== v.down) $('.slats').style.setProperty('--down', v.down);
    this._shown = v;
  }
}
