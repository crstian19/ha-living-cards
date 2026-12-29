import { describe, expect, test } from 'bun:test';
import { airQuality } from '../../src/air.js';
import { costOf, levelOf, phaseOf, riseOf, withLive } from '../../src/cards/appliance.js';
import { batteryColor, sortBatteries } from '../../src/cards/battery.js';
import { blindText } from '../../src/cards/blind.js';
import { dehumidifierPhase } from '../../src/cards/dehumidifier-orb.js';
import { isNight, upcoming } from '../../src/cards/forecast.js';
import { stepTarget } from '../../src/cards/heating.js';
import { mediaPhase } from '../../src/cards/media.js';
import { METRICS, sparkline } from '../../src/cards/metric.js';
import { DEFAULT_LAYOUT, paletteOf, panelShapes } from '../../src/cards/nanoleaf.js';
import { daysAgo, problemsOf, soilPath } from '../../src/cards/plant.js';
import { printerPhase } from '../../src/cards/printer.js';
import { activeChip, spinOf } from '../../src/cards/purifier.js';
import { lockedState, openState, tyreRange, tyreState } from '../../src/cards/car-body.js';
import { chargePhase, chargeSums } from '../../src/cards/car-charge.js';
import { airMode } from '../../src/cards/car-climate.js';
import { deskPosition } from '../../src/cards/standing-desk.js';
import { cleanOrder, lifeOf, pretty } from '../../src/cards/vacuum.js';
import { checkActions } from '../../src/actions.js';
import { carPhase, hoursLeft } from '../../src/car.js';
import { clip, DAY, findCycles, hourlyMax, knownStates, livePeriods, periodsOf, readings, stepPath } from '../../src/history.js';
import { touchIntent } from '../../src/range.js';

const MIN = 60e3, HOUR = 60 * MIN;
const bucket = (minute, max) => ({ start: minute * MIN, max });

describe('cycles', () => {
  test('a short pause stays in one cycle', () => expect(findCycles([bucket(0, 9), bucket(5, 0), bucket(10, 0), bucket(15, 9)], 5)).toEqual([{ a: 0, b: 20 * MIN }]));
  test('a long pause splits cycles', () => expect(findCycles([bucket(0, 9), bucket(5, 0), bucket(10, 0), bucket(15, 0), bucket(20, 9)], 5)).toHaveLength(2));
  test('idle and missing buckets are ignored, the exact threshold counts', () => {
    expect(findCycles([bucket(0, 4.9), bucket(5, null), { start: 0 }], 5)).toEqual([]);
    expect(findCycles([bucket(0, 5)], 5)).toHaveLength(1);
  });
  test('periods come from a state history', () => {
    expect(periodsOf([{ s: 'off', lu: 0 }, { s: 'heating', lu: 10 }, { s: 'idle', lu: 20 }, { s: 'heating', lu: 30 }], 'heating', 99e3)).toEqual([{ a: 10e3, b: 20e3 }, { a: 30e3, b: 99e3 }]);
    expect(periodsOf([], 'heating', 1)).toEqual([]);
    expect(clip([{ a: 1, b: Infinity }], 5)).toEqual([{ a: 1, b: 5 }]);
  });
});

