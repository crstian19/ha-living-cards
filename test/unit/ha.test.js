import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { allowed, incoming, outgoing, parseState } from '../../skills/living-cards/scripts/guard.js';
import { suggest } from '../../skills/living-cards/scripts/suggest.js';

const DIST = path.resolve(import.meta.dir, '../../dist/ha-living-cards.js'), SCRIPT = path.resolve(import.meta.dir, '../../skills/living-cards/scripts/ha.js');
const BEFORE = { views: [{ title: 'Mine', cards: [{ type: 'custom:living-metric-card', entity: 'sensor.a', kind: 'co2', name: 'Office' }] }] };

// The parts of Home Assistant that the script uses, with one dashboard and nothing installed.
function fakeHome() {
  const home = { dashboards: { 'my-home': structuredClone(BEFORE) }, resources: [{ id: 'z', url: '/local/other.js' }], www: fs.mkdtempSync(path.join(os.tmpdir(), 'lc-')), fail: null, admin: true };
  fs.writeFileSync(path.join(home.www, 'configuration.yaml'), '');
  const answers = {
    'get_config': () => ({ version: '2026.12.0', language: 'en', currency: 'EUR', unit_system: { temperature: '°C' } }),
    'auth/current_user': () => ({ is_admin: home.admin }),
    'get_states': () => [{ entity_id: 'sensor.a', state: '700', attributes: {}, last_updated: new Date().toISOString() }],
    'lovelace/dashboards/list': () => Object.keys(home.dashboards).map((url_path) => ({ id: `id-${url_path}`, url_path, mode: 'storage' })),
    'lovelace/dashboards/create': (m) => { home.dashboards[m.url_path] = undefined; home.title = m.title; },
    'lovelace/dashboards/delete': (m) => { delete home.dashboards[m.dashboard_id.slice(3)]; },
    'lovelace/config/save': (m) => { home.dashboards[m.url_path] = m.config; },
    'lovelace/resources': () => home.resources,
    'lovelace/resources/create': (m) => { home.resources.push({ id: 'n', url: m.url }); },
    'lovelace/resources/update': (m) => { home.resources.find((r) => r.id === m.resource_id).url = m.url; },
  };
  home.server = Bun.serve({
    port: 0, hostname: '127.0.0.1',
    fetch(request, server) {
      const { pathname } = new URL(request.url);
      if (pathname === '/api/websocket') return server.upgrade(request) ? undefined : new Response('', { status: 400 });
      const file = path.join(home.www, 'www', path.basename(pathname));
      return fs.existsSync(file) ? new Response(Bun.file(file)) : new Response('', { status: 404 });
    },
    websocket: {
      open: (ws) => { ws.send('{"type":"auth_required"}'); },
      message(ws, raw) {
        const m = JSON.parse(raw);
        if (m.type === 'auth') return ws.send(JSON.stringify({ type: m.access_token === 'good' ? 'auth_ok' : 'auth_invalid' }));
        if (m.type === home.fail) return ws.close();
        if (m.type === 'lovelace/config' && !home.dashboards[m.url_path]) return ws.send(JSON.stringify({ id: m.id, type: 'result', success: false, error: { code: 'config_not_found', message: 'none' } }));
        const result = m.type === 'lovelace/config' ? home.dashboards[m.url_path] : answers[m.type](m);
        return ws.send(JSON.stringify({ id: m.id, type: 'result', success: true, result: result ?? null }));
      },
    },
  });
  return home;
}

