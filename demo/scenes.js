// A made-up home. Every scene is one card config plus the entity states behind it.
const MIN = 60e3, HOUR = 60 * MIN;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const st = (state, attributes = {}, since = HOUR) => ({ state: String(state), attributes, last_changed: ago(since) });

const tariff = { price: 0.21, cheap_from: 0, cheap_to: 8, cheap_price: 0.11 };
const washer = (id, watts, since) => ({
  type: 'appliance', config: { name: 'Washing machine', icon: 'mdi:washing-machine', effect: 'wash', use: 'wash', uses: 'washes', running: 'Washing', finished: 'Finished', power_entity: `sensor.${id}_power`, energy_entity: `sensor.${id}_energy`, tariff },
  states: { [`sensor.${id}_power`]: st(watts, {}, since), [`sensor.${id}_energy`]: st(312.4) }, cycles: watts > 5 ? [[since / MIN, 0], [26 * 60, 25 * 60], [52 * 60, 50.5 * 60]] : [[since / MIN + 95, since / MIN], [30 * 60, 28.6 * 60]],
});
const cover = (id, name, position, state = 'open') => ({ type: 'blind', config: { entity: `cover.${id}`, name }, states: { [`cover.${id}`]: st(state, { current_position: position }) } });
const metric = (kind, value, curve) => ({ type: 'metric', config: { entity: `sensor.${kind}`, kind }, states: { [`sensor.${kind}`]: st(value) }, curve });
const EFFECTS = ['Northern Lights', 'Sundown', 'Ocean', 'Cotton Candy', 'Nightclub', 'Jungle', 'Prism', 'Blaze', 'Rain'];
const WALL = [[2, 0, true], [2, 1, false], [1, 1, true], [1, 2, false], [4.5, 0.5, false], [3.5, 0.5, true], [3.5, 1.5, false], [2.5, 1.5, true], [2.5, 2.5, false]];
const panels = (id, state, attributes = {}, layout = WALL) => ({ type: 'nanoleaf', config: { entity: `light.${id}`, name: 'Light panels', ...(layout ? { layout } : {}) }, states: { [`light.${id}`]: st(state, { effect_list: EFFECTS, ...attributes }) } });
const desk = (id, height) => ({
  type: 'standing-desk', config: { entity: `cover.${id}`, height_entity: `sensor.${id}_height`, min_height: 62, max_height: 127, presets: [{ name: 'Sit', height: 72.5 }, { name: 'Stand', height: 113 }], sitting_entity: `sensor.${id}_sitting`, standing_entity: `sensor.${id}_standing` },
  states: { [`cover.${id}`]: st('open', { current_position: 50 }), [`sensor.${id}_height`]: st(height), [`sensor.${id}_sitting`]: st(4.3), [`sensor.${id}_standing`]: st(2.1) },
});
const orb = (id, power, extra = {}) => ({
  type: 'dehumidifier-orb', config: { entity: `humidifier.${id}`, power_entity: `sensor.${id}_power`, tank_entity: `binary_sensor.${id}_tank`, clothes_entity: `input_boolean.${id}_clothes` },
  states: { [`humidifier.${id}`]: st('on', { current_humidity: 62 }), [`sensor.${id}_power`]: st(power), [`binary_sensor.${id}_tank`]: st(extra.tank || 'off'), [`input_boolean.${id}_clothes`]: st(extra.clothes || 'off') },
});

