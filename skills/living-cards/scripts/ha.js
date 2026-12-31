#!/usr/bin/env bun
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { audit } from './audit.js';
import { incoming, isCards, outgoing, parseState } from './guard.js';
import { suggest } from './suggest.js';

const HELP = `Living Cards in a real Home Assistant.

  ha.js check                     connection, permissions and what is installed
  ha.js find [TYPE]               cards that fit the devices of this home, with their config
  ha.js pull                      copy every dashboard to now/ and list its views
  ha.js cards [TYPE]              living cards in use, with the state and age of their entities
  ha.js preview DASHBOARD/VIEW... open the dashboards with the local cards and the edits in new/
       --width 360,1280  --theme light,dark
       --state ENTITY=STATE[,ATTRIBUTE=VALUE]   show it as if the device were like this
       --tap CSS                                click it and print the order it would send
       --live                                   what is installed now, without local changes
  ha.js apply                     register the cards and save the dashboards in new/
       --www DIR                  copy the file to this config/www folder first
       --create TITLE             make the dashboard in new/ that does not exist yet
       --dry-run                  same options as the real one, changes nothing
  ha.js restore STAMP [--force]   put back the dashboards that an apply replaced, remove the one it made

preview never changes anything: orders to devices are printed, not sent.
Address and token: HASS_SERVER and HASS_TOKEN, or the same two lines in ~/.living-cards/env`;

const HOME = process.env.LIVING_CARDS_HOME || path.join(os.homedir(), '.living-cards');
const BUNDLE = 'ha-living-cards.js';
const DIST = path.resolve(import.meta.dirname, '../../../dist', BUNDLE);
class Stop extends Error {}
const stop = (text) => { throw new Stop(text); };
const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return stop(`${path.basename(path.dirname(file))}/${path.basename(file)} is not valid JSON: ${e.message}`); } };
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x);
const digest = (data) => createHash('sha256').update(data).digest('hex');

function settings() {
  const file = path.join(HOME, 'env'), env = { ...process.env };
  if (fs.existsSync(file)) for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = /^\s*(?:export\s+)?(HASS_SERVER|HASS_TOKEN)=(["']?)(.*?)\2\s*$/.exec(line);
    if (m) env[m[1]] ||= m[3];
  }
  if (!env.HASS_SERVER || !env.HASS_TOKEN) stop(`HASS_SERVER and HASS_TOKEN are missing. Put them in the environment or in ${file}`);
  const server = new URL(env.HASS_SERVER).origin;
  // One folder per home, private: dashboards say a lot about who lives there.
  const work = path.join(HOME, new URL(server).host.replace(/[^\w.-]/g, '_'));
  for (const d of ['now', 'new', 'backups', 'shots']) fs.mkdirSync(path.join(work, d), { recursive: true, mode: 0o700 });
  return { server, token: env.HASS_TOKEN, work };
}

async function connect({ server, token }) {
  const ws = new WebSocket(`${server.replace(/^http/, 'ws')}/api/websocket`), waiting = new Map();
  let id = 0, fail;
  const lost = new Promise((_, reject) => { fail = reject; });
  lost.catch(() => {});
  await Promise.race([lost, new Promise((ready) => {
    ws.onclose = ws.onerror = () => fail(new Stop(`No connection with Home Assistant at ${server}. If a backup was printed above, run the same command again or restore it.`));
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
      else if (m.type === 'auth_invalid') { ws.onclose = null; ws.close(); fail(new Stop('Home Assistant rejected the token')); }
      else if (m.type === 'auth_ok') ready();
      else if (m.type === 'result') { waiting.get(m.id)?.(m); waiting.delete(m.id); }
    };
  })]);
  const api = async (type, data = {}) => {
    const n = ++id, answer = new Promise((ok) => waiting.set(n, ok));
    ws.send(JSON.stringify({ id: n, type, ...data }));
    const m = await Promise.race([answer, lost]);
    if (!m.success) throw Object.assign(new Stop(`${type}: ${m.error?.message || m.error?.code}`), { code: m.error?.code });
    return m.result;
  };
  api.close = () => { ws.onclose = null; ws.close(); };
  // The main dashboard is called "lovelace" or has no name, depending on the version. Null: it does not exist
  // or Home Assistant generates it, so there is nothing to edit.
  api.dashboard = async (name) => {
    for (const data of name === 'lovelace' ? [{ url_path: name }, {}] : [{ url_path: name }]) {
      try {
        const config = await api('lovelace/config', data);
        return config.strategy ? null : { key: data, config };
      } catch (e) { if (e.code !== 'config_not_found') throw e; }
    }
    return null;
  };
  api.resource = async () => {
    const found = (await api('lovelace/resources')).filter((r) => isCards(r.url));
    if (found.length > 1) stop(`the cards are registered ${found.length} times (${found.map((r) => r.url).join(', ')}). Remove the extra ones in Settings → Dashboards → Resources.`);
    return found[0];
  };
  return api;
}

