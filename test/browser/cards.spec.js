import { expect, test } from '@playwright/test';
import { SCENES } from '../../demo/scenes.js';
import { STRINGS } from '../../src/i18n.js';

const card = (page, id) => page.locator(`[data-scene="${id}"]`);
const calls = (page) => page.evaluate(() => window.calls.splice(0).map(({ service, data }) => [service, data]));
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
      const pairs = ['temperature.humidity', 'co2.pm25'], alone = ids.filter((id) => !pairs.join('.').split('.').includes(id));
      const errors = await open(page, `lang=${lang}&only=${[...pairs, ...alone].join(',')}`);
      expect(errors).toEqual([]);
      const problems = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('[data-scene]')) {
          const box = el.getBoundingClientRect(), text = el.shadowRoot.querySelector('ha-card').textContent;
          if (/undefined|NaN|\{|null/.test(text)) out.push(`${el.dataset.scene}: ${text}`);
          for (const n of el.shadowRoot.querySelectorAll('.pill,.name,.w,.cells b,.cells span,.top span,.days span,button')) {
            if (n.closest('.fx2')) continue;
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

test('cards are registered for the card picker', async ({ page }) => {
  await open(page, 'only=washer');
  const cards = await page.evaluate(() => window.customCards.map((c) => ({ ...c, element: !!customElements.get(c.type) })));
  expect(cards).toHaveLength(12);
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

test('a power reading does not restart the animations', async ({ page }) => {
  await open(page, 'only=washer');
  const same = await page.evaluate(() => {
    const root = document.querySelector('[data-scene=washer]').shadowRoot, orb = root.querySelector('.orb');
    window.setState('sensor.washer_power', '431');
    return [orb === root.querySelector('.orb'), root.querySelector('.num').textContent];
  });
  expect(same).toEqual([true, '431']);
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
  for (const [id, service] of [['blind', 'cover.set_cover_position'], ['panels', 'light.turn_on']]) {
    test(`${id}: scrolling the page over the slider never sends an order`, async ({ page }) => {
      await open(page, 'only=washer,blind,panels,purifier,desk');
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
      await open(page, 'only=washer,blind,panels,purifier,desk');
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