// Soil moisture falls day after day until somebody waters the plant.
const plant = (id, name, { soil, light, food, wateredDays, problems = [], lux = 5200, shape, next, picture }) => {
  const s = (key) => `sensor.${id}_${key}`, water = `event.${id}_watered`, last = Date.now() - wateredDays * 24 * HOUR;
  const at = (days) => (days <= wateredDays ? soil + ((58 - soil) * days) / wateredDays : Math.min(58, 19 + (days - wateredDays) * 3.2));
  return {
    type: 'plant', config: { entity: `plant.${id}`, ...(shape ? { shape } : {}) },
    states: {
      [`plant.${id}`]: st(problems.length ? 'problem' : 'ok', { friendly_name: name, ...(picture ? { entity_picture: picture } : {}), problems: problems.map(([sensor_type, status]) => ({ sensor_type, status })) }),
      [s('soil')]: st(soil), [s('lux')]: st(lux), [s('dli')]: st(light), [s('food')]: st(food), [water]: st(new Date(last).toISOString()),
      [s('next')]: st(new Date(Date.now() + (next ?? 3) * 24 * HOUR).toISOString(), { confident: next !== undefined }),
    },
    info: { moisture: { min: 15, max: 60, sensor: s('soil') }, illuminance: { min: 3500, max: 50000, sensor: s('lux') }, dli_24h: { min: '10.8', max: '23.4', sensor: s('dli') }, conductivity: { min: 350, max: 2000, sensor: s('food') }, care: { events: { water }, next_watering: s('next') } },
    soil: Array.from({ length: 14 * 24 }, (_, i) => ({ start: Date.now() - (14 * 24 - i) * HOUR, mean: at(14 - i / 24) })),
  };
};

const BLADES = Array.from({ length: 9 }, (_, i) => `<path d="M32 66Q${32 + (i - 4) * 6} 34 ${32 + (i - 4) * 10} ${14 + Math.abs(i - 4) * 5}" stroke="${i % 2 ? '#2e7d32' : '#7cb342'}"/>`).join('');
const PHOTO = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><radialGradient id="g" cx=".35" cy=".25"><stop stop-color="#dcedc8"/><stop offset="1" stop-color="#33691e"/></radialGradient><path d="M0 0h64v64H0z" fill="url(#g)"/><g fill="none" stroke-width="5" stroke-linecap="round">${BLADES}</g></svg>`)}`;