describe('ha.js', () => {
  let home, state, work;
  const url = () => home.resources.find((r) => r.url.includes('living'))?.url;
  const www = () => path.join(home.www, 'www');
  async function run(args, { ok = true, token = 'good' } = {}) {
    const p = Bun.spawn(['bun', SCRIPT, ...args], { env: { ...process.env, HASS_SERVER: `http://127.0.0.1:${home.server.port}/`, HASS_TOKEN: token, LIVING_CARDS_HOME: state }, stdout: 'pipe', stderr: 'pipe' });
    const out = (await new Response(p.stdout).text()) + (await new Response(p.stderr).text());
    expect([await p.exited === 0, out]).toEqual([ok, out]);
    expect(out).not.toMatch(/\n\s+at |good/); // neither a stack trace nor the token
    return out;
  }
  const write = (name, config) => fs.writeFileSync(path.join(work, 'new', `${name}.json`), JSON.stringify(config));
  const edited = { views: [{ title: 'Mine', cards: [{ type: 'custom:living-metric-card', entity: 'sensor.a', kind: 'co2', name: 'Study' }] }] };
  const stamp = (out) => /restore (\d+)/.exec(out)[1];
  beforeEach(async () => {
    home = fakeHome();
    state = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-'));
    work = path.join(state, `127.0.0.1_${home.server.port}`);
    await run(['pull']);
  });
  afterEach(() => { home.server.stop(true); for (const d of [state, home.www]) fs.rmSync(d, { recursive: true }); });

  test('installs, saves and goes back', async () => {
    write('my-home', edited);
    const out = await run(['apply', '--www', www()]);
    expect(fs.readFileSync(path.join(www(), 'ha-living-cards.js')).equals(fs.readFileSync(DIST))).toBe(true);
    expect([url(), home.dashboards['my-home']]).toEqual(['/local/ha-living-cards.js?v=1', edited]);
    expect(await run(['check'])).toContain('same as this clone');
    expect(await run(['apply'])).toContain('nothing to do');
    await run(['restore', stamp(out)]);
    expect(home.dashboards['my-home']).toEqual(BEFORE);
  });
  test('a new version changes the address, so browsers load it', async () => {
    await run(['apply', '--www', www()]);
    fs.writeFileSync(path.join(www(), 'ha-living-cards.js'), 'old version');
    expect(await run(['apply'], { ok: false })).toContain('another version');
    await run(['apply', '--www', www()]);
    expect(url()).toBe('/local/ha-living-cards.js?v=2');
  });
  test('without the file nothing is registered', async () => {
    write('my-home', edited);
    expect(await run(['apply'], { ok: false })).toContain('Copy');
    expect([url(), home.dashboards['my-home']]).toEqual([undefined, BEFORE]);
  });
  test('a dry run changes nothing', async () => {
    write('my-home', edited);
    await run(['apply', '--www', www(), '--dry-run']);
    expect([url(), home.dashboards['my-home'], fs.existsSync(www())]).toEqual([undefined, BEFORE, false]);
  });
  test('a new dashboard needs a title and leaves the others alone', async () => {
    write('living-home', edited);
    expect(await run(['apply', '--www', www()], { ok: false })).toContain('--create');
    await run(['apply', '--www', www(), '--create', 'Living home']);
    expect([home.title, home.dashboards]).toEqual(['Living home', { 'my-home': BEFORE, 'living-home': edited }]);
  });
  test('going back removes a dashboard that was new, unless it was edited', async () => {
    write('living-home', edited);
    const s = stamp(await run(['apply', '--www', www(), '--create', 'x']));
    home.dashboards['living-home'] = BEFORE;
    expect(await run(['restore', s], { ok: false })).toContain('--force');
    expect(home.dashboards['living-home']).toEqual(BEFORE);
    home.dashboards['living-home'] = edited;
    await run(['restore', s]);
    expect(home.dashboards).toEqual({ 'my-home': BEFORE });
  });
  test('a forced restore keeps a copy of what it removes', async () => {
    write('living-home', edited);
    const s = stamp(await run(['apply', '--www', www(), '--create', 'x']));
    home.dashboards['living-home'] = { views: [{ title: 'worked on later' }] };
    const kept = stamp(await run(['restore', s, '--force']));
    expect(home.dashboards).toEqual({ 'my-home': BEFORE });
    expect(fs.readFileSync(path.join(work, 'backups', kept, 'old', 'living-home.json'), 'utf8')).toContain('worked on later');
  });
  test('an apply cut between two dashboards can be undone', async () => {
    write('my-home', edited);
    write('z-home', edited);
    home.fail = 'lovelace/dashboards/create';
    const s = stamp(await run(['apply', '--www', www(), '--create', 'x'], { ok: false }));
    home.fail = null;
    expect(home.dashboards['my-home']).toEqual(edited);
    await run(['restore', s]);
    expect(home.dashboards).toEqual({ 'my-home': BEFORE });
  });
  test('an apply cut after making the dashboard can be run again', async () => {
    write('living-home', edited);
    home.fail = 'lovelace/config/save';
    await run(['apply', '--www', www(), '--create', 'x'], { ok: false });
    expect(Object.keys(home.dashboards)).toContain('living-home');
    home.fail = null;
    await run(['apply', '--create', 'x']);
    expect(home.dashboards['living-home']).toEqual(edited);
  });
  test('an empty dashboard of the user is not taken over', async () => {
    home.dashboards['their-home'] = undefined;
    write('their-home', edited);
    expect(await run(['apply', '--www', www(), '--create', 'x'], { ok: false })).toContain('generated by Home Assistant');
    expect(home.dashboards['their-home']).toBeUndefined();
  });
  test('a dashboard deleted by hand can be made again', async () => {
    write('living-home', edited);
    await run(['apply', '--www', www(), '--create', 'x']);
    delete home.dashboards['living-home'];
    await run(['pull']);
    expect(await run(['cards'])).not.toContain('living-home');
    write('living-home', edited);
    await run(['apply', '--create', 'x']);
    expect(home.dashboards['living-home']).toEqual(edited);
  });
  test('a misspelled entity is an error, one that was already there is not', async () => {
    const card = (entity) => ({ type: 'custom:living-blind-card', entity });
    home.dashboards['my-home'] = { views: [{ cards: [card('cover.gone')] }] };
    await run(['pull']);
    write('my-home', { views: [{ cards: [card('cover.gone'), card('sensor.a')] }] });
    await run(['apply', '--www', www()]);
    write('my-home', { views: [{ cards: [card('cover.gone'), card('cover.offise')] }] });
    const out = await run(['apply'], { ok: false });
    expect(out).toContain('cover.offise');
    expect(out).not.toContain('cover.gone');
  });
  test('a dashboard made by a strategy is not replaced', async () => {
    home.dashboards['my-map'] = { strategy: { type: 'map' } };
    expect(await run(['pull'])).toContain('my-map: generated by Home Assistant');
    write('my-map', edited);
    await run(['apply', '--www', www()], { ok: false });
    expect(home.dashboards['my-map']).toEqual({ strategy: { type: 'map' } });
  });
  test('broken JSON names the file', async () => {
    fs.writeFileSync(path.join(work, 'new', 'my-home.json'), '{"views": [');
    expect(await run(['apply', '--www', www()], { ok: false })).toContain('new/my-home.json');
  });
  test('the generated dashboard is never replaced', async () => {
    write('lovelace', edited);
    expect(await run(['apply', '--www', www(), '--create', 'x'], { ok: false })).toContain('generated by Home Assistant');
    expect(home.dashboards.lovelace).toBeUndefined();
  });
  test('an edit made meanwhile is kept, also after another pull', async () => {
    write('my-home', edited);
    const theirs = home.dashboards['my-home'] = { views: [{ title: 'from the phone' }] };
    expect(await run(['apply', '--www', www()], { ok: false })).toContain('since the last pull');
    expect(await run(['pull'], { ok: false })).toContain('old copy');
    await run(['apply', '--www', www()], { ok: false });
    expect(home.dashboards['my-home']).toEqual(theirs);
  });
  test('going back does not lose a later edit', async () => {
    write('my-home', edited);
    const s = stamp(await run(['apply', '--www', www()])), theirs = home.dashboards['my-home'] = { views: [{ title: 'later' }] };
    expect(await run(['restore', s], { ok: false })).toContain('--force');
    expect(home.dashboards['my-home']).toEqual(theirs);
    await run(['restore', s, '--force']);
    expect(home.dashboards['my-home']).toEqual(BEFORE);
  });
  test('a cut connection can be retried or undone', async () => {
    write('my-home', edited);
    home.fail = 'lovelace/config/save';
    const s = stamp(await run(['apply', '--www', www()], { ok: false }));
    home.fail = null;
    await run(['restore', s]);
    await run(['apply']);
    expect(home.dashboards['my-home']).toEqual(edited);
  });
  test.each(['/hacsfiles/ha-living-cards/ha-living-cards.js?hacstag=1', '/local/community/ha-living-cards/ha-living-cards.js?v=1'])('cards from a store are not registered twice: %s', async (url) => {
    home.resources.push({ id: 'h', url });
    write('my-home', edited);
    expect(await run(['check'])).toContain('installed from the Marketplace or HACS');
    expect(await run(['apply', '--www', www()], { ok: false })).toContain('Remove them there');
    await run(['apply']);
    expect([home.resources.length, home.dashboards['my-home']]).toEqual([2, edited]);
  });
  test('clear errors', async () => {
    expect(await run(['check'], { ok: false, token: 'bad' })).toContain('rejected the token');
    expect(await run(['preview', 'my-home/nope'], { ok: false })).toContain('no such view');
    expect(await run(['restore', '../..'], { ok: false })).toContain('STAMP');
    expect(await run(['apply', '--www', state], { ok: false })).toContain('is not the www folder');
    home.admin = false;
    expect(await run(['check'])).toContain('NOT an administrator');
  });
  test('cards lists the state of each entity', async () => {
    expect(await run(['cards', 'metric'])).toMatch(/my-home\/0 {2}metric-card {2}Office\n {4}sensor.a = 700/);
  });
});