describe('appliance', () => {
  const tariff = { cheap_from: 12, cheap_to: 18, cheap_price: 0.09, price: 0.165 };
  test.each([[11, 0.165], [12, 0.09], [17, 0.09], [18, 0.165]])('one kWh at %d h costs %d', (hour, price) => expect(costOf([{ start: new Date(2026, 11, 5, hour).getTime(), change: 1 }], tariff)).toBe(price));
  test.each([[21, 0.3], [22, 0.1], [0, 0.1], [7, 0.1], [8, 0.3]])('a cheap period over midnight: %d h costs %d', (hour, price) => expect(costOf([{ start: new Date(2026, 11, 5, hour).getTime(), change: 1 }], { cheap_from: 22, cheap_to: 8, cheap_price: 0.1, price: 0.3 })).toBe(price));
  test('live energy adds growth and ignores resets and missing readings', () => {
    const hours = [{ start: 0, change: 1, state: 10 }];
    expect(withLive(hours, 10.5, 9).at(-1)).toEqual({ start: 9, change: 0.5 });
    for (const reading of [10, 3, NaN]) expect(withLive(hours, reading, 9)).toHaveLength(1);
    expect(withLive([], 5, 9)).toEqual([]);
  });
  test.each([
    ['wash', 1460, {}, 'heat'], ['wash', 999, {}, 'spin'], ['wash', 149, {}, 'wash'], ['cook', 1600, {}, 'cook'], ['', 50, {}, 'run'],
    ['wash', 0, { active: false, doneAgo: 59 * MIN }, 'done'], ['wash', 0, { active: false, doneAgo: 60 * MIN }, 'off'], ['wash', 0, { active: false, doneAgo: Infinity }, 'off'],
    ['water', 2, { always: true }, 'water'], ['water', 0, { always: true }, 'off'], ['wash', 0, { lost: true }, 'lost'],
  ])('effect %p at %d W with %p plays %p', (effect, watts, extra, phase) => expect(phaseOf(effect, watts, { lost: false, active: true, always: false, doneAgo: 0, ...extra })).toBe(phase));
  test('water level follows the usual length of a cycle', () => {
    const cycles = [{ a: 0, b: 90 * MIN }, { a: 0, b: 5 * MIN }, { a: 200 * MIN, b: 245 * MIN }];
    expect([45 * MIN, 1, 900 * MIN].map((x) => levelOf(cycles, x))).toEqual([50, 18, 90]);
  });
  test('bubbles stay under the surface', () => { for (let l = 18; l <= 90; l++) expect(riseOf(l) + 10).toBeLessThanOrEqual(Math.max(14, l * 0.76 + 0.5)); });
});

test('dehumidifier phases', () => {
  const phase = (x) => dehumidifierPhase({ state: 'on', tank: 'off', watts: 200, clothes: 'off', ...x });
  expect([{}, { clothes: 'on' }, { watts: 99 }, { tank: 'on' }, { state: 'off', tank: 'on' }, { state: 'off' }, { state: 'unavailable' }, { state: undefined }].map(phase)).toEqual(['dry', 'clothes', 'idle', 'full', 'full', 'off', 'lost', 'lost']);
});

test('heating target steps by half a degree inside the limits', () => {
  const step = (value, delta) => stepTarget(value, delta, 7, 30);
  expect([step(23.5, 1), step(23.5, -1), step(21.3, 1), step(21.3, -1), step(30, 1), step(7, -1)]).toEqual([24, 23, 21.5, 21, 30, 7]);
  for (let v = 7; v <= 30; v += 0.1) {
    expect(step(v, 1)).toBeGreaterThanOrEqual(v - 1e-6);
    expect(step(v, -1)).toBeLessThanOrEqual(v + 1e-6);
    expect((step(v, 1) * 2) % 1).toBe(0);
  }
});

test('batteries are sorted, filtered and keep unknown ones last', () => {
  const list = [90, NaN, 23, 30, 31].map((level) => ({ level }));
  expect(sortBatteries(list).map((x) => x.level)).toEqual([23, 30, 31, 90, NaN]);
  expect(sortBatteries(list, 30).map((x) => x.level)).toEqual([23, 30]);
  expect(batteryColor(20)).not.toBe(batteryColor(21));
});

describe('forecast', () => {
  test('shows every other hour from the next one', () => {
    const now = new Date(2026, 11, 28, 15).getTime();
    const hours = upcoming(Array.from({ length: 20 }, (_, i) => ({ datetime: new Date(now + (i - 2) * HOUR).toISOString() })), now);
    expect(hours.map((x) => (Date.parse(x.datetime) - now) / HOUR)).toEqual([1, 3, 5, 7, 9, 11]);
  });
  test('night follows sunrise and sunset', () => {
    const sun = { next_rising: new Date(2026, 11, 29, 8, 17).toISOString(), next_setting: new Date(2026, 11, 28, 17, 54).toISOString() };
    expect([3, 8, 9, 17, 18, 23].map((h) => isNight(new Date(2026, 11, 28, h).toISOString(), sun))).toEqual([true, true, false, false, true, true]);
    expect(isNight(new Date().toISOString(), undefined)).toBe(false);
  });
});

