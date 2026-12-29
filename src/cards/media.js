import { LivingCard, esc } from '../base.js';
import { dayPeriods, livePeriods } from '../history.js';
import { bindRange } from '../range.js';
import { BUTTON_STYLE, RANGE_STYLE, STYLE } from '../styles.js';

const CAN = { pause: 1, volume: 4, previous: 16, next: 32, on: 128, off: 256, play: 16384 };
const COLOR = { music: '30,185,84', projector: '92,107,220', tv: '0,150,190' };
const AWAKE = ['on', 'idle', 'playing', 'paused', 'buffering'];

// off, lost, idle, paused or playing. A projector or a TV leaves the network when it is switched off, so for them
// `unavailable` means off.
export function mediaPhase(state, kind) {
  if (state === 'playing' || state === 'buffering') return 'playing';
  if (state === 'paused') return 'paused';
  if (state === 'on' || state === 'idle') return 'idle';
  return kind === 'music' && (state === undefined || state === 'unavailable') ? 'lost' : 'off';
}

const ART = {
  projector: '<svg viewBox="0 0 96 76"><path class="beam" d="M40 40L0 8V72Z"/><rect class="case" x="38" y="28" width="50" height="26" rx="7"/><circle class="lens" cx="45" cy="41" r="8"/><circle class="glass" cx="45" cy="41" r="4.5"/><path class="vent" d="M62 36h18M62 41h18M62 46h18"/><path class="feet" d="M48 54v4M78 54v4"/></svg>',
  tv: '<svg viewBox="0 0 96 76"><rect class="case" x="6" y="8" width="84" height="52" rx="5"/><rect class="screen" x="10" y="12" width="76" height="44" rx="2"/><path class="feet" d="M34 66h28M48 60v6"/></svg>',
  music: '<div class="disc"><img alt=""><i></i></div><div class="eq"><i></i><i></i><i></i><i></i></div>',
};

const MEDIA_STYLE = `
  .main>div:first-child{min-width:0} .hum{font-size:12px;opacity:.75;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .hum:empty{display:none} .state{font-size:1.5em;font-weight:700;line-height:1.25;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical} .off .state{opacity:.45} .bar i{background:rgb(var(--k))!important}
  .art{position:relative;flex:none;width:96px;height:76px} .kind-music .art{width:76px} .art svg{width:100%;height:100%;overflow:visible}
  .case{fill:#78808f} .off .case{fill:#a3a8b2} .lens{fill:#3a4150} .glass{fill:#6b7385;transition:fill .8s} .on .glass{fill:#fff7d1} .vent{fill:none;stroke:rgba(255,255,255,.35);stroke-width:2;stroke-linecap:round} .feet{fill:none;stroke:#5d6472;stroke-width:4;stroke-linecap:round}
  .beam{fill:rgba(255,226,120,.75);opacity:0;transition:opacity 1s} .on .beam{opacity:.4} .playing .beam{animation:film 2.6s ease-in-out infinite} @keyframes film{0%,100%{opacity:.55;fill:rgba(255,226,120,.8)}25%{opacity:.8;fill:rgba(140,190,255,.8)}50%{opacity:.5;fill:rgba(255,170,150,.8)}75%{opacity:.75;fill:rgba(170,240,190,.8)}}
  .screen{fill:#20242e} .on .screen{fill:#3f6fb5} .playing .screen{animation:screen 5s ease-in-out infinite} @keyframes screen{0%,100%{fill:#3f6fb5}33%{fill:#a85b8f}66%{fill:#4a9a78}}
  .disc{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:repeating-radial-gradient(circle,#23262d 0 3px,#30343d 3px 4px)} .disc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover} .disc img:not([src]){display:none} .disc i{position:absolute;inset:0;margin:auto;width:14px;height:14px;border-radius:50%;background:var(--ha-card-background,var(--card-background-color,#fff));box-shadow:0 0 0 5px rgba(var(--k),.8)} .playing .disc{animation:turn 8s linear infinite} .off .disc,.lost .disc{opacity:.45} @keyframes turn{to{transform:rotate(360deg)}}
  .eq{position:absolute;right:-4px;bottom:0;display:none;align-items:flex-end;gap:2px;height:20px;padding:3px 4px;border-radius:7px;background:rgb(var(--k))} .playing .eq{display:flex} .eq i{width:3px;height:100%;border-radius:2px;background:#fff;transform-origin:50% 100%;animation:eq .9s ease-in-out infinite alternate} .eq i:nth-child(2){animation-delay:-.5s} .eq i:nth-child(3){animation-delay:-.2s} .eq i:nth-child(4){animation-delay:-.7s} @keyframes eq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}
  .volume{display:flex;align-items:center;gap:12px;margin-bottom:10px;--mdc-icon-size:20px} .volume b{font-size:13px;width:44px;text-align:right;white-space:nowrap} .volume input{flex:1;min-width:0}
  .btns{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px} [hidden]{display:none!important}
  @media (prefers-reduced-motion:reduce){.disc,.eq i,.beam,.screen{animation:none!important}}`;