describe('preview guard', () => {
  test.each(['auth/current_user', 'lovelace/config', 'subscribe_entities', 'history/stream', 'recorder/statistics_during_period', 'config/entity_registry/list_for_display', 'weather/subscribe_forecast', 'render_template'])('%s is a read', (t) => expect(allowed(t)).toBe(true));
  test.each(['', 'call_service', 'execute_script', 'fire_event', 'auth/long_lived_access_token', 'lovelace/config/save', 'lovelace/resources/update', 'config/entity_registry/update', 'config/automation/config/delete', 'recorder/clear_statistics', 'energy/save_prefs', 'frontend/set_user_data', 'hacs/repository/download', 'backup/generate', 'something/new'])('"%s" is not sent', (t) => expect(allowed(t)).toBe(false));

  const context = (extra) => ({ asked: new Map(), dashboards: {}, calls: [], blocked: () => {}, fakes: {}, faked: new Set(), ...extra });
  test('orders are recorded and taken out of a batch', () => {
    const c = context();
    expect(outgoing(JSON.stringify([{ id: 1, type: 'call_service', domain: 'cover', service: 'open_cover', target: { entity_id: 'cover.x' } }, { id: 2, type: 'ping' }]), c)).toBe('{"id":2,"type":"ping"}');
    expect(c.calls).toEqual(['cover.open_cover {"entity_id":"cover.x"}']);
    expect(outgoing('{"id":3,"type":"call_service","domain":"light","service":"toggle"}', c)).toBeNull();
  });
  test('a home without the cards sees the local ones and the new dashboard', () => {
    const c = context({ dashboards: { 'living-home': { views: [] } } });
    for (const [id, type, more] of [[1, 'lovelace/resources'], [2, 'get_panels'], [3, 'lovelace/config', { url_path: 'living-home' }]]) outgoing(JSON.stringify({ id, type, ...more }), c);
    const get = (m) => JSON.parse(incoming(JSON.stringify({ type: 'result', ...m }), c));
    expect(get({ id: 1, success: true, result: [] }).result[0].url).toContain('/local/ha-living-cards.js');
    expect(get({ id: 2, success: true, result: {} }).result['living-home'].component_name).toBe('lovelace');
    expect(get({ id: 3, success: false, error: {} })).toEqual({ type: 'result', id: 3, success: true, result: { views: [] } });
  });
  test('a made-up state stays when the real one changes', () => {
    const c = context({ fakes: Object.fromEntries([parseState('cover.x=closed,current_position=0')]) });
    const first = JSON.parse(incoming(JSON.stringify({ type: 'event', event: { a: { 'cover.x': { s: 'open', a: { current_position: 70, device_class: 'blind' } } } } }), c));
    expect(first.event.a['cover.x']).toEqual({ s: 'closed', a: { current_position: 0, device_class: 'blind' } });
    expect(JSON.parse(incoming(JSON.stringify({ type: 'event', event: { c: { 'cover.x': { '+': { s: 'open' } } } } }), c)).event.c).toEqual({});
    expect([...c.faked]).toEqual(['cover.x']);
  });
  test('a state that is not well written is an error', () => { for (const s of ['cover.x', 'x=on', 'cover.x=on,position']) expect(() => parseState(s)).toThrow('write it as'); });
});

