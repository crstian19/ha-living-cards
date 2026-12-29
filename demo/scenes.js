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
const svg = (inner, w = 64, h = 64) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inner}</svg>`)}#`;
const COVER = svg('<path d="M0 0h64v64H0z" fill="#264653"/><circle cx="44" cy="20" r="9" fill="#e9c46a"/><path d="M0 44q16-12 32 0t32 0v20H0z" fill="#2a9d8f"/><path d="M20 40l14-20v20zM16 43h28l-6 7H22z" fill="#f4f1de"/>');
const MAP = svg('<g stroke="#5d6472" stroke-width="2"><path d="M10 10h90v60H10z" fill="#8ecae6"/><path d="M100 10h70v44h-70z" fill="#ffb703"/><path d="M100 54h70v16h-70z" fill="#e76f51"/><path d="M10 70h60v40H10z" fill="#90be6d"/><path d="M70 70h100v40H70z" fill="#cdb4db"/></g><path d="M130 62H60V40H20v-20h70v10H30v10h60v10H50" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="130" cy="62" r="5" fill="#fff" stroke="#5d6472"/>', 180, 120);
const robot = (id, state, battery) => {
  const s = (x) => `sensor.${id}_${x}`, busy = state === 'cleaning';
  return {
    type: 'vacuum', config: { entity: `vacuum.${id}`, name: 'Robot vacuum', battery_entity: s('battery'), map_entity: `image.${id}_map`, room_entity: s('room'), area_entity: s('area'), time_entity: s('time'), finished_entity: s('end'), problems: [s('dock')], rooms: [['Living room', 'mdi:sofa'], ['Kitchen', 'mdi:fridge'], ['Bathroom', 'mdi:shower'], ['Bedroom', 'mdi:bed'], ['Office', 'mdi:laptop'], ['Hall', 'mdi:door']].map(([name, icon], i) => ({ name, icon, segment: i + 1 })), settings: [{ entity: `select.${id}_mode`, name: 'Mode' }, { entity: `select.${id}_water`, name: 'Water' }], parts: [{ entity: s('main'), name: 'Main brush', max: 300 }, { entity: s('side'), name: 'Side brush', max: 200 }, { entity: s('filter'), name: 'Filter', max: 150 }, { entity: s('sensors'), name: 'Sensors', max: 30, clean: true }] },
    states: {
      [`vacuum.${id}`]: st(state, { fan_speed: 'balanced', fan_speed_list: ['quiet', 'balanced', 'turbo', 'max'] }), [s('battery')]: st(battery), [`image.${id}_map`]: st(ago(0), { entity_picture: MAP }), [s('room')]: st(busy ? 'Kitchen' : 'unknown'), [s('area')]: st(busy ? 18.4 : 64), [s('time')]: st(busy ? 21 : 58), [s('end')]: st(ago(20 * HOUR)), [s('dock')]: st(busy ? 'ok' : 'waste_water_tank_full'),
      [`select.${id}_mode`]: st('vac_and_mop', { options: ['vacuum', 'mop', 'vac_and_mop'] }), [`select.${id}_water`]: st('medium', { options: ['off', 'low', 'medium', 'high'] }), [s('main')]: st(243), [s('side')]: st(41), [s('filter')]: st(93), [s('sensors')]: st(-8),
    },
  };
};
const print = (id, status, progress) => {
  const s = (x) => `sensor.${id}_${x}`, hot = status === 'printing', deg = { unit_of_measurement: '°C' };
  return {
    type: 'printer', config: { name: '3D printer', status_entity: s('status'), progress_entity: s('progress'), remaining_entity: s('left'), nozzle_entity: s('nozzle'), bed_entity: s('bed'), layer_entity: s('layer'), layers_entity: s('layers'), file_entity: s('file') },
    states: { [s('status')]: st(status), [s('progress')]: st(hot ? progress : 'unknown'), [s('left')]: st(47, { unit_of_measurement: 'min' }), [s('nozzle')]: st(hot ? 218 : 22, deg), [s('bed')]: st(hot ? 60 : 21, deg), [s('layer')]: st(124), [s('layers')]: st(200), [s('file')]: st('little_boat.gcode') }, history: ['idle', 'printing', ...(hot ? [[78, 0]] : []), [16 * 60, 12 * 60]],
  };
};
const WEEK = [[10000, 71], [9100, 58], [7700, 41], [7300, 80], [5600, 69], [4300, 52], [2900, 38], [2400, 80], [900, 66], [300, 64]];
const car = (id, status, soc, more = {}) => {
  const s = (x) => `sensor.${id}_${x}`, km = { unit_of_measurement: 'km' };
  return {
    type: 'car', config: { entity: s('battery'), name: 'Electric car', range_entity: s('range'), status_entity: s('status'), since_entity: s('since'), location_entity: s('place'), limit_entity: s('limit'), power_entity: s('power'), time_entity: s('left'), speed_entity: s('speed'), odometer_entity: s('km'), version_entity: s('version'), update_entity: `binary_sensor.${id}_update` },
    states: { [s('battery')]: st(soc), [s('range')]: st(soc * 5.4, km), [s('status')]: st(status), [s('since')]: st(ago(26 * HOUR)), [s('place')]: st('Home'), [s('limit')]: st(80), [s('power')]: st(0, { unit_of_measurement: 'kW' }), [s('left')]: st(0), [s('speed')]: st(0, { unit_of_measurement: 'km/h' }), [s('km')]: st(18240, km), [s('version')]: st('2026.20.4'), [`binary_sensor.${id}_update`]: st('off'), ...more },
    values: { [s('battery')]: WEEK, [s('km')]: [[10000, 17902], [4000, 18090], [300, 18240]] },
  };
};
const act = (name, icon, action, entity) => ({ name, icon, action, entity });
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
  vacuum: robot('vacuum', 'docked', 100),
  vacuum_cleaning: robot('vacuum_cleaning', 'cleaning', 71),
  car: car('car', 'online', 64),
  car_charging: car('car_charging', 'charging', 47, { 'sensor.car_charging_power': st(7.2, { unit_of_measurement: 'kW' }), 'sensor.car_charging_left': st(2.6) }),
  car_away: car('car_away', 'offline', 31),
  car_plain: {
    type: 'car', config: { entity: 'sensor.ev3_battery', name: 'Family car', range_entity: 'sensor.ev3_range', updated_entity: 'sensor.ev3_read', driving_entity: 'binary_sensor.ev3_engine', location_entity: 'device_tracker.ev3', odometer_entity: 'sensor.ev3_km', limit_entity: 'number.ev3_limit', extra: [{ entity: 'sensor.ev3_12v', name: '12 V battery' }, { entity: 'sensor.ev3_use', name: 'Average use' }] },
    states: { 'sensor.ev3_battery': st(66), 'sensor.ev3_range': st(295, { unit_of_measurement: 'km' }), 'sensor.ev3_read': st(ago(90 * MIN)), 'binary_sensor.ev3_engine': st('off'), 'device_tracker.ev3': st('not_home'), 'sensor.ev3_km': st(2454.4, { unit_of_measurement: 'km' }), 'number.ev3_limit': st(80), 'sensor.ev3_12v': st(80, { unit_of_measurement: '%' }), 'sensor.ev3_use': st(15.2, { unit_of_measurement: 'kWh/100km' }) },
    values: { 'sensor.ev3_battery': WEEK, 'sensor.ev3_km': [[10000, 2210], [300, 2454]] },
  },
  car_climate_plain: {
    type: 'car-climate', config: { entity: 'climate.ev3', updated_entity: 'sensor.ev3_read2', settings: [{ entity: 'sensor.ev3_left', name: 'Left seat' }, { entity: 'binary_sensor.ev3_wheel', name: 'Wheel' }] },
    states: { 'climate.ev3': st('off', { temperature: 21, min_temp: 14, max_temp: 30, hvac_modes: ['off', 'auto'] }), 'sensor.ev3_read2': st(ago(90 * MIN)), 'sensor.ev3_left': st('Off'), 'binary_sensor.ev3_wheel': st('on') },
  },
  car_body: {
    type: 'car-body', config: { tyres: ['fl', 'fr', 'rl', 'rr'].map((x) => `sensor.tyre_${x}`), doors: ['binary_sensor.door_fl', 'binary_sensor.door_fr'], windows_entity: 'binary_sensor.car_windows', trunk_entity: 'binary_sensor.car_trunk', frunk_entity: 'binary_sensor.car_frunk', lock_entity: 'binary_sensor.car_lock', sentry_entity: 'switch.car_guard', actions: [act('Lock', 'mdi:lock', 'lock.lock', 'lock.car'), act('Unlock', 'mdi:lock-open-variant', 'lock.unlock', 'lock.car'), act('Guard', 'mdi:cctv', 'switch.toggle', 'switch.car_guard'), act('Open boot', 'mdi:car-back', 'cover.open_cover', 'cover.car_trunk'), act('Lights', 'mdi:car-light-high', 'button.press', 'button.car_lights'), act('Horn', 'mdi:bugle', 'button.press', 'button.car_horn')] },
    states: { 'sensor.tyre_fl': st(2.9, { unit_of_measurement: 'bar' }), 'sensor.tyre_fr': st(2.88, { unit_of_measurement: 'bar' }), 'sensor.tyre_rl': st(2.31, { unit_of_measurement: 'bar' }), 'sensor.tyre_rr': st(2.91, { unit_of_measurement: 'bar' }), 'binary_sensor.door_fl': st('on'), 'binary_sensor.door_fr': st('off'), 'binary_sensor.car_windows': st('off'), 'binary_sensor.car_trunk': st('on'), 'binary_sensor.car_frunk': st('off'), 'binary_sensor.car_lock': st('on', { device_class: 'lock' }), 'switch.car_guard': st('on'), 'lock.car': st('unlocked'), 'cover.car_trunk': st('open'), 'button.car_lights': st('unknown'), 'button.car_horn': st('unknown') },
  },
  car_charge: {
    type: 'car-charge', config: { battery_entity: 'sensor.ev_battery', charging_entity: 'sensor.ev_charging', power_entity: 'sensor.ev_power', time_entity: 'sensor.ev_left', limit_entity: 'number.ev_limit', current_entity: 'number.ev_current', schedule_entity: 'input_boolean.ev_night', schedule_name: 'Only at night', schedule_hint: '00:00 – 08:00', meters: [{ entity: 'sensor.ev_night', name: 'Night', price: 0.09 }, { entity: 'sensor.ev_day', name: 'Day', price: 0.17 }], actions: [act('Start', 'mdi:play', 'switch.turn_on', 'switch.ev_charge'), act('Stop', 'mdi:stop', 'switch.turn_off', 'switch.ev_charge'), act('Open port', 'mdi:ev-plug-type2', 'cover.open_cover', 'cover.ev_port')] },
    states: { 'sensor.ev_battery': st(47), 'sensor.ev_charging': st('charging'), 'sensor.ev_power': st(7.2, { unit_of_measurement: 'kW' }), 'sensor.ev_left': st(2.6), 'number.ev_limit': st(80, { min: 50, max: 100, unit_of_measurement: '%' }), 'number.ev_current': st(16, { min: 0, max: 32, unit_of_measurement: 'A' }), 'input_boolean.ev_night': st('on'), 'sensor.ev_night': st(212), 'sensor.ev_day': st(61), 'switch.ev_charge': st('on'), 'cover.ev_port': st('open') },
  },
  car_climate: {
    type: 'car-climate', config: { entity: 'climate.car', outside_entity: 'sensor.car_outside', settings: [{ entity: 'select.car_left', name: 'Left seat' }, { entity: 'select.car_right', name: 'Right seat' }, { entity: 'select.car_wheel', name: 'Wheel' }], actions: [act('Defrost', 'mdi:car-defrost-front', 'switch.toggle', 'switch.car_defrost')] },
    states: { 'climate.car': st('heat_cool', { current_temperature: 12.5, temperature: 21, min_temp: 15, max_temp: 28, hvac_modes: ['heat_cool', 'off'] }), 'sensor.car_outside': st(6), 'select.car_left': st('high', { options: ['off', 'low', 'medium', 'high'] }), 'select.car_right': st('off', { options: ['off', 'low', 'medium', 'high'] }), 'select.car_wheel': st('low', { options: ['off', 'low', 'high'] }), 'switch.car_defrost': st('on') },
  },
  projector: { type: 'media', config: { entity: 'media_player.projector', name: 'Projector', kind: 'projector' }, states: { 'media_player.projector': st('playing', { app_name: 'Movies', media_title: 'The Paper Lighthouse', volume_level: 0.45, supported_features: 1 | 4 | 16 | 32 | 128 | 256 | 16384 }, 70 * MIN) }, history: ['unavailable', 'playing', [70, 0], [22 * 60, 20 * 60]] },
  projector_off: { type: 'media', config: { entity: 'media_player.projector_off', name: 'Projector', kind: 'projector' }, states: { 'media_player.projector_off': st('unavailable') }, history: ['unavailable', 'playing', [22 * 60, 20 * 60]] },
  music: { type: 'media', config: { entity: 'media_player.music', name: 'Music', kind: 'music' }, states: { 'media_player.music': st('playing', { media_title: 'Morning Tide', media_artist: 'The Paper Boats', source: 'Kitchen speaker', volume_level: 0.3, entity_picture: COVER, supported_features: 1 | 4 | 16 | 32 | 16384 }, 25 * MIN) }, history: ['idle', 'playing', [25, 0], [8 * 60, 6.5 * 60]] },
  printer: print('printer', 'printing', 62),
  printer_idle: print('printer_idle', 'idle', 0),
  door: { type: 'door', config: { entity: 'binary_sensor.door', name: 'Front door' }, states: { 'binary_sensor.door': st('off', { device_class: 'door' }, 80 * MIN) }, history: ['off', 'on', [83, 80], [5 * 60, 4.9 * 60], [9 * 60, 8.7 * 60], [20 * 60, 19.9 * 60]] },
  window_open: { type: 'door', config: { entity: 'binary_sensor.window' }, states: { 'binary_sensor.window': st('on', { device_class: 'window' }, 22 * MIN) }, history: ['off', 'on', [22, 0], [9 * 60, 8.5 * 60]] },
  viewers: { type: 'metric', config: { entity: 'sensor.viewers', name: 'Films', kind: 'viewers' }, states: { 'sensor.viewers': st(2) }, history: ['0', '2', [50, 0], [19 * 60, 16.5 * 60]] },
  orb_dry: orb('dry', 310),
  orb_clothes: orb('clothes', 310, { clothes: 'on' }),
  orb_idle: orb('idle', 40),
  orb_full: orb('full', 0, { tank: 'on' }),
};

