import { LivingCard, esc } from '../base.js';
import { bindRange } from '../range.js';
import { COLORS, RANGE_STYLE, STYLE } from '../styles.js';

const SWATCHES = [['warm_white', '255,180,100', { color_temp_kelvin: 2700 }], ['cool_white', '205,225,255', { color_temp_kelvin: 6000 }], ['red', '244,67,54', { hs_color: [4, 95] }], ['green', '76,175,80', { hs_color: [122, 90] }], ['blue', '33,120,243', { hs_color: [214, 95] }], ['purple', '156,60,220', { hs_color: [278, 85] }]];
// Colours close to the ones each scene shows; unknown scenes get a palette derived from their name.
const PALETTES = {
  '2021 Ultimate Grey': ['#f5df4d', '#939597', '#d9dade'], Beatdrop: ['#ff1e56', '#7a00ff', '#00c2ff'], Bedtime: ['#ff8a3d', '#b8431a', '#ffc27a'], Blaze: ['#ff3d00', '#ff9100', '#ffd000'],
  'Blooming Sakura': ['#ff9ec4', '#ffd6e6', '#e0588f'], 'Breath of Fresh Air': ['#7ee0c0', '#c5f5e6', '#5fb8ff'], 'Cocoa Beach': ['#ff9a56', '#ff5e8a', '#ffd38a'], 'Cotton Candy': ['#ff8ad4', '#8fd3ff', '#d9a8ff'],
  'Date Night': ['#c2185b', '#ff5c8a', '#6a1b9a'], 'Go Rogue': ['#00e5a8', '#8a2be2', '#ff2d6f'], Harmony: ['#4fc3f7', '#ba68c8', '#81c784'], 'Hip Hop': ['#ffea00', '#ff00a8', '#00e5ff'], 'Hot Sauce': ['#ff1a00', '#ff6a00', '#b30000'],
  Jungle: ['#1fa34a', '#a4d63a', '#0f6b4f'], Lightscape: ['#ffe0a8', '#a8d8ff', '#ffb27a'], 'Morning Sky': ['#ffb88a', '#8ecbff', '#ffe6b0'], Nightclub: ['#ff00c8', '#3d2bff', '#00d9ff'], 'Northern Lights': ['#1de9a0', '#22b8ff', '#8b4dff'],
  Ocean: ['#006bd6', '#00c6d9', '#0a3fa8'], 'Pop Rocks': ['#ff3da5', '#ffd83d', '#3dd6ff'], Prism: ['#ff4d4d', '#ffd84d', '#4dff88', '#4dc3ff', '#b84dff'], Rain: ['#3a7bd5', '#8fb8de', '#1f4e9c'], 'Relaxing Rhythmic Fire': ['#ff6a1a', '#ffb347', '#c93400'],
  'Scary Night In The Forest': ['#2e7d32', '#6a1b9a', '#ff6f00'], 'Sea Flame': ['#00bfa5', '#ff7043', '#0277bd'], Starlight: ['#e8f0ff', '#9db8ff', '#fff3c9'], 'Stranger Things': ['#d50000', '#ff5252', '#1a237e'], Sundown: ['#ff5f3d', '#ff9f45', '#b03a8c'],
  'Twinkling Midnight Sky': ['#1a2a8f', '#6f86ff', '#e6ebff'], 'Water Cooler': ['#3fd0ff', '#2f80ed', '#b5f0ff'], Waterfall: ['#1fa2ff', '#a6ffcb', '#12d8fa'], moonlight: ['#cfd9ff', '#8fa3e8', '#f3f0dc'],
};
export function paletteOf(effect) {
  if (PALETTES[effect]) return PALETTES[effect];
  let h = 0;
  for (const ch of String(effect)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return [0, 70, 150].map((d) => `hsl(${(h + d) % 360} 85% 60%)`);
}
// Panels as [column, row, up] on a triangular grid; a column is half a side. Without `up`, panels point up when
// column + row is even. The default is a hexagon.
export const DEFAULT_LAYOUT = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]];
export function panelShapes(layout, side = 100, gap = 7) {
  const h = side * Math.sqrt(3) / 2;
  const all = layout.map(([c, r, dir]) => {
    const x = (c * side) / 2, y = r * h, up = dir ?? (c + r) % 2 === 0;
    const p = up ? [[x, y + h], [x + side, y + h], [x + side / 2, y]] : [[x, y], [x + side, y], [x + side / 2, y + h]];
    const cx = x + side / 2, cy = (p[0][1] + p[1][1] + p[2][1]) / 3, k = 1 - (gap * Math.sqrt(3)) / side;
    return p.map(([a, b]) => [cx + (a - cx) * k, cy + (b - cy) * k]);
  });
  const xs = all.flat().map((q) => q[0]), ys = all.flat().map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), f = (n) => Math.round(n * 10) / 10;
  return { w: f(Math.max(...xs) - x0), h: f(Math.max(...ys) - y0), panels: all.map((p) => ({ points: p.map(([a, b]) => `${f(a - x0)},${f(b - y0)}`).join(' '), at: f(((p[0][0] + p[1][0] + p[2][0]) / 3 - x0 + (p[0][1] + p[1][1] + p[2][1]) / 3 - y0) / (Math.max(...xs) - x0 + Math.max(...ys) - y0) * 100) / 100 })) };
}