const pending = (work) => Object.fromEntries(fs.readdirSync(path.join(work, 'new')).filter((f) => f.endsWith('.json')).sort().map((f) => [f.slice(0, -5), readJson(path.join(work, 'new', f))]));
const views = (config) => (config.views || []).map((v, i) => ({ path: String(v.path || i), view: v }));
export function* living(x) {
  if (!x || typeof x !== 'object') return;
  if (String(x.type || '').startsWith('custom:living-')) yield x;
  for (const y of Object.values(x)) yield* living(y);
}
export const entitiesOf = (x) => [...new Set(typeof x === 'string' ? (/^[a-z_]+\.[a-z0-9_]+$/.test(x) ? [x] : []) : x && typeof x === 'object' ? Object.values(x).flatMap(entitiesOf) : [])];
// HACS served its cards from /hacsfiles. The Marketplace that replaced it in 2026.11 uses /local/community.
const fromStore = (url = '') => /^\/(hacsfiles|local\/community)\//.test(url);
const served = async (server) => { const r = await fetch(`${server}/local/${BUNDLE}?t=${Date.now()}`); return r.ok ? digest(Buffer.from(await r.arrayBuffer())) : null; };
// Entities of the living cards that Home Assistant does not know, leaving out the ones the old dashboard already had.
const missing = (states, config, old) => {
  const known = new Set([...states.map((s) => s.entity_id), ...[...living(old)].flatMap(entitiesOf)]);
  return [...new Set([...living(config)].flatMap(entitiesOf))].filter((e) => !known.has(e));
};
const localBundle = () => (fs.existsSync(DIST) ? fs.readFileSync(DIST) : stop(`${DIST} is missing. Run this script from a clone of the repository.`));

async function check(home, api) {
  const [config, user, resource] = [await api('get_config'), await api('auth/current_user'), await api.resource()];
  console.log(`Home Assistant ${config.version}, ${user.is_admin ? 'administrator' : 'NOT an administrator: apply will fail, ask for a token of an administrator'}`);
  const [year, month] = config.version.split('.').map(Number);
  if (year * 12 + month < 2026 * 12 + 5) console.log('TOO OLD: the cards need 2026.5 or newer');
  console.log(`language ${config.language}, currency ${config.currency}, temperature in ${config.unit_system.temperature}`);
  if (!resource) return console.log('cards: not installed');
  if (fromStore(resource.url)) return console.log(`cards: installed from the Marketplace or HACS (${resource.url}). It replaces local changes to the code on every update.`);
  const now = await served(home.server);
  console.log(`cards: ${resource.url}, ${now === null ? 'but the FILE IS MISSING' : now === digest(localBundle()) ? 'same as this clone' : 'different from this clone'}`);
}

async function find(_, api, { positionals: [type = ''] }) {
  const data = await Promise.all([api('get_states'), api('config/entity_registry/list'), api('config/device_registry/list'), api('config/area_registry/list')]);
  const found = suggest(...data).filter((s) => s.config.type.includes(type));
  for (const s of found) console.log(JSON.stringify(s));
  console.log(`${found.length} suggestions. They are guesses from the device classes: check names and meaning with the owner.`);
}

