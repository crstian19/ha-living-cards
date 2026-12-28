import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { localeKey, STRINGS, translator } from '../../src/i18n.js';

test('every language has the same texts with the same placeholders', () => {
  const shape = (s) => Object.fromEntries(Object.entries(s).sort().map(([k, v]) => [k, (v.match(/\{\w+\}/g) || []).sort()]));
  for (const strings of Object.values(STRINGS)) expect(shape(strings)).toEqual(shape(STRINGS.en));
});
test('every text used by a card exists', () => {
  const dir = `${import.meta.dir}/../../src/cards/`;
  for (const file of readdirSync(dir)) for (const [, id] of readFileSync(dir + file, 'utf8').matchAll(/\bt\('(\w+)'/g)) expect(STRINGS.en, `${file}: ${id}`).toHaveProperty(id);
});
test('language: card option, then the user, then English', () => {
  const hass = { language: 'es' };
  expect(translator(localeKey({}, hass)).t('today')).toBe('Hoy');
  expect(translator(localeKey({ language: 'en' }, hass)).t('today')).toBe('Today');
  expect(translator(localeKey({}, { language: 'fi' })).t('today')).toBe('Today');
  expect(translator(localeKey({}, {})).t('filter_left', { n: 5 })).toBe('5 % left');
});
test('times', () => {
  const now = new Date(2026, 11, 28, 1).getTime(), at = (...x) => new Date(2026, 11, ...x).getTime();
  const { when, day, hm } = translator('en|24');
  expect([when(at(28, 0, 5), now), when(at(28, 0, 5), now, true), when(at(27, 23), now), when(at(26, 18), now)]).toEqual(['today at 00:05', '00:05', 'yesterday at 23:00', 'Dec 26, 18:00']);
  expect([28, 29, 30].map((d) => day(new Date(2026, 11, d, 12).toISOString(), now))).toEqual(['Today', 'Tomorrow', 'Wed']);
  expect(hm(at(28, 9, 5))).toBe('09:05');
  expect(translator('en|12').hm(at(28, 9, 5))).toMatch(/^9:05\sAM$/);
});
test('money uses the currency of the home unless the card sets one', () => {
  expect(translator('en|24', 'GBP').money(1.5)).toBe('£1.50');
  expect(translator('en|24', 'GBP').money(1.5, 'USD')).toBe('$1.50');
});
