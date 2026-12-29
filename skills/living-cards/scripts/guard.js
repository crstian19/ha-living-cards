// What a previewed page may ask Home Assistant, and what it gets back. Nothing here can change the home.
const EXACT = new Set(['auth', 'auth/current_user', 'auth/sign_path', 'http/config']);
const READS = ['ping', 'supported_features', 'subscribe_', 'unsubscribe_', 'get_', 'frontend/get', 'frontend/subscribe', 'lovelace/', 'config/', 'history/', 'recorder/', 'logger/log_info', 'logger/subscribe', 'render_template', 'repairs/list', 'persistent_notification/subscribe', 'manifest/', 'entity/source', 'energy/', 'brands', 'labs/', 'system_health', 'integration/', 'map/', 'map_tiles/', 'themes', 'sensor/', 'weather/', 'blueprint/list', 'hacs/info', 'hacs/subscribe', 'analytics', 'cloud/status', 'person/list', 'template/', 'plant/get_info'];
const WRITES = new Set(['save', 'delete', 'update', 'create', 'remove', 'set', 'clear', 'import', 'adjust', 'change', 'reload', 'restart', 'install', 'ignore', 'enable', 'disable', 'move', 'add', 'reset', 'refresh', 'download', 'expose', 'start', 'stop', 'run', 'execute', 'end']);
export const allowed = (type) => EXACT.has(type) || (READS.some((r) => type.startsWith(r)) && !type.split(/[/_]/).some((word) => WRITES.has(word)));

const list = (raw) => { const m = JSON.parse(raw); return Array.isArray(m) ? m : [m]; };
export const isCards = (url) => /\/ha-living-cards\.js(\?|$)/.test(url);

// From the page: orders are recorded, unknown requests dropped, reads go on.
export function outgoing(raw, { asked, dashboards, calls, blocked }) {
  const keep = list(raw).filter((m) => {
    if (m.type === 'call_service') { calls.push(`${m.domain}.${m.service} ${JSON.stringify({ ...m.service_data, ...m.target })}`); return false; }
    if (!allowed(m.type || '')) { blocked(m.type); return false; }
    if (m.type === 'lovelace/config' && dashboards[m.url_path || 'lovelace']) asked.set(m.id, { config: dashboards[m.url_path || 'lovelace'] });
    else if (m.type === 'lovelace/resources' || m.type === 'get_panels') asked.set(m.id, { type: m.type });
    return true;
  });
  return keep.length ? JSON.stringify(keep.length > 1 ? keep : keep[0]) : null;
}

// To the page: pending dashboards, the local cards even if they are not installed yet, and made-up states.
export function incoming(raw, { asked, dashboards, live, fakes, faked }) {
  if (!asked.size && !Object.keys(fakes).length) return raw;
  const messages = list(raw);
  for (const m of messages) {
    const ask = m.type === 'result' && asked.get(m.id);
    if (ask) {
      asked.delete(m.id);
      if (ask.config) { m.success = true; m.result = ask.config; delete m.error; }
      else if (ask.type === 'lovelace/resources' && !live && Array.isArray(m.result) && !m.result.some((r) => isCards(r.url))) m.result.push({ id: 'living-preview', type: 'module', url: '/local/ha-living-cards.js?v=preview' });
      else if (ask.type === 'get_panels' && m.result) for (const path of Object.keys(dashboards)) m.result[path] ||= { component_name: 'lovelace', icon: 'mdi:home-heart', title: path, config: { mode: 'storage' }, url_path: path, require_admin: false };
    }
    if (m.type === 'event' && m.event && typeof m.event === 'object') {
      for (const [id, fake] of Object.entries(fakes)) {
        const old = m.event.a?.[id];
        if (old) { m.event.a[id] = { ...old, s: fake.state, a: { ...old.a, ...fake.attributes } }; faked.add(id); }
        if (m.event.c?.[id]) delete m.event.c[id];
      }
    }
  }
  return JSON.stringify(messages.length > 1 ? messages : messages[0]);
}

// cover.x=closed,current_position=0
export function parseState(text) {
  const [head, ...pairs] = text.split(','), m = /^([a-z_]+\.[a-z0-9_]+)=(.*)$/.exec(head);
  if (!m || pairs.some((p) => !p.includes('='))) throw new Error(`"${text}": write it as cover.x=closed,current_position=0`);
  const value = (v) => { try { return JSON.parse(v); } catch { return v; } };
  return [m[1], { state: m[2], attributes: Object.fromEntries(pairs.map((p) => [p.slice(0, p.indexOf('=')), value(p.slice(p.indexOf('=') + 1))])) }];
}
