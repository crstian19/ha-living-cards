import { expect, test } from '@playwright/test';
import { SCENES } from '../../demo/scenes.js';
import { STRINGS } from '../../src/i18n.js';

const card = (page, id) => page.locator(`[data-scene="${id}"]`);
const calls = (page) => page.evaluate(() => window.calls.splice(0).map(({ service, data }) => [service, data]));
const targets = (page) => page.evaluate(() => window.calls.splice(0).map(({ service, data, id }) => [service, data, id]));
async function open(page, query) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('favicon') && !m.text().includes('404')) errors.push(m.text()); });
  await page.goto(`/?${query}`);
  await expect(page.locator('[data-scene]').first()).toBeVisible();
  await page.waitForTimeout(400);
  return errors;
}

for (const width of [360, 412, 1280]) {
  for (const lang of Object.keys(STRINGS)) {
    test(`every scene fits at ${width} px in ${lang}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const ids = Object.keys(SCENES).filter((id) => !id.startsWith('orb'));
      const pairs = ['temperature.humidity', 'co2.pm25', 'viewers'], alone = ids.filter((id) => !pairs.join('.').split('.').includes(id));
      const errors = await open(page, `lang=${lang}&only=${[...pairs, ...alone].join(',')}`);
      expect(errors).toEqual([]);
      const problems = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('[data-scene]')) {
          const box = el.getBoundingClientRect(), text = el.shadowRoot.querySelector('ha-card').textContent;
          if (/undefined|NaN|\{|null/.test(text)) out.push(`${el.dataset.scene}: ${text}`);
          for (const n of el.shadowRoot.querySelectorAll('.pill,.name,.w,.cells b,.cells span,.top span,.days span,button,.state,.warn span,.rooms span,.sets select,.parts p span,.parts p b,.part span,.part b,.p span,.p b,.far,.facts span,.sl span,.row span')) {
            if (n.closest('.fx2') || !n.getClientRects().length) continue;
            const r = n.getBoundingClientRect();
            if (r.right > box.right + 1 || r.left < box.left - 1 || n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') out.push(`${el.dataset.scene}: ${n.className || n.localName} "${n.textContent.trim()}" does not fit`);
          }
        }
        if (document.documentElement.scrollWidth > innerWidth) out.push('the page scrolls sideways');
        return out;
      });
      expect(problems).toEqual([]);
    });
  }
}

test('icons stay in the centre, whatever the line height of the font', async ({ page }) => {
  await open(page, `only=${Object.keys(SCENES).join(',')}`);
  const off = await page.evaluate(() => {
    document.body.style.lineHeight = '2.4';
    const out = [];
    for (const el of document.querySelectorAll('[data-scene]')) for (const icon of el.shadowRoot.querySelectorAll('ha-icon:only-child')) {
      const a = icon.shadowRoot.querySelector('svg').getBoundingClientRect(), b = icon.parentElement.getBoundingClientRect();
      const x = a.left + a.width / 2 - b.left - b.width / 2, y = a.top + a.height / 2 - b.top - b.height / 2;
      if (a.width && Math.max(Math.abs(x), Math.abs(y)) > 0.1) out.push(`${el.dataset.scene}: ${icon.getAttribute('icon')} ${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return out;
  });
  expect(off).toEqual([]);
});

test('cards are registered for the card picker', async ({ page }) => {
  await open(page, 'only=washer');
  const cards = await page.evaluate(() => window.customCards.map((c) => ({ ...c, element: !!customElements.get(c.type) })));
  expect(cards).toHaveLength(20);
  for (const c of cards) expect(c).toMatchObject({ element: true, name: expect.stringMatching(/^Living /), description: expect.any(String) });
});

test('the texts follow a language change', async ({ page }) => {
  await open(page, 'only=heating&lang=en');
  await expect(card(page, 'heating').locator('.pill')).toContainText('Heating · since');
  await page.evaluate(() => { const c = document.querySelector('[data-scene=heating]'); c.hass = { ...c._hass, language: 'es' }; });
  await expect(card(page, 'heating').locator('.pill')).toContainText('Calentando · desde');
  await expect(card(page, 'heating').locator('.top')).toContainText('calentando 4 h');
});