const NANO_STYLE = `
  ha-card{padding:0 0 16px!important}
  .wall{position:relative;height:196px;overflow:hidden;background:radial-gradient(circle at 50% 45%,#262a35,#14161c 75%);color:#fff;isolation:isolate}
  svg{position:absolute;left:50%;top:56%;width:min(86%,400px);height:62%;transform:translate(-50%,-50%);overflow:visible} polygon{stroke-width:5;stroke-linejoin:round}
  .tall{height:272px} .tall svg{top:58%;width:auto;height:70%;max-width:80%}
  .halo{filter:blur(20px);opacity:0;transition:opacity 1.2s} .on .halo{opacity:var(--halo);animation:halo 6s ease-in-out infinite alternate} @keyframes halo{to{opacity:calc(var(--halo)*.65)}}
  .panel{fill:#343946;stroke:#3f4553;transition:fill 1s,stroke 1s,opacity .6s} .on .panel{opacity:var(--lit);fill:var(--p);stroke:var(--p);animation:flow var(--time) ease-in-out infinite;animation-delay:var(--d)} .on.solid .panel{animation:shimmer 7s ease-in-out infinite;animation-delay:var(--d)} @keyframes shimmer{50%{filter:brightness(.82)}}
  .shine{fill:url(#sh);pointer-events:none;opacity:.35} .on .shine{opacity:1}
  .bar1{position:absolute;left:16px;right:14px;top:14px;display:flex;align-items:flex-start;justify-content:space-between;gap:10px} .bar1 .name{margin-top:7px;font-size:16px;font-weight:600;text-shadow:0 1px 4px rgba(0,0,0,.6)}
  .pill{background:rgba(255,255,255,.16)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  button{all:unset;cursor:pointer;box-sizing:border-box;-webkit-tap-highlight-color:transparent} button:focus-visible{outline:2px solid #64b5f6;outline-offset:2px} button[disabled]{opacity:.35;pointer-events:none}
  .pow{flex:none;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.16)} .on .pow{background:#fff;color:#1b1e26} .pow ha-icon{color:inherit!important}
  .body{padding:12px 20px 0} .lum{display:flex;align-items:center;gap:12px;--mdc-icon-size:20px} .lum b{min-width:46px;text-align:right;font-size:15px} .off .lum{opacity:.55} .lost .lum{opacity:.35;pointer-events:none}
  .fx2{display:flex;gap:8px;overflow-x:auto;margin:10px -20px 0;padding:3px 20px 6px;scrollbar-width:none;overscroll-behavior-x:contain} .fx2::-webkit-scrollbar{display:none}
  .fx2 button{flex:none;width:92px;text-align:center;font-size:11.5px} .fx2 i{display:block;height:40px;border-radius:12px;margin-bottom:4px;background:var(--g);box-shadow:inset 0 0 0 1px rgba(127,127,127,.25)} .fx2 span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.8} .fx2 .sel i{box-shadow:0 0 0 2px var(--card-background-color,#fff),0 0 0 4px #42a5f5} .fx2 .sel span{opacity:1;font-weight:700}
  .sw{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:8px} .sw button{height:30px;border-radius:10px;background:rgb(var(--s));box-shadow:inset 0 0 0 1px rgba(127,127,127,.35)}
  :host{display:block;container-type:inline-size}
  @container (min-width:500px){ha-card{display:grid;grid-template-columns:1.15fr 1fr;padding:0!important} .wall,.tall{height:auto;min-height:253px} .body{min-width:0;align-self:center;padding:14px 20px} .sw{margin-top:12px}}
  @media (prefers-reduced-motion:reduce){.panel,.halo{animation:none!important}}`;
const FAVORITES = ['Northern Lights', 'Sundown', 'Ocean', 'Cotton Candy', 'Nightclub', 'Relaxing Rhythmic Fire', 'Jungle', 'Prism'];