test('blind text', () => {
  expect([0, 1, 30, 50, 70, 99, 100].map((p) => blindText('open', p))).toEqual(['blind_closed', 'blind_mostly_closed', 'blind_mostly_closed', 'blind_half', 'blind_mostly_open', 'blind_mostly_open', 'blind_open']);
  expect([blindText('opening', 5), blindText('closing', 5)]).toEqual(['going_up', 'going_down']);
});

test('air quality bands', () => expect([5, 6, 15, 16, 50, 51, 90, 91, 140, 141, NaN].map((x) => airQuality(x)[0])).toEqual(['q_very_good', 'q_good', 'q_good', 'q_medium', 'q_medium', 'q_poor', 'q_poor', 'q_very_poor', 'q_very_poor', 'q_extremely_poor', 'no_data']));

test('fan speed and active chip', () => {
  let last = 9;
  for (let rpm = 0; rpm <= 2500; rpm += 50) { const turn = spinOf(rpm); expect(turn <= last && turn >= 0.5 && turn <= 4).toBe(true); last = turn; }
  const speeds = [25, 50, 75, 100];
  expect([activeChip(false, 'Auto', 50, speeds), activeChip(true, 'Auto', 4, speeds), activeChip(true, null, 52, speeds), activeChip(true, null, 0, speeds)]).toEqual([null, 'Auto', 50, null]);
});

test('metric verdicts', () => {
  const verdict = (kind, values) => values.map((v) => METRICS[kind].level(v)[0]);
  expect(verdict('temperature', [17.9, 18, 20, 25, 27])).toEqual(['m_cold', 'm_cool', 'm_comfortable', 'm_warm', 'm_hot']);
  expect(verdict('humidity', [29, 60, 61, 70])).toEqual(['m_dry', 'm_fine', 'm_humid', 'm_very_humid']);
  expect(verdict('co2', [799, 800, 1200])).toEqual(['m_fresh_air', 'm_stuffy', 'm_ventilate']);
  for (const kind of Object.keys(METRICS)) expect(verdict(kind, [NaN])).toEqual(['no_data']);
});

test('sparkline stays inside its box', () => {
  expect([sparkline([], 200, 46), sparkline([1], 200, 46)]).toEqual(['', '']);
  for (const values of [[5, 5, 5], [1, 9, 3], [-4, 2]]) {
    const ys = [...sparkline(values, 200, 46).matchAll(/,(-?[\d.]+)/g)].map((m) => Number(m[1]));
    expect(ys.length > 0 && ys.every((y) => y >= 0 && y <= 46)).toBe(true);
  }
});

describe('nanoleaf', () => {
  const wall = [[2, 0, true], [2, 1, false], [1, 1, true], [1, 2, false], [4.5, 0.5, false], [3.5, 0.5, true], [3.5, 1.5, false], [2.5, 1.5, true], [2.5, 2.5, false]];
  test.each([['default', DEFAULT_LAYOUT], ['shifted strips', wall]])('%s panels are equilateral, inside the drawing and do not overlap', (_, layout) => {
    const shapes = panelShapes(layout, 100, 0), points = shapes.panels.map((p) => p.points.split(' ').map((q) => q.split(',').map(Number)));
    for (const [x, y] of points.flat()) expect(x >= 0 && x <= shapes.w && y >= 0 && y <= shapes.h).toBe(true);
    for (const p of points) for (let i = 0; i < 3; i++) expect(Math.hypot(p[i][0] - p[(i + 1) % 3][0], p[i][1] - p[(i + 1) % 3][1])).toBeCloseTo(100, 0);
    const centers = points.map((p) => [0, 1].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3));
    for (let i = 0; i < centers.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(centers[i][0] - centers[j][0], centers[i][1] - centers[j][1])).toBeGreaterThan(57);
  });
  test('unknown scenes get a stable palette', () => {
    expect(paletteOf('Something new')).toEqual(paletteOf('Something new'));
    expect(paletteOf('Something new')).toHaveLength(3);
  });
});