test('an unavailable device shows as offline and cannot be used', async ({ page }) => {
  await open(page, 'only=blind,panels,purifier,heating,desk');
  await page.evaluate(() => { for (const id of ['cover.bedroom', 'light.panels', 'fan.purifier', 'climate.home', 'cover.desk']) window.setState(id, 'unavailable'); });
  for (const id of ['blind', 'panels', 'purifier', 'heating', 'desk']) {
    await expect(card(page, id).locator('.pill')).toHaveText('Offline');
    await expect(card(page, id).locator('button:enabled')).toHaveCount(0);
  }
});

test('buttons send the right service', async ({ page }) => {
  await open(page, 'only=blind,panels,purifier,heating,desk');
  const click = async (id, selector) => { await card(page, id).locator(selector).click(); return calls(page); };
  expect(await click('blind', '[data-s=open_cover]')).toEqual([['cover.open_cover', {}]]);
  expect(await click('blind', '[data-s=stop_cover]')).toEqual([['cover.stop_cover', {}]]);
  expect(await click('panels', '[data-fx=Ocean]')).toEqual([['light.turn_on', { effect: 'Ocean' }]]);
  expect(await click('panels', '.sw [data-i="4"]')).toEqual([['light.turn_on', { hs_color: [214, 95] }]]);
  expect(await click('panels', '.pow')).toEqual([['light.turn_off', {}]]);
  expect(await click('purifier', '[data-k="50"]')).toEqual([['fan.turn_on', { percentage: 50 }]]);
  expect(await click('purifier', '[data-k=Silent]')).toEqual([['fan.turn_on', { preset_mode: 'Silent' }]]);
  expect(await click('desk', '[data-p="0"]')).toEqual([['cover.set_cover_position', { position: 16 }]]);
  expect(await click('heating', '.pow')).toEqual([['climate.set_hvac_mode', { hvac_mode: 'off' }]]);
});

test('the status never covers the light panels', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await open(page, 'only=panels,panels_default&lang=en');
  await page.evaluate(() => { for (const id of ['light.panels', 'light.panels_default']) window.setState(id, 'on', { effect: '*ExtControl*' }); });
  for (const id of ['panels', 'panels_default']) {
    await expect(card(page, id).locator('.pill')).toHaveText('External control');
    const covered = await card(page, id).evaluate((el) => {
      const pill = el.shadowRoot.querySelector('.pill').getBoundingClientRect();
      return [...el.shadowRoot.querySelectorAll('.panel')].some((p) => { const b = p.getBoundingClientRect(); return b.left < pill.right && b.top < pill.bottom; });
    });
    expect(covered).toBe(false);
  }
});

test('quick taps on the thermostat send one order', async ({ page }) => {
  await open(page, 'only=heating');
  for (let i = 0; i < 3; i++) await card(page, 'heating').locator('.more').click();
  await expect(card(page, 'heating').locator('.set b')).toHaveText('23.0°');
  await page.waitForTimeout(1000);
  expect(await calls(page)).toEqual([['climate.set_temperature', { temperature: 23 }]]);
});

test('the desk moves only while a button is held', async ({ page }) => {
  await open(page, 'only=desk');
  const up = card(page, 'desk').locator('[data-h=open_cover]');
  await up.click();
  await page.waitForTimeout(400);
  expect(await calls(page)).toEqual([]);
  await up.hover();
  await page.mouse.down();
  await page.waitForTimeout(400);
  expect(await calls(page)).toEqual([['cover.open_cover', {}]]);
  await page.mouse.up();
  expect(await calls(page)).toEqual([['cover.stop_cover', {}]]);
  await page.mouse.down();
  await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('[data-scene=desk]').remove());
  expect(await calls(page)).toEqual([['cover.open_cover', {}], ['cover.stop_cover', {}]]);
});

test('dragging a slider away and back does not freeze the card', async ({ page }) => {
  await open(page, 'only=blind,panels');
  for (const [id, entity, attributes, selector, text] of [['blind', 'cover.bedroom', { current_position: 10 }, '.num', '10'], ['panels', 'light.panels', { brightness: 26 }, '.lum b', '10 %']]) {
    const box = await card(page, id).locator('input').boundingBox(), value = Number(await card(page, id).locator('input').inputValue());
    const x = box.x + 11 + ((box.width - 22) * value) / 100, y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 4 });
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect(await calls(page)).toEqual([]);
    await page.evaluate(([e, a]) => window.setState(e, null, a), [entity, attributes]);
    await expect(card(page, id).locator(selector)).toHaveText(text);
  }
});