export class NanoleafCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((e) => e.startsWith('light.')) || '' }; }
  parse(config) { return super.parse({ layout: DEFAULT_LAYOUT, favorites: FAVORITES, ...config }); }
  getCardSize() { return 6; }
  forget() { this._drag = false; }
  build() {
    const t = this.i.t, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q), g = panelShapes(c.layout);
    const tri = (cls) => g.panels.map((p, i) => `<polygon class="${cls}" data-i="${i}" points="${p.points}" style="--d:${-p.at * 8}s"></polygon>`).join('');
    root.innerHTML = `<style>${STYLE}${RANGE_STYLE}${NANO_STYLE}</style><style class="kf"></style><ha-card><div class="wall${g.h > g.w * 0.7 ? ' tall' : ''}"><svg viewBox="0 0 ${g.w} ${g.h}" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs><g class="halo">${tri('h')}</g>${tri('panel')}${tri('shine')}</svg>
      <div class="bar1"><div style="min-width:0"><div class="pill"></div><div class="name">${esc(c.name ?? 'Nanoleaf')}</div></div><button class="pow" aria-label="${t('toggle')}"><ha-icon icon="mdi:power"></ha-icon></button></div></div>
      <div class="body"><div class="lum"><ha-icon icon="mdi:brightness-6"></ha-icon><input type="range" min="1" max="100" step="1" aria-label="${t('brightness')}"><b></b></div><div class="fx2"></div><div class="sw">${SWATCHES.map(([n, col], i) => `<button data-i="${i}" title="${t(n)}" aria-label="${t(n)}" style="--s:${col}"></button>`).join('')}</div></div></ha-card>`;
    $('.wall').onclick = () => this.more(c.entity);
    $('ha-card').style.cursor = 'default'; $('.wall').style.cursor = 'pointer';
    $('.pow').onclick = (e) => { e.stopPropagation(); this._call(this._hass.states[c.entity].state === 'on' ? 'turn_off' : 'turn_on'); };
    $('.sw').onclick = (e) => { const b = e.target.closest('button'); if (b) this._call('turn_on', SWATCHES[b.dataset.i][2]); };
    $('.fx2').onclick = (e) => { const b = e.target.closest('button'); if (b) this._call('turn_on', { effect: b.dataset.fx }); };
    const range = $('input');
    bindRange(range, {
      preview: (v) => { this._drag = true; range.style.setProperty('--v', `${v}%`); $('.lum b').textContent = `${v} %`; },
      commit: (v) => { this._drag = false; this._call('turn_on', { brightness_pct: v }); this.render(); },
      reset: () => { this._drag = false; this.render(); },
    });
  }
  _call(service, data) { this.call('light', service, data); }
  render() {
    if (this._drag) return;
    const t = this.i.t, root = this.shadowRoot, $ = (q) => root.querySelector(q), o = this._shown, c = this._config;
    const st = this._hass.states[c.entity], at = st?.attributes || {}, lost = !st || !['on', 'off'].includes(st.state), on = st?.state === 'on';
    // Another app driving the panels shows up as *ExtControl*, temporary scenes as *Dynamic* or *Static*; *Solid* is a plain colour.
    const own = /^\*.*\*$/.test(at.effect || ''), scene = on && at.effect && !own ? at.effect : null, outside = on && own && at.effect !== '*Solid*', plain = on && !scene && !outside;
    const palette = scene ? paletteOf(scene) : outside ? ['#ff8a65', '#ba68c8', '#4fc3f7', '#ffd54f'] : [`rgb(${(at.rgb_color || [255, 214, 150]).join()})`];
    const pct = on ? Math.max(1, Math.round((at.brightness ?? 255) / 2.55)) : 0;
    const key = palette.join();
    if (o.key !== key) {
      const n = palette.length;
      $('.kf').textContent = n > 1 ? `@keyframes flow{${palette.map((p, i) => `${i ? '' : `0%,100%{fill:${p};stroke:${p}}`}${i ? `${Math.round((i / n) * 100)}%{fill:${p};stroke:${p}}` : ''}`).join('')}}` : '';
      root.querySelectorAll('.h,.panel').forEach((e) => { const p = palette[e.dataset.i % n]; e.style.setProperty('--p', p); if (e.classList.contains('h')) e.style.fill = p; });
    }
    const cls = `${lost ? 'lost' : on ? 'on' : 'off'}${plain ? ' solid' : ''}`, card = $('ha-card');
    if (o.cls !== cls) card.className = cls;
    card.style.setProperty('--c', lost ? COLORS.lost : on ? '255,193,7' : COLORS.off); card.style.setProperty('--time', `${palette.length * 4}s`); card.style.setProperty('--lit', 0.45 + pct * 0.0055); card.style.setProperty('--halo', 0.25 + pct * 0.006);
    $('.pill').textContent = lost ? t('offline') : scene ? scene : outside ? t('external') : on ? t('solid') : t('off');
    $('.lum b').textContent = lost ? '–' : `${pct} %`; $('input').value = pct; $('input').style.setProperty('--v', `${pct}%`);
    const list = (at.effect_list || []).join('|');
    if (list && o.list !== list) {
      const all = at.effect_list.filter((x) => !/^\*.*\*$/.test(x)), order = [...c.favorites.filter((x) => all.includes(x)), ...all.filter((x) => !c.favorites.includes(x))];
      $('.fx2').innerHTML = order.map((x) => `<button data-fx="${esc(x)}" title="${esc(x)}" style="--g:linear-gradient(120deg,${paletteOf(x).join()})"><i></i><span>${esc(x)}</span></button>`).join('');
    }
    root.querySelectorAll('.fx2 button').forEach((b) => b.classList.toggle('sel', b.dataset.fx === scene));
    root.querySelectorAll('button').forEach((b) => { b.disabled = lost; });
    this._shown = { key, cls, list: list || o.list };
  }
}