test('desk position is monotonic and clamped', () => {
  expect([72.52, 113.11, 200, 0].map((cm) => deskPosition(cm, 62, 127))).toEqual([16, 79, 100, 0]);
  let last = -1;
  for (let cm = 60; cm < 130; cm += 0.3) { const p = deskPosition(cm, 62, 127); expect(Number.isInteger(p) && p >= last && p <= 100).toBe(true); last = p; }
});

test('a page scroll that starts on a slider is not a slider gesture', () => {
  for (let d = 9; d < 400; d += 7) {
    expect([touchIntent(0, -d, false), touchIntent(d / 2, d, false), touchIntent(-d, d / 3, false), touchIntent(d, 0, true)]).toEqual([false, false, true, false]);
  }
  expect(touchIntent(2, 3, false)).toBe(true);
});

describe('plant', () => {
  const problem = (...x) => ({ problems: x.map(([sensor_type, status]) => ({ sensor_type, status })) });
  test('water comes first, and both readings of light are one problem', () => {
    expect(Object.entries(problemsOf(problem(['conductivity', 'Low'], ['illuminance', 'Low'], ['dli', 'Low'], ['moisture', 'High'])))).toEqual([['moisture', 'high'], ['light', 'low'], ['food', 'low']]);
  });
  test('the list of problems wins over the status, which is low every night', () => {
    expect(problemsOf({ ...problem(['conductivity', 'Low']), illuminance_status: 'Low', dli_status: 'Low' })).toEqual({ food: 'low' });
  });
  test('without the list the statuses count, except the light of this moment', () => {
    expect(problemsOf({ moisture_status: 'Low', illuminance_status: 'Low', temperature_status: 'ok', dli_status: null })).toEqual({ moisture: 'low' });
    expect(problemsOf({})).toEqual({});
  });
  test('the line is placed by time and skips what is missing', () => {
    expect(soilPath([{ start: -5, mean: 9 }, { start: 0, mean: 0 }, { start: 5, mean: null }, { start: 10, mean: 50 }, { start: 20, mean: 300 }], 0, 20, 100, 200, 40)).toBe('M0,40L100,20L200,0');
  });
  test('days are counted by the calendar, not by 24 hours', () => {
    const at = (...x) => new Date(2026, ...x).getTime();
    expect(daysAgo(at(11, 28, 23), at(11, 29, 1))).toBe(1);
    expect(daysAgo(at(11, 29, 0, 5), at(11, 29, 23))).toBe(0);
    expect(daysAgo(at(2, 28, 12), at(2, 30, 12))).toBe(2); // the clocks change in between
  });
});

describe('vacuum', () => {
  test('without rooms it cleans everything', () => {
    expect(cleanOrder([])).toEqual(['start', {}]);
    expect(cleanOrder([5, 2])).toEqual(['send_command', { command: 'app_segment_clean', params: [{ segments: [5, 2], repeat: 1 }] }]);
  });
  test('the life of a part stays between 0 and 100', () => expect([lifeOf(-9, 30), lifeOf(75, 150), lifeOf(400, 300)]).toEqual([0, 50, 100]));
  test('an option without a text is still readable', () => expect(pretty('extra_deep_wash')).toBe('Extra deep wash'));
});

test('a projector without network is off, but music without network is a fault', () => {
  expect(['projector', 'tv', 'music'].map((k) => mediaPhase('unavailable', k))).toEqual(['off', 'off', 'lost']);
  expect(['on', 'idle', 'playing', 'buffering', 'paused', 'standby', 'off', 'unknown'].map((s) => mediaPhase(s, 'tv'))).toEqual(['idle', 'idle', 'playing', 'playing', 'paused', 'off', 'off', 'off']);
});

