import { REFRESH_MS } from './history.js';
import { localeKey, translator } from './i18n.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Life cycle shared by every card. A card provides build() (static HTML, once per config or language) and render()
// (updates in place, so animations do not restart). Optional: load() and loaded() for history, watched() for the
// entities that trigger a render, reload() for changes that need fresh history, forget() to drop state on a new config.
export class LivingCard extends (globalThis.HTMLElement || class {}) {
  setConfig(config) {
    this._config = this.parse(config);
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.forget();
    this.i = null;
    if (this._hass) this.hass = this._hass;
  }
  parse(config) {
    if (config.entity === undefined) throw new Error('entity is required');
    return { ...config };
  }
  set hass(hass) {
    const key = localeKey(this._config, hass);
    let old = this._hass?.states;
    this._hass = hass;
    if (this.i?.key !== key) {
      this.i = translator(key, hass.config?.currency);
      this._shown = {};
      this._last = 0;
      old = undefined;
      this.build();
    }
    if (old) this.changed(old);
    if (this.load && (!this._last || this.reload(old))) this._refresh();
    if (!old || this.watched().some((e) => old[e] !== hass.states[e])) this.render();
  }
  connectedCallback() {
    if (!this.load) return;
    clearInterval(this._timer);
    this._timer = setInterval(() => this._refresh(), REFRESH_MS);
    if (this.i && Date.now() - this._last > REFRESH_MS) this._refresh();
  }
  disconnectedCallback() { clearInterval(this._timer); }
  async _refresh() {
    if (!this.i) return;
    const seq = (this._seq = (this._seq || 0) + 1);
    this._last = Date.now();
    let data;
    try { data = await this.load(); } catch (err) { console.warn(`${this.localName}: history request failed`, err); }
    // A newer request or config makes this answer stale.
    if (seq !== this._seq || !this.i) return;
    this.loaded(data);
    this.render();
  }
  watched() { return [this._config.entity]; }
  reload() { return false; }
  changed() {}
  forget() {}
  getGridOptions() { return { columns: 12, rows: 'auto' }; }
  call(domain, service, data = {}) { return this._hass.callService(domain, service, data, { entity_id: this._config.entity }); }
  more(entityId) { this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } })); }
}