async function pull({ work }, api) {
  const stale = [], names = new Set(['lovelace', ...(await api('lovelace/dashboards/list')).map((d) => d.url_path)]);
  // Copies of dashboards that were deleted. With a pending edit the copy stays, so that apply still stops.
  for (const f of fs.readdirSync(path.join(work, 'now'))) if (!names.has(f.slice(0, -5)) && !fs.existsSync(path.join(work, 'new', f))) fs.rmSync(path.join(work, 'now', f));
  for (const name of names) {
    const found = await api.dashboard(name), file = path.join(work, 'now', `${name}.json`);
    if (!found) { console.log(`${name}: generated by Home Assistant, nothing to edit`); continue; }
    // A newer copy would make apply believe that the pending edit was made on top of it.
    if (fs.existsSync(path.join(work, 'new', `${name}.json`)) && fs.existsSync(file) && !same(readJson(file), found.config)) { stale.push(name); continue; }
    fs.writeFileSync(file, JSON.stringify(found.config, null, 1));
    console.log(name);
    for (const { path: p, view } of views(found.config)) console.log(`  ${name}/${p}  ${view.title || '-'}  ${view.icon || ''}  living cards: ${[...living(view)].length}`);
  }
  if (stale.length) stop(`${stale.join(', ')}: changed in Home Assistant, and new/ has an edit made on the old copy. Move that file away, pull again and redo the edit.`);
  console.log(`saved in ${path.join(work, 'now')}`);
}

async function cards({ work }, api, { positionals: [type = ''] }) {
  const states = new Map((await api('get_states')).map((s) => [s.entity_id, s]));
  for (const f of fs.readdirSync(path.join(work, 'now'))) {
    const name = f.slice(0, -5), { views: _, ...rest } = readJson(path.join(work, 'now', f));
    for (const [place, part] of [...views(readJson(path.join(work, 'now', f))).map((v) => [`${name}/${v.path}`, v.view]), [`${name} (outside the views)`, rest]]) {
      for (const card of living(part)) {
        if (!card.type.includes(type)) continue;
        console.log(`${place}  ${card.type.slice(14)}  ${card.name || card.title || ''}`);
        for (const e of entitiesOf(card)) {
          const s = states.get(e);
          console.log(s ? `    ${e} = ${s.state}  (reported ${Math.round((Date.now() - Date.parse(s.last_reported || s.last_updated)) / 60e3)} min ago)` : `    ${e} DOES NOT EXIST`);
        }
      }
    }
  }
}