test('readings in kW and Wh are converted', async ({ page }) => {
  await open(page, 'only=washer');
  await page.evaluate(() => { window.setState('sensor.washer_energy', '312400', { unit_of_measurement: 'Wh' }); window.setState('sensor.washer_power', '0.42', { unit_of_measurement: 'kW' }); });
  await expect(card(page, 'washer').locator('.num')).toHaveText('420');
  await expect(card(page, 'washer').locator('.pill')).toContainText('Washing');
  const month = await card(page, 'washer').locator('.cells div:nth-child(2) b').innerText();
  expect(parseFloat(month.replace(',', ''))).toBeLessThan(50);
});

test('a short dip in power is not the end of a cycle', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 5, 17, 16, 40) });
  await open(page, 'only=washer_done');
  const power = (w) => page.evaluate((v) => window.setState('sensor.washer_done_power', v), String(w)), pill = card(page, 'washer_done').locator('.pill');
  await expect(pill).toContainText('Finished today');
  await power(420);
  await expect(pill).toContainText('Washing');
  await page.clock.fastForward(4 * 60e3);
  await power(2);
  await expect(pill).toContainText('Washing');
  await page.clock.fastForward(6 * 60e3);
  await power(1);
  await expect(pill).toContainText('Finished today');
});

test('a thermostat without a single target cannot be stepped', async ({ page }) => {
  await open(page, 'only=heating');
  await page.evaluate(() => window.setState('climate.home', 'heat_cool', { temperature: null }));
  await expect(card(page, 'heating').locator('.set button:enabled')).toHaveCount(0);
  await expect(card(page, 'heating').locator('.pow')).toBeEnabled();
});

test('a forecast that fails at first is retried', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 5, 17, 16, 40) });
  await page.goto('/?only=forecast');
  const forecast = card(page, 'forecast');
  await expect(forecast.locator('.days')).toBeVisible();
  await page.evaluate(() => {
    const c = document.querySelector('[data-scene=forecast]'), good = c._hass.connection;
    let failed = 0;
    c.hass = { ...c._hass, connection: { subscribeMessage: (...x) => (failed++ < 2 ? Promise.reject(new Error('starting')) : good.subscribeMessage(...x)) } };
    c.setConfig({ entity: 'weather.home' });
  });
  await expect(forecast.locator('.wait')).toHaveText('No forecast');
  await page.clock.fastForward(31e3);
  await expect(forecast.locator('.days')).toBeVisible();
});

test('a forecast type the service does not have is not asked for again', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 5, 17, 16, 40) });
  const errors = await open(page, 'only=forecast');
  await page.evaluate(() => {
    const c = document.querySelector('[data-scene=forecast]'), good = c._hass.connection;
    window.asked = 0;
    c.hass = { ...c._hass, connection: { subscribeMessage: (cb, m) => { window.asked++; return m.forecast_type === 'hourly' ? Promise.reject({ code: 'forecast_not_supported' }) : good.subscribeMessage(cb, m); } } };
    c.setConfig({ entity: 'weather.home' });
  });
  await expect(card(page, 'forecast').locator('.days')).toBeVisible();
  await page.clock.fastForward(95e3);
  expect(await page.evaluate(() => window.asked)).toBe(2);
  expect(errors).toEqual([]);
});

test('Fahrenheit homes get their unit and the right verdict', async ({ page }) => {
  await open(page, 'only=temperature,heating');
  await page.evaluate(() => {
    window.setState('sensor.temperature', '70', { unit_of_measurement: '°F' });
    const c = document.querySelector('[data-scene=heating]');
    c.hass = { ...c._hass, config: { unit_system: { temperature: '°F' } }, states: { ...c._hass.states, 'climate.home': { ...c._hass.states['climate.home'], attributes: { current_temperature: 68, temperature: 70, min_temp: 45, max_temp: 86 } } } };
  });
  await expect(card(page, 'temperature').locator('.w')).toHaveText('70.0°F');
  await expect(card(page, 'temperature').locator('.pill')).toHaveText('Comfortable');
  await expect(card(page, 'heating').locator('.w')).toHaveText('68.0°F');
  await card(page, 'heating').locator('.more').click();
  await expect(card(page, 'heating').locator('.set b')).toHaveText('71.0°');
});