describe('suggestions', () => {
  const s = (entity_id, attributes = {}, state = '1') => ({ entity_id, state, attributes }), on = (entity_id, device_id, more) => ({ entity_id, device_id, ...more });
  const types = (...x) => suggest(...x).map((c) => c.config.type.replace('custom:living-', ''));
  test('a smart plug becomes an appliance, in its room and with its meter', () => {
    const [found] = suggest([s('sensor.p', { device_class: 'power', state_class: 'measurement' }), s('sensor.e', { device_class: 'energy', state_class: 'total_increasing' })], [on('sensor.p', 'd'), on('sensor.e', 'd')], [{ id: 'd', name: 'Plug', name_by_user: 'Washer', area_id: 'k' }], [{ area_id: 'k', name: 'Kitchen' }]);
    expect(found).toMatchObject({ area: 'Kitchen', config: { type: 'custom:living-appliance-card', name: 'Washer', power_entity: 'sensor.p', energy_entity: 'sensor.e' } });
  });
  test('power without a meter is not an appliance', () => expect(types([s('sensor.p', { device_class: 'power', state_class: 'measurement' })])).toEqual([]));
  test('cars, garage doors and hidden entities are left out', () => {
    expect(types([s('cover.car', { current_position: 0 }), s('climate.car'), s('device_tracker.car')], ['cover.car', 'climate.car', 'device_tracker.car'].map((e) => on(e, 'car')))).toEqual([]);
    expect(types([s('cover.garage', { current_position: 0, device_class: 'garage' }), s('cover.front_door', { current_position: 0 }), s('climate.old')], [on('climate.old', null, { hidden_by: 'user' })])).toEqual([]);
  });
  test('the device class wins over the name of a blind', () => {
    const cover = (id, device_class) => s(`cover.${id}`, { current_position: 5, device_class });
    expect(suggest([cover('bedroom_window_blind', 'blind'), cover('outdoor_awning', 'awning'), cover('outdoor_shade'), cover('car_window'), cover('garage_door')]).map((c) => c.config.entity)).toEqual(['cover.bedroom_window_blind', 'cover.outdoor_awning', 'cover.outdoor_shade']);
  });
  test('a blind, a desk and a purifier are told apart', () => {
    expect(types([s('cover.blind', { current_position: 5 }), s('cover.desk', { current_position: 5 }), s('sensor.height', { unit_of_measurement: 'cm' }), s('fan.air', { preset_modes: ['Auto'] }), s('sensor.pm', { device_class: 'pm25' }), s('fan.ceiling', { preset_modes: ['Breeze'] })], [on('cover.desk', 'd'), on('sensor.height', 'd'), on('fan.air', 'f'), on('sensor.pm', 'f')])).toEqual(['blind-card', 'standing-desk-card', 'purifier-card']);
  });
  test('only plants with the readings of the integration get a card', () => {
    expect(types([s('plant.fern', { moisture_status: 'ok' }), s('plant.old', { problem: 'none' })])).toEqual(['plant-card']);
    expect(allowed('plant/get_info')).toBe(true);
    expect(allowed('plant/replace_sensor')).toBe(false);
  });
  test('a robot, a printer, a player and a door get their card', () => {
    const ids = ['vacuum.r', 'sensor.r_battery', 'image.r_map', 'sensor.r_filter_time_left'], options = ['idle', 'printing'];
    const [robot] = suggest([s('vacuum.r'), s('sensor.r_battery', { device_class: 'battery' }), s('image.r_map'), s('sensor.r_filter_time_left', { unit_of_measurement: 'h' })], ids.map((e) => on(e, 'r')));
    expect(robot.config).toMatchObject({ type: 'custom:living-vacuum-card', battery_entity: 'sensor.r_battery', map_entity: 'image.r_map', parts: [{ entity: 'sensor.r_filter_time_left' }] });
    expect(types([s('sensor.p_status', { options }), s('sensor.p_print_status', { options })], ['sensor.p_status', 'sensor.p_print_status'].map((e) => on(e, 'p')))).toEqual(['printer-card']);
    const bambu = [s('sensor.b_current_stage', { options: ['printing', 'changing_filament'] }), s('sensor.b_print_status', { options: ['running', 'finish'] }), s('sensor.b_bed_target_temperature', { unit_of_measurement: '°C' }), s('sensor.b_bed_temperature', { unit_of_measurement: '°C' })];
    const found = suggest(bambu, bambu.map((x) => on(x.entity_id, 'b')));
    expect(found).toHaveLength(1);
    expect(found[0].config).toMatchObject({ status_entity: 'sensor.b_print_status', bed_entity: 'sensor.b_bed_temperature' });
    expect(types([s('media_player.tv', { device_class: 'tv' }), s('binary_sensor.front', { device_class: 'door' }), s('binary_sensor.leak', { device_class: 'moisture' })])).toEqual(['media-card', 'door-card']);
    expect(types([s('media_player.car'), s('binary_sensor.car_door', { device_class: 'door' }), s('device_tracker.car')], ['media_player.car', 'binary_sensor.car_door', 'device_tracker.car'].map((e) => on(e, 'car')))).toEqual([]);
  });
  test('a car gets its set, and a phone does not', () => {
    const car = [s('sensor.x_battery', { device_class: 'battery' }), s('sensor.x_odometer'), s('binary_sensor.x_doors'), s('climate.x'), s('number.x_charge_limit'), s('device_tracker.x')], phone = [s('sensor.p_battery', { device_class: 'battery' }), s('device_tracker.p')];
    expect(types([...car, ...phone], [...car.map((x) => on(x.entity_id, 'c')), ...phone.map((x) => on(x.entity_id, 'p'))])).toEqual(['car-card', 'car-body-card', 'car-charge-card', 'car-climate-card']);
  });
  test('a car with several batteries and one sensor per door', () => {
    const car = [s('sensor.x_12v_battery', { device_class: 'battery' }), s('sensor.x_usable_battery', { device_class: 'battery' }), s('sensor.x_battery_level', { device_class: 'battery' }), s('sensor.x_odometer'), s('sensor.x_shift_state', { state: 'unknown' }), s('sensor.x_state', { options: ['online', 'asleep'] }), s('binary_sensor.x_front_left_door'), s('binary_sensor.x_rear_right_door'), s('device_tracker.x')];
    const cards = suggest(car, car.map((x) => on(x.entity_id, 'c'))).map((x) => x.config);
    expect(cards.map((x) => x.type)).toEqual(['custom:living-car-card', 'custom:living-car-body-card']);
    expect(cards[0]).toMatchObject({ entity: 'sensor.x_battery_level', status_entity: 'sensor.x_state' });
    expect(cards[1].doors).toEqual(['binary_sensor.x_front_left_door', 'binary_sensor.x_rear_right_door']);
    expect(cards[1].doors_entity).toBe(undefined);
  });
  test('all batteries share one card', () => expect(suggest(['a', 'b'].map((x) => s(`sensor.${x}`, { device_class: 'battery', unit_of_measurement: '%' })))[0].config.entities).toHaveLength(2));
});
