import { LivingCard, esc } from '../base.js';

export const batteryColor = (level) => (level <= 20 ? '229,57,53' : level <= 30 ? '251,140,0' : level <= 50 ? '192,176,20' : '67,160,71');
export function sortBatteries(list, below) {
  const known = list.filter((x) => !Number.isNaN(x.level) && (below === undefined || x.level <= below)).sort((a, b) => a.level - b.level);
  return below === undefined ? [...known, ...list.filter((x) => Number.isNaN(x.level))] : known;
}

const STYLE = `
  ha-card{padding:16px;color:var(--primary-text-color)} .head{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:14px;font-weight:500}
  .pill{padding:4px 11px;border-radius:20px;font-size:12px;font-weight:600;background:rgba(var(--p),.18);white-space:nowrap}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin-top:12px} .grid:empty{display:none}
  .b{display:flex;align-items:center;gap:10px;min-width:0;padding:8px;border-radius:14px;background:rgba(127,127,127,.09);cursor:pointer}
  .cell{position:relative;flex:none;width:26px;height:42px;margin-top:4px} .cell::before{content:'';position:absolute;top:-4px;left:8px;width:10px;height:4px;border-radius:2px 2px 0 0;background:rgba(var(--c),.8)}
  .in{position:absolute;inset:0;border-radius:7px;overflow:hidden;isolation:isolate;box-shadow:inset 0 0 0 2px rgba(var(--c),.8);background:rgba(var(--c),.1)}
  .liq{position:absolute;left:-75%;width:250%;height:160%;top:calc(100% - var(--l));border-radius:42%;background:rgba(var(--c),.75);animation:turn 9s linear infinite}
  .low .cell{animation:pulse 2s ease-in-out infinite}
  .t{min-width:0} .t div{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .t b{font-size:16px;line-height:1.2} .t span{font-size:10.5px;opacity:.65;margin-left:5px}
  @keyframes turn{to{transform:rotate(360deg)}} @keyframes pulse{50%{opacity:.45}}
  @media (prefers-reduced-motion:reduce){*,*::before{animation:none!important}}`;

export class BatteryCard extends LivingCard {
  static getStubConfig(hass) {
    const found = Object.values(hass.states).filter((s) => s.attributes.device_class === 'battery' && s.entity_id.startsWith('sensor.')).slice(0, 6);
    return { entities: found.map((s) => ({ entity: s.entity_id, name: s.attributes.friendly_name })) };
  }
  parse(config) {
    if (!Array.isArray(config.entities)) throw new Error('entities is required');
    return { ...config };
  }
  watched() { return this._config.entities.map((e) => e.entity); }
  getCardSize() { return 4; }
  build() { this._key = null; }
  render() {
    const t = this.i.t, c = this._config, all = c.entities.map((e) => ({ ...e, level: parseFloat(this._hass.states[e.entity]?.state) }));
    const key = JSON.stringify(all.map((x) => x.level));
    if (key === this._key) return;
    this._key = key;
    const list = sortBatteries(all, c.only_below), low = all.filter((x) => x.level <= 30).length;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card style="--p:${low ? '251,140,0' : '67,160,71'}"><div class="head"><span>${esc(c.title ?? t('batteries'))}</span><span class="pill">${low ? t('batteries_low', { n: low }) : t('batteries_ok')}</span></div>
      <div class="grid">${list.map((x) => { const no = Number.isNaN(x.level); return `<div class="b${x.level <= 20 ? ' low' : ''}" data-e="${esc(x.entity)}" title="${esc(x.name ?? x.entity)}" style="--c:${no ? '158,158,158' : batteryColor(x.level)};--l:${no ? 0 : Math.max(8, x.level)}%"><div class="cell"><div class="in">${no ? '' : '<div class="liq"></div>'}</div></div><div class="t"><div>${esc(x.name ?? x.entity)}</div><b>${no ? '–' : `${Math.round(x.level)} %`}</b>${x.type ? `<span>${esc(x.type)}</span>` : ''}</div></div>`; }).join('')}</div></ha-card>`;
    this.shadowRoot.querySelectorAll('.b').forEach((x) => { x.onclick = () => this.more(x.dataset.e); });
  }
}
