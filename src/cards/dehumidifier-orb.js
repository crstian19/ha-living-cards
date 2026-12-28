import { LivingCard, } from '../base.js';
import { COLORS, ORB_STYLE, orbHtml } from '../styles.js';

// The water level is the humidity of the room.
export function dehumidifierPhase({ state, tank, watts, clothes, threshold = 100 }) {
  if (state === undefined || state === 'unavailable' || state === 'unknown') return 'lost';
  if (tank === 'on') return 'full';
  if (state !== 'on') return 'off';
  if (watts < threshold) return 'idle';
  return clothes === 'on' ? 'clothes' : 'dry';
}

const STYLE = `
  :host{display:block;pointer-events:none} .root{position:relative;--c:158,158,158;--level:0%}
  .glow{position:absolute;width:320px;height:320px;left:50%;top:50%;margin:-160px;border-radius:50%;background:radial-gradient(circle,rgba(var(--c),.3),transparent 68%);opacity:0;transition:opacity 1s}
  .on .glow{opacity:1;animation:breathe 4s ease-in-out infinite} .p-full .glow{opacity:.8}
  .p-dry .water,.p-clothes .water,.p-idle .water,.p-full .water{opacity:1;animation:turn 5s linear infinite} .p-idle .water{animation-duration:13s}
  .p-dry ha-icon{animation:shake 1s ease-in-out infinite} .p-clothes ha-icon{animation:sway 2.4s ease-in-out infinite;transform-origin:50% 12%}
  .p-dry .orb::after,.p-clothes .orb::after{content:'';position:absolute;inset:4px;border-radius:50%;border:3px solid transparent;border-top-color:rgba(var(--c),.95);border-bottom-color:rgba(var(--c),.4);animation:turn 1.6s linear infinite}
  .p-full .orb{box-shadow:inset 0 0 0 2px rgba(var(--c),.8)} .p-full ha-icon{color:var(--primary-text-color);opacity:1;animation:alert 2.4s ease-in-out infinite}
  @keyframes sway{0%,100%{transform:rotate(-13deg)}50%{transform:rotate(13deg)}}
  @keyframes alert{0%,60%,100%{transform:rotate(0)}66%,78%,90%{transform:rotate(-10deg)}72%,84%{transform:rotate(10deg)}}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important}}`;

export class DehumidifierOrb extends LivingCard {
  static getStubConfig() { return { entity: '' }; }
  watched() { const c = this._config; return [c.entity, c.tank_entity, c.power_entity, c.clothes_entity]; }
  getCardSize() { return 1; }
  build() { this._key = null; this.shadowRoot.innerHTML = `<style>${ORB_STYLE}${STYLE}</style><div class="root"><div class="glow"></div>${orbHtml('mdi:air-humidifier')}</div>`; }
  render() {
    const c = this._config, S = this._hass.states, ent = S[c.entity], root = this.shadowRoot;
    const phase = dehumidifierPhase({ state: ent?.state, tank: S[c.tank_entity]?.state, watts: parseFloat(S[c.power_entity]?.state), clothes: S[c.clothes_entity]?.state, threshold: c.threshold });
    const hum = parseFloat(ent?.attributes.current_humidity), level = phase === 'off' || phase === 'lost' ? 0 : phase === 'full' ? 88 : Math.min(75, Math.max(20, hum || 50));
    const icon = phase === 'clothes' ? 'mdi:tshirt-crew' : phase === 'full' ? 'mdi:cup-water' : c.icon || 'mdi:air-humidifier';
    const el = root.querySelector('.root'), key = `${phase}|${level}|${icon}`;
    if (this._key === key) return;
    this._key = key;
    el.className = `root p-${phase}${['dry', 'clothes', 'idle'].includes(phase) ? ' on' : ''}`;
    el.style.setProperty('--c', COLORS[phase]);
    el.style.setProperty('--level', `${level}%`);
    root.querySelector('ha-icon').setAttribute('icon', icon);
  }
}