async function apply(home, api, { values }) {
  const { server, work } = home, data = localBundle(), wanted = pending(work), live = {}, stateFile = path.join(work, 'installed.json'), makingFile = path.join(work, 'making.json');
  const making = fs.existsSync(makingFile) ? readJson(makingFile) : null; // a dashboard we made and could not fill
  const list = await api('lovelace/dashboards/list'), create = [];
  for (const name of Object.keys(wanted)) {
    live[name] = await api.dashboard(name);
    const base = path.join(work, 'now', `${name}.json`), known = list.find((d) => d.url_path === name);
    if (known?.mode === 'yaml') stop(`${name} is written in YAML files: add the cards there, Home Assistant cannot save it.`);
    if (live[name] ? !fs.existsSync(base) || !same(readJson(base), live[name].config) : fs.existsSync(base)) stop(`${name} changed in Home Assistant since the last pull. Move new/${name}.json away, pull and redo the edit on top.`);
    if (live[name]) continue;
    if (known && name === making) continue;
    if (name === 'lovelace' || known) stop(`${name} is generated by Home Assistant: saving it would replace everything it shows. Use a new dashboard.`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)+$/.test(name)) stop(`${name}: the name of a new dashboard needs small letters and a hyphen, such as living-home`);
    if (!values.create) stop(`${name} does not exist. Add --create "Title" to make it.`);
    create.push(name);
  }
  const states = await api('get_states');
  for (const [name, config] of Object.entries(wanted)) {
    const wrong = missing(states, config, live[name]?.config);
    if (wrong.length && !values.force) stop(`${name}: Home Assistant has no ${wrong.join(', ')}. Correct the name, or use --force if it will exist later.`);
  }
  if (create.length > 1) stop('--create makes one dashboard at a time');

  const resource = await api.resource(), hacs = fromStore(resource?.url);
  if (hacs && values.www) stop('The cards come from the Marketplace or HACS. Remove them there before using a local file.');
  if (values.www && !fs.existsSync(path.join(values.www, '..', 'configuration.yaml'))) stop(`${values.www} is not the www folder next to configuration.yaml`);
  const now = hacs ? null : await served(server), hash = digest(data), installed = fs.existsSync(stateFile) ? readJson(stateFile).hash : null;
  if (!hacs && now !== hash && !values.www) stop(`${server}/local/${BUNDLE} ${now ? 'is another version' : 'does not exist'}. Copy ${DIST} to the config/www folder of Home Assistant and run this again. If www is new, restart Home Assistant once.`);
  const register = !hacs && (!resource || now !== hash || installed !== hash);
  console.log(`cards: ${hacs ? 'from the Marketplace or HACS' : register ? (resource ? 'new version' : 'to register') : 'unchanged'}; dashboards: ${Object.keys(wanted).map((n) => n + (create.includes(n) ? ' (new)' : '')).join(', ') || 'none'}`);
  if (values['dry-run']) return console.log('dry run: nothing changed');

  if (values.www && now !== hash) {
    try {
      fs.mkdirSync(values.www, { recursive: true });
      fs.writeFileSync(path.join(values.www, `${BUNDLE}.tmp`), data);
      fs.renameSync(path.join(values.www, `${BUNDLE}.tmp`), path.join(values.www, BUNDLE));
    } catch (e) { stop(`cannot write in ${values.www} (${e.code}). Copy ${DIST} there with the right user and run this again without --www.`); }
    if ((await served(server)) !== hash) stop('The file is copied, but Home Assistant does not serve it yet. If www is new, restart Home Assistant once and run this again.');
  }
  if (register) {
    // Browsers keep the old file until the address changes.
    const url = `/local/${BUNDLE}?v=${Number(/\?v=(\d+)/.exec(resource?.url)?.[1] || 0) + 1}`;
    if (resource) await api('lovelace/resources/update', { resource_id: resource.id, res_type: 'module', url });
    else await api('lovelace/resources/create', { res_type: 'module', url });
    fs.writeFileSync(stateFile, JSON.stringify({ hash }));
    console.log(`registered: ${url}`);
  }
  if (!register && !Object.keys(wanted).length) return console.log('nothing to do');
  const old = Object.fromEntries(Object.entries(live).filter(([, l]) => l).map(([n, l]) => [n, l.config]));
  await save(home, api, wanted, old, async (name) => {
    if (!create.includes(name)) return;
    fs.writeFileSync(makingFile, JSON.stringify(name));
    await api('lovelace/dashboards/create', { url_path: name, title: values.create, icon: 'mdi:home-heart', show_in_sidebar: true, require_admin: false, mode: 'storage' });
  });
  fs.rmSync(makingFile, { force: true });
  for (const name of Object.keys(wanted)) fs.rmSync(path.join(work, 'new', `${name}.json`));
  console.log('done. Every browser and phone has to reload the page once.');
}

async function save({ work }, api, wanted, old, before = async () => {}) {
  if (!Object.keys(wanted).length && !Object.keys(old).length) return;
  let stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  while (fs.existsSync(path.join(work, 'backups', stamp))) stamp = String(BigInt(stamp) + 1n);
  const folder = path.join(work, 'backups', stamp);
  for (const [kind, set] of Object.entries({ old, saved: wanted })) {
    fs.mkdirSync(path.join(folder, kind), { recursive: true, mode: 0o700 });
    for (const [name, config] of Object.entries(set)) fs.writeFileSync(path.join(folder, kind, `${name}.json`), JSON.stringify(config, null, 1));
  }
  console.log(`backup: ${stamp}. Undo with: ha.js restore ${stamp}`);
  for (const [name, config] of Object.entries(wanted)) {
    await before(name);
    const key = (await api.dashboard(name))?.key || { url_path: name };
    await api('lovelace/config/save', { ...key, config });
    if (!same((await api.dashboard(name)).config, config)) stop(`${name}: Home Assistant does not return what was saved`);
    fs.writeFileSync(path.join(work, 'now', `${name}.json`), JSON.stringify(config, null, 1));
    console.log(`saved: ${name}`);
  }
}