test('a plant says what it needs, and looks like it', async ({ page }) => {
  await open(page, 'only=plant,plant_dry,plant_watered');
  const box = (id) => card(page, id).locator('ha-card'), pill = (id) => card(page, id).locator('.pill');
  await expect(pill('plant')).toHaveText('Doing well');
  await expect(box('plant')).toHaveClass('on bright');
  await expect(card(page, 'plant').locator('.cells')).toContainText('next: tomorrow');
  await expect(pill('plant_dry')).toHaveText('Thirsty · Too little light +1');
  await expect(box('plant_dry')).toHaveClass('on dry');
  await expect(card(page, 'plant_dry').locator('.cells')).toContainText('38 %of the minimum');
  await expect(card(page, 'plant_dry').locator('.cells')).not.toContainText('next'); // the forecast is only a guess
  await expect(box('plant_watered')).toHaveClass('on fresh bright');
  await page.evaluate(() => { window.setState('sensor.juniper_soil', '55'); window.setState('plant.juniper', 'ok', { problems: [] }); window.setState('event.juniper_watered', new Date().toISOString()); });
  await expect(pill('plant_dry')).toHaveText('Doing well');
  await expect(box('plant_dry')).toHaveClass('on fresh');
  await expect(card(page, 'plant_dry').locator('.num')).toHaveText('55');
  await page.evaluate(() => window.setState('plant.juniper', 'unavailable'));
  await expect(pill('plant_dry')).toHaveText('Offline');
});

test('the photo of the plant is used, unless there is none', async ({ page }) => {
  await open(page, 'only=plant,plant_dry,plant_watered');
  const orb = (id) => card(page, id).locator('.orb');
  await expect(orb('plant_watered')).toHaveClass('orb photo');
  await expect(orb('plant_watered').locator('.drawing')).toBeHidden();
  await expect(orb('plant')).toHaveClass('orb');
  await page.evaluate(() => window.setState('plant.juniper', null, { entity_picture: '/missing.jpg' }));
  await expect(orb('plant_dry')).toHaveClass('orb'); // `shape` asks for the drawing
  await page.evaluate(() => window.setState('plant.monstera', null, { entity_picture: '/missing.jpg' }));
  await expect(orb('plant')).toHaveClass('orb');
  await expect(orb('plant').locator('.drawing')).toBeVisible();
});

test('each part of a plant opens its own details', async ({ page }) => {
  await open(page, 'only=plant');
  await page.evaluate(() => { window.opened = []; document.addEventListener('hass-more-info', (e) => window.opened.push(e.detail.entityId)); });
  for (const part of ['.name', '.chart', '.cells div:nth-child(1)', '.cells div:nth-child(2)', '.cells div:nth-child(3)']) await card(page, 'plant').locator(part).click();
  expect(await page.evaluate(() => window.opened)).toEqual(['plant.monstera', 'sensor.monstera_soil', 'sensor.monstera_dli', 'sensor.monstera_food', 'event.monstera_watered']);
});

test('a plant without the integration data still shows its state', async ({ page }) => {
  await page.goto('/?only=plant');
  await page.evaluate(() => { const c = document.querySelector('[data-scene=plant]'); c.hass = { ...c._hass, callWS: () => Promise.reject(new Error('unknown_command')) }; c.setConfig({ entity: 'plant.monstera' }); });
  await expect(card(page, 'plant').locator('.pill')).toHaveText('Doing well');
  await expect(card(page, 'plant').locator('.num')).toHaveText('–');
  await expect(card(page, 'plant').locator('ha-card')).not.toContainText(/NaN|undefined/);
});