export class MediaCard extends LivingCard {
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((e) => e.startsWith('media_player.')) || '' }; }
  parse(config) {
    if (config.kind !== undefined && !COLOR[config.kind]) throw new Error(`kind must be one of ${Object.keys(COLOR).join(', ')}`);
    return super.parse(config);
  }
  reload(old) { const e = this._config.entity; return old && old[e]?.state !== this._hass.states[e]?.state; }
  getCardSize() { return 4; }
  forget() { this._periods = undefined; this._drag = false; }
  build() {
    const { t } = this.i, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
    this._kind = c.kind ?? (this._hass.states[c.entity]?.attributes.device_class === 'tv' ? 'tv' : 'music');
    const button = (k, icon, label) => `<button data-k="${k}" aria-label="${label}" title="${label}"><ha-icon icon="${icon}"></ha-icon></button>`;
    root.innerHTML = `<style>${STYLE}${RANGE_STYLE}${BUTTON_STYLE}${MEDIA_STYLE}</style><ha-card style="--k:${COLOR[this._kind]}"><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? this._hass.states[c.entity]?.attributes.friendly_name ?? t(this._kind))}</div><div class="state"></div><div class="hum"></div></div><div class="art">${ART[this._kind]}</div></div>
      <div class="volume"><ha-icon icon="mdi:volume-high"></ha-icon><input type="range" min="0" max="100" step="1" aria-label="${t('volume')}"><b></b></div><div class="strip"></div>
      <div class="btns">${button('power', 'mdi:power', t('toggle'))}${button('previous', 'mdi:skip-previous', t('previous'))}${button('play', 'mdi:play', t('play_pause'))}${button('next', 'mdi:skip-next', t('next'))}</div></ha-card>`;
    $('ha-card').onclick = () => this.more(c.entity);
    const img = $('img');
    if (img) img.onerror = () => img.removeAttribute('src');
    $('.btns').onclick = (e) => {
      e.stopPropagation();
      const k = e.target.closest('button')?.dataset.k;
      if (k) this.call('media_player', { power: AWAKE.includes(this._hass.states[c.entity]?.state) ? 'turn_off' : 'turn_on', previous: 'media_previous_track', next: 'media_next_track', play: mediaPhase(this._hass.states[c.entity]?.state, this._kind) === 'playing' ? 'media_pause' : 'media_play' }[k]);
    };
    bindRange($('input'), {
      preview: (v) => { this._drag = true; this._volume(v); },
      commit: (v) => { this._drag = false; this.call('media_player', 'volume_set', { volume_level: v / 100 }); },
      reset: () => { this._drag = false; this.render(); },
    });
  }
  _inUse(state) { return this._kind === 'music' ? state === 'playing' : AWAKE.includes(state); }
  load() { return dayPeriods(this._hass, this._config.entity, (s) => this._inUse(s)); }
  loaded(periods) { this._periods = periods ?? this._periods; }
  _volume(v) { const root = this.shadowRoot; root.querySelector('input').value = v; root.querySelector('input').style.setProperty('--v', `${v}%`); root.querySelector('.volume b').textContent = `${v} %`; }
  render() {
    const { t, when, hm, dur, strip } = this.i, st = this._hass.states[this._config.entity], a = st?.attributes || {}, now = Date.now(), music = this._kind === 'music', phase = mediaPhase(st?.state, this._kind);
    const awake = !['off', 'lost'].includes(phase), active = phase === 'playing' || phase === 'paused', on = music ? active : awake, can = (x) => awake && !!(a.supported_features & CAN[x]);
    const changed = Date.parse(st?.last_changed), used = this._inUse(st?.state), periods = livePeriods(this._periods, used, changed, now), last = periods[periods.length - 1], start = used ? last.a : changed;
    const title = a.media_title || (music ? '' : a.app_name) || '';
    const text = phase === 'lost' ? t('offline') : !on ? (last ? `${t('last_used')} ${when(last.b, now)}` : t(music ? 'idle' : 'off')) : `${t(phase === 'idle' ? 'on' : phase)}${phase === 'paused' ? '' : ` · ${t('since', { time: hm(start) })} (${dur(now - start)})`}`;
    const v = {
      cls: `kind-${this._kind} ${phase === 'lost' ? 'lost' : on ? 'on' : 'off'}${phase === 'playing' ? ' playing' : ''}`, text, state: phase === 'lost' ? '–' : on ? title || t('on') : t(music ? 'nothing_playing' : 'off'),
      hum: on ? [a.media_artist || a.media_series_title, a.media_title && !music ? a.app_name : music ? a.source : ''].filter(Boolean).join(' · ') : '', picture: music && active ? a.entity_picture || '' : '',
      strip: strip(periods, now, this._periods ? t(music ? 'playing_for' : 'on_for') : null), icon: phase === 'playing' ? 'mdi:pause' : 'mdi:play',
      buttons: { power: awake ? can('off') : phase === 'off' && !!st && st.state !== 'unavailable' && !!(a.supported_features & CAN.on), previous: on && can('previous'), play: on && can(phase === 'playing' ? 'pause' : 'play'), next: on && can('next') }, volume: on && can('volume') && typeof a.volume_level === 'number',
    };
    const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q);
    if (old.cls !== v.cls) { $('ha-card').className = v.cls; $('ha-card').style.setProperty('--c', phase === 'lost' ? '219,68,55' : on ? COLOR[this._kind] : '158,158,158'); }
    for (const [k, q] of [['text', '.pill'], ['state', '.state'], ['hum', '.hum']]) if (old[k] !== v[k]) $(q).textContent = v[k];
    if (old.strip !== v.strip) $('.strip').innerHTML = v.strip;
    if (music && old.picture !== v.picture) { if (v.picture) $('img').src = v.picture; else $('img').removeAttribute('src'); }
    if (old.icon !== v.icon) $('[data-k=play] ha-icon').setAttribute('icon', v.icon);
    for (const [k, show] of Object.entries(v.buttons)) $(`[data-k=${k}]`).hidden = !show;
    $('.btns').hidden = !Object.values(v.buttons).some(Boolean);
    $('.volume').hidden = !v.volume;
    if (v.volume && !this._drag) this._volume(Math.round(a.volume_level * 100));
    this._shown = v;
  }
}