test('the printer status is understood in the words of each brand', () => {
  const words = {
    printing: ['printing', 'Printing', 'running', 'print_started', 'resuming', 'exposing'], preparing: ['preheating', 'preheating_completed', 'homing', 'homing_completed', 'leveling', 'prepare', 'slicing', 'file_transferring', 'loading_unloading'],
    paused: ['paused', 'pausing', 'pause'], done: ['complete', 'completed', 'print_complete', 'finish', 'finished'], failed: ['stopped', 'stopping', 'error', 'failed', 'cancelled'], idle: ['idle', 'standby', 'ready', 'operational', 'unknown'], lost: ['unavailable', 'offline', 'Offline', 'disconnected', '', undefined],
  };
  for (const [phase, all] of Object.entries(words)) for (const word of all) expect([word, printerPhase(word)]).toEqual([word, phase]);
});

test('periods can match more than one state', () => {
  const history = [{ s: 'off', lu: 0 }, { s: 'on', lu: 10 }, { s: 'playing', lu: 20 }, { s: 'off', lu: 30 }];
  expect(periodsOf(history, (x) => x !== 'off', 40e3)).toEqual(periodsOf([{ s: 'off', lu: 0 }, { s: 'on', lu: 10 }, { s: 'off', lu: 30 }], 'on', 40e3));
});

test('each hour keeps its highest value, also when it did not change', () => {
  const at = (h) => h * 3600, day = 24 * 3600e3;
  const hours = hourlyMax([{ s: '0', lu: at(0) }, { s: '3', lu: at(2.2) }, { s: '1', lu: at(2.4) }, { s: 'unavailable', lu: at(5) }], day);
  expect(hours).toHaveLength(24);
  expect(hours.slice(0, 7)).toEqual([0, 0, 3, 1, 1, 0, 0]);
  expect(hourlyMax([], day)).toEqual(Array(24).fill(0));
});

describe('the current state corrects a late history', () => {
  const now = 10 * DAY, min = 60e3, old = { a: now - 360 * min, b: now - 355 * min };
  test('just opened, before the history knows', () => expect(livePeriods([old], true, now - min, now)).toEqual([old, { a: now - min, b: now }]));
  test('just closed, before the history knows', () => expect(livePeriods([{ a: old.a, b: Infinity }], false, now - 5 * min, now)).toEqual([{ a: old.a, b: now - 5 * min }]));
  test('a restart does not change since when it is open', () => expect(livePeriods([{ a: old.a, b: Infinity }], true, now - min, now)).toEqual([{ a: old.a, b: now }]));
  test('open for days', () => expect(livePeriods([{ a: now - DAY, b: Infinity }], true, now - 3 * DAY, now)[0].a).toBe(now - 3 * DAY));
  test('no history yet', () => { expect(livePeriods(undefined, true, 5, now)).toEqual([{ a: 5, b: now }]); expect(livePeriods(undefined, false, 5, now)).toEqual([]); });
  test('losing the sensor does not open the door twice', () => {
    const rows = ['off', 'on', 'unavailable', 'on', 'off'].map((s, i) => ({ s, lu: i }));
    expect(periodsOf(knownStates(rows), 'on', Infinity)).toEqual([{ a: 1000, b: 4000 }]);
  });
});