export const SCENES = {
  washer: washer('washer', 420, 48 * MIN),
  washer_heat: washer('washer_heat', 1850, 14 * MIN),
  washer_done: washer('washer_done', 0, 21 * MIN),
  air_fryer: { type: 'appliance', config: { name: 'Air fryer', icon: 'mdi:pot-steam', effect: 'cook', running: 'Cooking', power_entity: 'sensor.fryer_power', energy_entity: 'sensor.fryer_energy', tariff }, states: { 'sensor.fryer_power': st(1420, {}, 12 * MIN), 'sensor.fryer_energy': st(58.1) }, cycles: [[12, 0], [27 * 60, 26.6 * 60]] },
  water_filter: { type: 'appliance', config: { name: 'Water filter', icon: 'mdi:water-pump', effect: 'water', always_on: true, running: 'Standing by', power_entity: 'sensor.filter_power', energy_entity: 'sensor.filter_energy' }, states: { 'sensor.filter_power': st(3), 'sensor.filter_energy': st(9.4) } },
  heating: { type: 'heating', config: { entity: 'climate.home', action_entity: 'sensor.boiler' }, states: { 'climate.home': st('heat', { current_temperature: 20.4, temperature: 21.5, current_humidity: 48, min_temp: 7, max_temp: 30 }), 'sensor.boiler': st('heating', {}, 35 * MIN) }, history: ['idle', 'heating', [35, 0], [9 * 60, 7.5 * 60], [20 * 60, 18 * 60]] },
  blind: cover('bedroom', 'Bedroom blind', 65),
  blind_low: cover('office', 'Office blind', 25),
  purifier: { type: 'purifier', config: { entity: 'fan.purifier', pm_entity: 'sensor.pm', rpm_entity: 'sensor.rpm', filter_entity: 'sensor.filter_life' }, states: { 'fan.purifier': st('on', { preset_mode: 'Auto', percentage: 40 }), 'sensor.pm': st(9), 'sensor.rpm': st(840), 'sensor.filter_life': st(51) }, history: ['off', 'on', [180, 0], [16 * 60, 12 * 60]] },
  temperature: metric('temperature', 21.8, [21, 20.6, 20.1, 19.8, 20.4, 21.3, 22, 21.8]),
  humidity: metric('humidity', 64, [52, 54, 53, 58, 66, 69, 65, 64]),
  co2: metric('co2', 1290, [620, 580, 560, 700, 980, 1240, 1100, 1290]),
  pm25: metric('pm25', 6, [12, 9, 14, 8, 6, 7, 5, 6]),
  presence: { type: 'presence', config: { entity: 'binary_sensor.office', lux_entity: 'sensor.office_lux', name: 'Office' }, states: { 'binary_sensor.office': st('on', {}, 95 * MIN), 'sensor.office_lux': st(210) }, history: ['off', 'on', [95, 0], [5 * 60, 3 * 60], [22 * 60, 19 * 60]] },
  batteries: { type: 'battery', config: { entities: [['door', 'Front door', 14, 'CR2032'], ['button', 'Desk button', 28, 'CR2450'], ['plant', 'Kitchen plant', 46, 'CR2032'], ['bath', 'Bathroom sensor', 81, 'AAA'], ['motion', 'Hall motion', 97, 'AAA'], ['remote', 'Remote', 63, 'AAA']].map(([id, name, , type]) => ({ entity: `sensor.${id}_battery`, name, type })) }, states: Object.fromEntries([['door', 14], ['button', 28], ['plant', 46], ['bath', 81], ['motion', 97], ['remote', 63]].map(([id, v]) => [`sensor.${id}_battery`, st(v)])) },
  forecast: { type: 'forecast', config: { entity: 'weather.home' }, states: { 'weather.home': st('sunny') } },
  panels: panels('panels', 'on', { effect: 'Northern Lights', brightness: 230 }),
  panels_sundown: panels('panels_sundown', 'on', { effect: 'Sundown', brightness: 200 }),
  panels_off: panels('panels_off', 'off'),
  panels_default: panels('panels_default', 'on', { effect: 'Ocean', brightness: 255 }, null),
  desk: desk('desk', 113),
  desk_sitting: desk('desk_sitting', 72.5),
  plant: plant('monstera', 'Monstera', { soil: 38, light: 14.2, food: 820, wateredDays: 4, next: 1 }),
  plant_dry: plant('juniper', 'Juniper', { soil: 11, light: 4.1, food: 290, wateredDays: 12, problems: [['conductivity', 'Low'], ['dli', 'Low'], ['moisture', 'Low']], lux: 600, shape: 'bonsai' }),
  plant_watered: plant('fern', 'Fern', { soil: 56, light: 12, food: 1100, wateredDays: 0.03, picture: PHOTO }),
  orb_dry: orb('dry', 310),
  orb_clothes: orb('clothes', 310, { clothes: 'on' }),
  orb_idle: orb('idle', 40),
  orb_full: orb('full', 0, { tank: 'on' }),
};

// Groups shown by default: one entry per grid cell.
export const HOME = [['washer'], ['panels'], ['air_fryer'], ['blind'], ['heating'], ['purifier'], ['desk'], ['temperature', 'humidity'], ['co2', 'pm25'], ['presence'], ['forecast'], ['plant'], ['batteries'], ['water_filter'], ['orb_dry', 'orb_clothes', 'orb_idle', 'orb_full']];

const CONDITIONS = ['sunny', 'partlycloudy', 'rainy', 'cloudy', 'sunny', 'partlycloudy'];
export function forecast(type) {
  const step = type === 'daily' ? 24 * HOUR : HOUR, start = new Date(); start.setMinutes(0, 0, 0);
  return Array.from({ length: type === 'daily' ? 6 : 14 }, (_, i) => {
    const condition = type === 'daily' ? CONDITIONS[i] : i > 9 ? 'rainy' : i > 4 ? 'partlycloudy' : 'sunny';
    return { datetime: new Date(start.getTime() + i * step).toISOString(), condition, temperature: type === 'daily' ? 19 - (i % 5) : 19 - i, templow: 9 - (i % 3), precipitation: condition === 'rainy' ? 1.4 : 0 };
  });
}