async function restore(home, api, { positionals: [stamp = ''], values }) {
  if (!/^\d{14}$/.test(stamp) || !fs.existsSync(path.join(home.work, 'backups', stamp))) stop(`STAMP is one of: ${fs.readdirSync(path.join(home.work, 'backups')).join(', ') || 'none yet'}`);
  const read = (kind) => { const dir = path.join(home.work, 'backups', stamp, kind); return Object.fromEntries(fs.readdirSync(dir).map((f) => [f.slice(0, -5), readJson(path.join(dir, f))])); };
  const old = read('old'), saved = read('saved'), live = {};
  for (const name of Object.keys(saved)) {
    const found = await api.dashboard(name);
    if (found) live[name] = found.config;
    if (!values.force && live[name] && !same(live[name], saved[name]) && !same(live[name], old[name])) stop(`${name} was edited after that; going back would lose it. Look at the edit, then use --force.`);
  }
  await save(home, api, old, live);
  const list = await api('lovelace/dashboards/list');
  for (const name of Object.keys(saved).filter((n) => !old[n])) {
    const made = list.find((d) => d.url_path === name);
    if (made) await api('lovelace/dashboards/delete', { dashboard_id: made.id });
    fs.rmSync(path.join(home.work, 'now', `${name}.json`), { force: true });
    console.log(`removed: ${name}, which was new. Its content is in the backup above`);
  }
  console.log('The file with the cards stays installed: other dashboards may use it.');
}