test('the robot is sent only by its button, to the rooms picked first', async ({ page }) => {
  await open(page, 'only=vacuum');
  const robot = card(page, 'vacuum'), go = robot.locator('.go'), room = (n) => robot.locator(`[data-r="${n}"]`);
  await expect(go).toHaveText('Clean everything');
  await room(2).click();
  await expect(go).toHaveText('Clean: Kitchen');
  await room(5).click();
  await room(1).click();
  await room(1).click();
  await expect(go).toHaveText('Clean 2 rooms');
  await expect(room(2)).toHaveAttribute('aria-pressed', 'true');
  expect(await calls(page)).toEqual([]);
  await go.click();
  expect(await calls(page)).toEqual([['vacuum.send_command', { command: 'app_segment_clean', params: [{ segments: [2, 5], repeat: 1 }] }]]);
  await expect(go).toHaveText('Clean everything');
  await go.click();
  expect(await calls(page)).toEqual([['vacuum.start', {}]]);
});

test('the main button of the robot follows what it is doing', async ({ page }) => {
  await open(page, 'only=vacuum');
  const robot = card(page, 'vacuum'), go = robot.locator('.go');
  await robot.locator('[data-r="2"]').click();
  await page.evaluate(() => { window.setState('vacuum.vacuum', 'cleaning'); window.setState('sensor.vacuum_room', 'Kitchen'); });
  await expect(robot.locator('.pill')).toHaveText('Cleaning · Kitchen');
  await expect(robot.locator('.rooms button:enabled')).toHaveCount(0);
  await go.click();
  await page.evaluate(() => window.setState('vacuum.vacuum', 'paused'));
  await expect(go).toHaveText('Continue');
  await go.click(); // continues the same cleaning, whatever was picked
  await robot.locator('[data-s=return_to_base]').click();
  expect((await calls(page)).map(([service]) => service)).toEqual(['vacuum.pause', 'vacuum.start', 'vacuum.return_to_base']);
  await page.evaluate(() => window.setState('vacuum.vacuum', 'unavailable'));
  await expect(robot.locator('.pill')).toHaveText('Offline');
  await expect(robot.locator('button:enabled,select:enabled')).toHaveCount(0);
});

test('the settings and the problems of the robot', async ({ page }) => {
  await open(page, 'only=vacuum');
  const robot = card(page, 'vacuum');
  await robot.locator('select').first().selectOption('max');
  await robot.locator('select').nth(1).selectOption('mop');
  expect(await calls(page)).toEqual([['vacuum.set_fan_speed', { fan_speed: 'max' }], ['select.select_option', { option: 'mop' }]]);
  await expect(robot.locator('.warn')).toHaveText('Dock: empty the dirty water');
  await expect(robot.locator('.parts .late')).toHaveText(/Sensors\s*Clean it/);
  await page.evaluate(() => window.setState('sensor.vacuum_dock', 'ok'));
  await expect(robot.locator('.warn')).toBeHidden();
  await page.evaluate(() => window.setState('sensor.vacuum_dock', 'something_new'));
  await expect(robot.locator('.warn')).toHaveText('Something new');
});

test('a robot setting never shows a value it does not have', async ({ page }) => {
  await open(page, 'only=vacuum');
  const speed = card(page, 'vacuum').locator('select').first(), water = card(page, 'vacuum').locator('select').nth(2);
  await page.evaluate(() => window.setState('select.vacuum_water', 'unknown'));
  await expect(water.locator('option:checked')).toHaveText('–');
  await page.evaluate(() => { const c = document.querySelector('[data-scene=vacuum]'); c.hass = { ...c._hass, callService: () => Promise.reject(new Error('busy')) }; });
  await speed.selectOption('max');
  await expect(speed).toHaveValue('balanced');
});

test('without pause there is no pause button', async ({ page }) => {
  await open(page, 'only=music');
  const play = card(page, 'music').locator('[data-k=play]');
  await page.evaluate(() => window.setState('media_player.music', null, { supported_features: 16384 | 4096 }));
  await expect(play).toBeHidden();
  await page.evaluate(() => window.setState('media_player.music', 'paused'));
  await play.click();
  expect(await calls(page)).toEqual([['media_player.media_play', {}]]);
});