// Groups shown by default: one entry per grid cell.
export const HOME = [['washer'], ['panels'], ['air_fryer'], ['blind'], ['heating'], ['purifier'], ['desk'], ['temperature', 'humidity'], ['co2', 'pm25'], ['presence'], ['forecast'], ['plant'], ['vacuum'], ['projector'], ['music'], ['printer'], ['door'], ['car'], ['car_body'], ['car_charge'], ['car_climate'], ['batteries'], ['water_filter'], ['orb_dry', 'orb_clothes', 'orb_idle', 'orb_full']];

const CONDITIONS = ['sunny', 'partlycloudy', 'rainy', 'cloudy', 'sunny', 'partlycloudy'];
export function forecast(type) {
  const step = type === 'daily' ? 24 * HOUR : HOUR, start = new Date(); start.setMinutes(0, 0, 0);
  return Array.from({ length: type === 'daily' ? 6 : 14 }, (_, i) => {
    const condition = type === 'daily' ? CONDITIONS[i] : i > 9 ? 'rainy' : i > 4 ? 'partlycloudy' : 'sunny';
    return { datetime: new Date(start.getTime() + i * step).toISOString(), condition, temperature: type === 'daily' ? 19 - (i % 5) : 19 - i, templow: 9 - (i % 3), precipitation: condition === 'rainy' ? 1.4 : 0 };
  });
}