async function preview({ server, token, work }, api, { positionals, values }) {
  const { chromium } = await import('@playwright/test').catch(() => stop('Playwright is missing. Run "bun install" in the clone of the repository.'));
  if (!positionals.length) stop('which view? For example: ha.js preview lovelace/0');
  const dashboards = values.live ? {} : pending(work), code = values.live ? null : localBundle().toString();
  for (const target of positionals) {
    const [name, view = ''] = target.split('/'), file = path.join(work, 'now', `${name}.json`);
    const config = dashboards[name] || (fs.existsSync(file) ? readJson(file) : stop(`${name}: no copy here. Run ha.js pull first.`));
    // Home Assistant opens the first view when the path is wrong, which would look like a good result.
    if (!views(config).some((v, i) => v.path === view || String(i) === view)) stop(`${target}: no such view. ${name} has: ${views(config).map((v) => v.path).join(', ')}`);
  }
  const fakes = Object.fromEntries((values.state || []).map((s) => { try { return parseState(s); } catch (e) { return stop(e.message); } }));
  const states = await api('get_states'), wrong = Object.entries(dashboards).filter(([n]) => positionals.some((p) => p.split('/')[0] === n)).flatMap(([, config]) => missing(states, config));
  const calls = [], tapped = new Set(), faked = new Set(), unknown = new Set();
  let bad = wrong.length;
  if (wrong.length) console.log(`DOES NOT EXIST in Home Assistant: ${wrong.join(', ')}`);
  const tokens = { access_token: token, token_type: 'Bearer', expires_in: 315360000, hassUrl: server, clientId: `${server}/`, expires: 4102444800000, refresh_token: '' };
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }).catch((e) => stop(`No browser: run "bunx playwright install chromium", or set CHROMIUM_PATH to an installed one.\n${e.message.split('\n')[0]}`));
  try {
    for (const theme of values.theme.split(',')) for (const width of values.width.split(',').map(Number)) {
      const context = await browser.newContext({ viewport: { width, height: 1000 }, colorScheme: theme, serviceWorkers: 'block' });
      // Only this origin gets the token, never the pages of other sites that a card may embed.
      await context.addInitScript(([origin, value]) => { if (location.origin === origin) localStorage.setItem('hassTokens', value); }, [server, JSON.stringify(tokens)]);
      // A dashboard that is not saved yet has no page of its own (404). All pages are the same one, so enter through
      // the front door and change the address before Home Assistant reads it.
      await context.addInitScript(() => { if (location.hash.startsWith('#living=')) history.replaceState(null, '', `/${location.hash.slice(8)}`); });
      await context.routeWebSocket((url) => url.pathname === '/api/websocket', (page) => {
        const home = page.connectToServer(), asked = new Map();
        page.onMessage((raw) => { const m = outgoing(raw, { asked, dashboards, calls, blocked: (type) => unknown.add(type) }); if (m) home.send(m); });
        home.onMessage((raw) => page.send(incoming(raw, { asked, dashboards, live: values.live, fakes, faked })));
      });
      await context.route((url) => url.origin === server, (route) => {
        const request = route.request();
        if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) { unknown.add(`${request.method()} ${new URL(request.url()).pathname}`); return route.abort(); }
        if (code && isCards(request.url())) return route.fulfill({ body: code, contentType: 'text/javascript' });
        return route.continue();
      });
      const pages = await Promise.all(positionals.map(async (target) => {
        const page = await context.newPage(), errors = [];
        page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
        page.on('console', (m) => { if (m.text().includes('living-')) errors.push(m.text().slice(0, 200)); });
        await page.goto(dashboards[target.split('/')[0]] ? `${server}/#living=${target}` : `${server}/${target}`);
        return { target, page, errors };
      }));
      await pages[0].page.waitForTimeout(6500); // they load at the same time, so one wait is enough
      for (const { target, page, errors } of pages) {
        await page.bringToFront();
        const { height } = await page.evaluate(audit);
        await page.setViewportSize({ width, height: Math.min(Math.max(height + 40, 700), 5000) });
        await page.waitForTimeout(1500);
        const result = await page.evaluate(audit), shot = path.join(work, 'shots', `${target.replace('/', '_')}_${width}_${theme}${values.live ? '_live' : ''}${values.state ? '_simulated' : ''}.png`);
        await page.screenshot({ path: shot });
        console.log(`\n## ${target} @${width} ${theme}: ${result.living} living cards, ${shot}`);
        for (const line of [...result.problems, ...errors.map((e) => `JS ${e}`)]) console.log(line);
        if (!result.cards) { console.log('EMPTY PAGE: the dashboard did not load'); bad++; }
        for (const selector of values.tap || []) {
          if (!(await page.locator(selector).count())) continue; // it may be in another of the views
          tapped.add(selector);
          calls.length = 0;
          await page.locator(selector).first().click({ timeout: 5000 });
          await page.waitForTimeout(1300); // the thermostat joins quick taps for 0.8 s before it sends
          const dialog = await page.evaluate(() => !!document.querySelector('home-assistant')?.shadowRoot.querySelector('ha-more-info-dialog')?.shadowRoot?.childElementCount);
          console.log(`tap ${selector} -> ${calls.length ? `${calls.join('; ')} (not sent)` : dialog ? 'opened the details, no order' : 'NOTHING HAPPENED'}`);
          if (dialog) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
        }
      }
      await context.close();
    }
  } finally { await browser.close(); }
  for (const s of values.tap || []) if (!tapped.has(s)) { console.log(`tap ${s}: NOT FOUND in any view`); bad++; }
  for (const e of Object.keys(fakes)) if (!faked.has(e)) { console.log(`state ${e}: NOT FOUND in Home Assistant`); bad++; }
  if (unknown.size) console.log(`not sent, only known reads are: ${[...unknown].join(', ')}`);
  process.exitCode = bad ? 1 : 0;
}

export async function main(argv) {
  const text = { type: 'string' }, flag = { type: 'boolean' }, many = { type: 'string', multiple: true };
  const args = parseArgs({ args: argv, allowPositionals: true, options: { width: { ...text, default: '390' }, theme: { ...text, default: 'light' }, state: many, tap: many, live: flag, www: text, create: text, 'dry-run': flag, force: flag, help: flag } });
  const command = { check, find, pull, cards, preview, apply, restore }[args.positionals.shift()];
  if (!command || args.values.help) { console.log(HELP); process.exitCode = args.values.help ? 0 : 2; return; }
  const home = settings(), api = await connect(home);
  try { await command(home, api, args); } finally { api?.close(); }
}

if (import.meta.main) main(process.argv.slice(2)).catch((e) => { console.error(e instanceof Stop || e.code?.startsWith?.('ERR_PARSE_ARGS') ? e.message : e); process.exitCode = 1; });