test('a player shows only the buttons that work', async ({ page }) => {
  await open(page, 'only=projector,projector_off,music');
  const shown = (id) => card(page, id).locator('.btns button:visible').evaluateAll((all) => all.map((b) => b.dataset.k));
  expect(await shown('projector')).toEqual(['power', 'previous', 'play', 'next']);
  expect(await shown('music')).toEqual(['previous', 'play', 'next']);
  expect(await shown('projector_off')).toEqual([]);
  await expect(card(page, 'projector_off').locator('.state')).toHaveText('Off');
  await expect(card(page, 'projector_off').locator('.pill')).toContainText('Last used');
  await card(page, 'projector').locator('[data-k=play]').click();
  await card(page, 'projector').locator('[data-k=power]').click();
  expect(await calls(page)).toEqual([['media_player.media_pause', {}], ['media_player.turn_off', {}]]);
  await page.evaluate(() => { window.setState('media_player.music', 'unavailable'); window.setState('media_player.projector', 'off'); });
  await expect(card(page, 'music').locator('.pill')).toHaveText('Offline'); // music has no switch, so this is a fault
  expect(await shown('projector')).toEqual(['power']);
  await card(page, 'projector').locator('[data-k=power]').click();
  expect(await calls(page)).toEqual([['media_player.turn_on', {}]]);
});

test('people streaming are counted, with their day', async ({ page }) => {
  await open(page, 'only=viewers');
  await expect(card(page, 'viewers').locator('.w')).toHaveText('2');
  await expect(card(page, 'viewers').locator('.pill')).toHaveText('Watching');
  expect(await card(page, 'viewers').locator('.l').getAttribute('d')).toContain('C');
  await page.evaluate(() => window.setState('sensor.viewers', '0'));
  await expect(card(page, 'viewers').locator('.pill')).toHaveText('Nobody watching');
});

test('the print follows the printer', async ({ page }) => {
  await open(page, 'only=printer');
  const it = card(page, 'printer');
  await expect(it.locator('.pill')).toHaveText('Printing · 47 min left');
  await expect(it.locator('.state')).toHaveText('62 %');
  await expect(it.locator('.cells')).toContainText('124/200');
  await page.evaluate(() => { window.setState('sensor.printer_status', 'complete'); window.setState('sensor.printer_progress', 'unknown'); });
  await expect(it.locator('.state')).toHaveText('Finished');
  await page.evaluate(() => window.setState('sensor.printer_status', 'unavailable'));
  await expect(it.locator('.pill')).toHaveText('Offline');
  await expect(it.locator('.cells')).toBeEmpty();
});

test('a door opens on screen, and an unknown state is not a closed door', async ({ page }) => {
  await open(page, 'only=door');
  const door = card(page, 'door');
  await expect(door.locator('.state')).toHaveText('Closed');
  await page.evaluate(() => window.setState('binary_sensor.door', 'on'));
  await expect(door.locator('.state')).toHaveText('Open');
  await expect(door.locator('.pill')).toContainText('(1 min)'); // not since the last time in the history
  await expect(door.locator('ha-card')).toHaveClass('on open');
  await page.evaluate(() => { document.querySelector('[data-scene=door]').loaded([{ a: Date.now() - 24 * 3600e3, b: Infinity }]); window.setState('binary_sensor.door', 'on', { n: 1 }); });
  await expect(door.locator('.hum')).toBeEmpty(); // open since yesterday is not "not opened today"
  await page.evaluate(() => window.setState('binary_sensor.door', 'unknown'));
  await expect(door.locator('.state')).toHaveText('–');
  await expect(door.locator('.pill')).toHaveText('Offline');
});

test('a power reading does not restart the animations', async ({ page }) => {
  await open(page, 'only=washer');
  const same = await page.evaluate(() => {
    const root = document.querySelector('[data-scene=washer]').shadowRoot, orb = root.querySelector('.orb');
    window.setState('sensor.washer_power', '431');
    return [orb === root.querySelector('.orb'), root.querySelector('.num').textContent];
  });
  expect(same).toEqual([true, '431']);
});

test('no button of the car sends anything with one tap', async ({ page }) => {
  await page.clock.install();
  await open(page, 'only=car,car_body,car_charge,car_climate');
  for (const id of ['car', 'car_body', 'car_charge', 'car_climate']) {
    const buttons = card(page, id).locator('button:visible');
    for (let i = 0; i < await buttons.count(); i++) {
      await buttons.nth(i).click();
      await page.clock.runFor(1000);
      expect([id, i, await calls(page)]).toEqual([id, i, []]);
      await page.clock.runFor(20000);
    }
    await expect(card(page, id).locator('.ask')).toHaveCount(0);
  }
});