describe('car', () => {
  const st = (state, id = 'binary_sensor.x') => ({ state, entity_id: id });
  test('what it is doing', () => {
    for (const [word, power, phase] of [['online', 0, 'parked'], ['driving', 0, 'driving'], ['Charging', 0, 'charging'], ['online', 7, 'charging'], ['asleep', 0, 'asleep'], ['suspended', NaN, 'asleep'], ['offline', 0, 'away'], ['offline', 7.2, 'away'], ['unavailable', NaN, 'away'], [undefined, NaN, 'parked']]) expect([word, carPhase(word, power)]).toEqual([word, phase]);
  });
  test('nothing known is never shown as closed or locked', () => {
    expect(openState([st('unknown'), undefined])).toBe(null);
    expect(lockedState(st('unknown'))).toBe(null);
    expect(lockedState(undefined)).toBe(null);
  });
  test('open parts are counted', () => expect(openState([st('on'), st('off'), st('open'), st('unavailable')])).toEqual({ open: 2, of: 3 }));
  test('a part that is missing is not closed, one that moves is not closed', () => {
    expect(openState([st('off'), st('unavailable')])).toBe(null);
    expect(openState([st('opening', 'cover.boot')])).toEqual({ open: 1, of: 1 });
    expect(openState([st('closed'), st('off')])).toEqual({ open: 0, of: 2 });
  });
  test('units', () => {
    expect(tyreState(42, tyreRange('psi'))).toBe('fine'); expect(tyreState(30, tyreRange('psi'))).toBe('low'); expect(tyreState(290, tyreRange('kPa'))).toBe('fine');
    expect(hoursLeft({ state: '90', attributes: { unit_of_measurement: 'min' } })).toBe(1.5); expect(hoursLeft(st('2'))).toBe(2);
  });
  test('a lock sensor is on when it is not locked', () => {
    expect([lockedState(st('on')), lockedState(st('off'))]).toEqual([false, true]);
    expect(['locked', 'unlocked', 'locking', 'jammed', 'open'].map((x) => lockedState(st(x, 'lock.car')))).toEqual([true, false, false, false, false]);
  });
  test('tyres', () => expect([2.4, 2.5, 3.3, 3.4, NaN].map((v) => tyreState(v, [2.5, 3.3]))).toEqual(['low', 'fine', 'fine', 'high', 'none']));
  test('charge', () => {
    expect(chargePhase(st('unknown'), 0, st('off'))).toBe('unplugged');
    expect(chargePhase(st('disconnected'), 0, undefined)).toBe('unplugged');
    expect(chargePhase(st('complete'), 0, st('on'))).toBe('done');
    expect(chargePhase(st('stopped'), 0, undefined)).toBe('plugged');
    expect(chargePhase(undefined, 3, undefined)).toBe('charging');
    expect(chargePhase(st('on'), NaN, undefined)).toBe('charging');
    expect(chargePhase(st('off'), NaN, undefined)).toBe('unplugged');
    expect(chargePhase(st('charging'), 7, undefined, true)).toBe('plugged');
  });
  test('each tariff has its price', () => {
    const days = [[{ start: 0, change: 10 }, { start: 50, change: 5 }], [{ start: 50, change: 2 }]];
    const { today, month } = chargeSums([{ price: 0.1 }, { price: 0.2 }], days, 50, 0);
    expect(today.kwh).toBe(7); expect(today.cost).toBeCloseTo(0.9); expect(month.kwh).toBe(17); expect(month.cost).toBeCloseTo(1.9);
    expect(chargeSums([{}], [undefined], 0, 0).today).toEqual({ kwh: 0, cost: 0 });
  });
  test('air', () => expect([airMode(false, 5, 21), airMode(true, 5, 21), airMode(true, 40, 21), airMode(true, 20.5, 21), airMode(true, NaN, 21)]).toEqual(['off', 'heat', 'cool', 'keep', 'keep']));
  test('a wrong action is refused when the card is set up', () => {
    for (const bad of [{}, [{ name: 'x', action: 'lock.lock' }], [{ name: 'x', entity: 'lock.x', action: 'lock' }]]) expect(() => checkActions(bad)).toThrow();
  });
  test('the week goes in steps and starts before the window', () => {
    expect(stepPath([{ at: -5, v: 50 }, { at: 5, v: 100 }], 0, 10, 100, 40)).toBe('M0,20H50V0H100');
    expect(stepPath([], 0, 10, 100, 40)).toBe('');
    expect(readings([{ s: 'unknown', lu: 1 }, { s: '40', lu: 2 }])).toEqual([{ at: 2000, v: 40 }]);
  });
});