test('the second tap sends the order, a double tap does not', async ({ page }) => {
  await open(page, 'only=car_body');
  const unlock = card(page, 'car_body').getByText('Unlock').locator('..'), lock = card(page, 'car_body').getByText('Lock', { exact: true }).locator('..');
  await unlock.dblclick();
  expect(await calls(page)).toEqual([]);
  await expect(unlock).toHaveClass(/ask/);
  // Asking on another button takes the question away from the first.
  await lock.click();
  await expect(unlock).not.toHaveClass(/ask/);
  await page.waitForTimeout(500);
  await lock.click();
  expect(await targets(page)).toEqual([['lock.lock', {}, 'lock.car']]);
  await expect(lock).not.toHaveClass(/ask/);
});

test('the limit, the temperature and the seats are sent by their button', async ({ page }) => {
  await open(page, 'only=car_charge,car_climate');
  const limit = card(page, 'car_charge').locator('[data-k=limit]'), climate = card(page, 'car_climate');
  await limit.locator('input').fill('90');
  await climate.locator('.more').click();
  await climate.locator('select').first().selectOption('low');
  await page.waitForTimeout(1200);
  expect(await calls(page)).toEqual([]);
  await limit.locator('.apply').click();
  await climate.locator('.ctl .apply').click();
  await climate.locator('.save').click();
  expect(await targets(page)).toEqual([['number.set_value', { value: 90 }, 'number.ev_limit'], ['climate.set_temperature', { temperature: 21.5 }, 'climate.car'], ['select.select_option', { option: 'low' }, 'select.car_left']]);
});

test('several seats are sent together, and only the seats', async ({ page }) => {
  await open(page, 'only=car_climate');
  const climate = card(page, 'car_climate');
  await page.evaluate(() => { window.opened = 0; document.addEventListener('hass-more-info', () => { window.opened++; }); });
  await climate.locator('select').nth(0).selectOption('low');
  await climate.locator('select').nth(1).selectOption('medium');
  await climate.locator('.save').click();
  expect(await targets(page)).toEqual([['select.select_option', { option: 'low' }, 'select.car_left'], ['select.select_option', { option: 'medium' }, 'select.car_right']]);
  expect(await page.evaluate(() => window.opened)).toBe(0);
});

test('a proposal is gone when the page comes back', async ({ page }) => {
  await open(page, 'only=car_charge,car_climate');
  await card(page, 'car_climate').locator('.more').click();
  await card(page, 'car_charge').locator('[data-k=limit] input').fill('90');
  await page.evaluate(() => { for (const el of document.querySelectorAll('[data-scene]')) { const at = el.parentNode; el.remove(); at.append(el); } });
  await expect(card(page, 'car_climate').locator('.ctl .apply')).toBeHidden();
  await expect(card(page, 'car_charge').locator('[data-k=limit] .apply')).toBeHidden();
});

test('missing readings of a car are not good news', async ({ page }) => {
  await open(page, 'only=car,car_body,car_charge');
  await page.evaluate(() => {
    for (const id of ['binary_sensor.door_fl', 'binary_sensor.car_trunk']) window.setState(id, 'off');
    window.setState('sensor.tyre_rl', '2.9'); window.setState('sensor.car_km', 'unavailable'); window.setState('sensor.ev_night', '212000', { unit_of_measurement: 'Wh' });
  });
  const pill = card(page, 'car_body').locator('.pill');
  await expect(pill).toHaveText('All closed');
  await page.evaluate(() => window.setState('binary_sensor.car_windows', 'unavailable'));
  await expect(pill).toHaveText('No data');
  await expect(card(page, 'car').locator('.trip')).toContainText('338 km');
  await expect(card(page, 'car_charge').locator('.cells')).toContainText('273 kWh');
});

test('a car without a status shows when it was read', async ({ page }) => {
  await open(page, 'only=car_plain,car_climate_plain');
  const car = card(page, 'car_plain'), climate = card(page, 'car_climate_plain');
  await expect(car.locator('.pill')).toContainText('Parked · last data: ');
  await expect(car.locator('.hum')).toHaveText('Away from home');
  await expect(car.locator('.cells div')).toHaveCount(3);
  await page.evaluate(() => window.setState('binary_sensor.ev3_engine', 'on'));
  await expect(car.locator('.pill')).toHaveText('Driving');
  await expect(climate.locator('.num')).toHaveText('Off');
  await expect(climate.locator('.sets')).toHaveText('Left seatOffWheelOn');
  await climate.locator('.pow').click();
  await page.waitForTimeout(500);
  await climate.locator('.pow').click();
  expect(await targets(page)).toEqual([['climate.set_hvac_mode', { hvac_mode: 'auto' }, 'climate.ev3']]);
  await expect(climate.locator('.num')).toHaveText('On');
});

test('small readings, unknown climate and a summary sensor', async ({ page }) => {
  await open(page, 'only=car_plain,car_climate_plain,car_body');
  await page.evaluate(() => {
    window.setState('sensor.ev3_use', '0.04'); window.setState('climate.ev3', 'unavailable'); window.setState('binary_sensor.car_windows', 'on');
    const el = document.querySelector('[data-scene=car_body]'); el.setConfig({ ...el._config, doors_entity: 'binary_sensor.car_windows' });
  });
  await expect(card(page, 'car_plain').locator('.cells')).toContainText('0.04');
  await expect(card(page, 'car_climate_plain').locator('.num')).toHaveText('–');
  await expect(card(page, 'car_body').locator('.part').first()).toHaveText('Doors1 open');
});

test('a car without network shows its last values, with their date', async ({ page }) => {
  await open(page, 'only=car_away');
  await expect(card(page, 'car_away').locator('.pill')).toContainText('Offline · last data: yesterday');
  await expect(card(page, 'car_away').locator('.num')).toHaveText('31');
});

test('a car photo that does not load leaves the icon', async ({ page }) => {
  await page.route('**/broken.webp', (r) => r.abort());
  await open(page, 'only=car');
  const set = (picture) => page.evaluate((p) => { const el = document.querySelector('[data-scene=car]'); el.setConfig({ ...el._config, picture: p }); }, picture);
  await set('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"/>');
  await expect(card(page, 'car').locator('.scene img')).toBeVisible();
  await expect(card(page, 'car').locator('.orb')).toBeHidden();
  await set('/broken.webp');
  await expect(card(page, 'car').locator('.orb')).toBeVisible();
  await expect(card(page, 'car').locator('.scene img')).toBeHidden();
});

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 500 } });
  async function swipe(page, locator, dx, dy, steps = 10) {
    await locator.scrollIntoViewIfNeeded();
    const cdp = await page.context().newCDPSession(page), b = await locator.boundingBox();
    const x = b.x + b.width * 0.4, y = b.y + b.height / 2, from = await page.evaluate(() => scrollY);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / steps, y: y + (dy * i) / steps }] }); await page.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(400);
    return { scrolled: Math.abs((await page.evaluate(() => scrollY)) - from), sent: await calls(page) };
  }
  for (const [id, service] of [['blind', 'cover.set_cover_position'], ['panels', 'light.turn_on'], ['music', 'media_player.volume_set']]) {
    test(`${id}: scrolling the page over the slider never sends an order`, async ({ page }) => {
      await open(page, 'only=washer,blind,panels,purifier,music,desk');
      const slider = card(page, id).locator('input'), before = await slider.inputValue();
      // A flick lifts the finger before the slider is restored, a slow swipe after it.
      for (const [dx, dy, steps] of [[0, -150, 10], [0, -60, 3], [-50, -150, 10], [0, 60, 3], [0, 100, 10]]) {
        const { scrolled, sent } = await swipe(page, slider, dx, dy, steps);
        expect(scrolled).toBeGreaterThan(20);
        expect(sent).toEqual([]);
        expect(await slider.inputValue()).toBe(before);
      }
    });
    test(`${id}: dragging the slider sends one order`, async ({ page }) => {
      await open(page, 'only=washer,blind,panels,purifier,music,desk');
      const { sent } = await swipe(page, card(page, id).locator('input'), 60, 5);
      expect(sent).toHaveLength(1);
      expect(sent[0][0]).toBe(service);
    });
  }
  test('scrolling over the desk buttons does not move it', async ({ page }) => {
    await open(page, 'only=washer,desk,panels,purifier');
    expect((await swipe(page, card(page, 'desk').locator('[data-h=open_cover]'), 0, -150)).sent).toEqual([]);
  });
});
