// Which cards fit the devices of a home. Works on plain data, so it is easy to test.
const COVERS = ['blind', 'shade', 'shutter', 'curtain', 'awning', undefined, null];
const KINDS = { temperature: 'temperature', humidity: 'humidity', carbon_dioxide: 'co2', pm25: 'pm25' };

export function suggest(states, entities = [], devices = [], areas = []) {
  const registry = new Map(entities.map((e) => [e.entity_id, e])), device = new Map(devices.map((d) => [d.id, d])), area = new Map(areas.map((a) => [a.area_id, a.name]));
  const usable = states.filter((s) => { const e = registry.get(s.entity_id); return !e?.hidden_by && !e?.disabled_by; });
  const domain = (s) => s.entity_id.split('.')[0], cls = (s) => s.attributes.device_class;
  const dev = (s) => registry.get(s.entity_id)?.device_id;
  const siblings = (s) => (dev(s) ? usable.filter((x) => dev(x) === dev(s)) : []);
  const sibling = (s, test) => siblings(s).find(test)?.entity_id;
  const deviceName = (s) => { const d = device.get(dev(s)); return d?.name_by_user || d?.name; };
  const name = (s) => s.attributes.friendly_name || s.entity_id;
  const where = (s) => area.get(registry.get(s.entity_id)?.area_id || device.get(dev(s))?.area_id) || null;
  const sensor = (s, c) => domain(s) === 'sensor' && cls(s) === c;
  // Cars have covers, climate and presence too, but they are not rooms.
  const inCar = (s) => siblings(s).some((x) => domain(x) === 'device_tracker');
  // Bambu Lab calls it `running`, and uses `printing` for one of the stages.
  const printStatus = (s) => domain(s) === 'sensor' && (s.attributes.options?.includes('printing') || (s.attributes.options?.includes('running') && /print/.test(s.entity_id)));
  const out = [];
  const add = (s, type, config, note) => {
    const clean = Object.fromEntries(Object.entries(config).filter(([, v]) => v !== undefined));
    out.push({ area: where(s), state: s.state, ...(note ? { note } : {}), config: { type: `custom:living-${type}`, ...clean } });
  };

  for (const s of usable) {
    const d = domain(s), a = s.attributes;
    if (sensor(s, 'power')) {
      const meters = siblings(s).filter((x) => sensor(x, 'energy') && ['total', 'total_increasing'].includes(x.attributes.state_class));
      if (meters.length && a.state_class) add(s, 'appliance-card', { name: deviceName(s) || name(s), power_entity: s.entity_id, energy_entity: meters[0].entity_id }, meters.length > 1 ? `pick the energy sensor that never goes back to zero: ${meters.map((m) => m.entity_id).join(', ')}` : 'ask what is plugged in');
    } else if (d === 'climate' && !inCar(s)) add(s, 'heating-card', { entity: s.entity_id, name: name(s) });
    else if (d === 'cover' && a.current_position !== undefined && !inCar(s) && (cls(s) || !/(^|[._])(window|door|gate|garage)s?(_|$)/.test(s.entity_id))) {
      const height = sibling(s, (x) => domain(x) === 'sensor' && ['cm', 'mm', 'm', 'in'].includes(x.attributes.unit_of_measurement));
      if (height) add(s, 'standing-desk-card', { entity: s.entity_id, height_entity: height, name: name(s) }, 'only if it is a desk; min_height and max_height must be measured, height in cm');
      else if (COVERS.includes(cls(s))) add(s, 'blind-card', { entity: s.entity_id, name: name(s) });
    } else if (d === 'fan' && a.preset_modes?.length && sibling(s, (x) => sensor(x, 'pm25'))) {
      add(s, 'purifier-card', { entity: s.entity_id, name: name(s), pm_entity: sibling(s, (x) => sensor(x, 'pm25')), rpm_entity: sibling(s, (x) => domain(x) === 'sensor' && x.attributes.unit_of_measurement === 'rpm'), filter_entity: sibling(s, (x) => /filter/.test(x.entity_id) && x.attributes.unit_of_measurement === '%') }, `presets: ${a.preset_modes.join(', ')}`);
    } else if (d === 'plant' && a.moisture_status !== undefined) add(s, 'plant-card', { entity: s.entity_id }, a.entity_picture ? undefined : 'no photo: shape can be leafy or bonsai');
    else if (d === 'vacuum') {
      const parts = siblings(s).filter((x) => domain(x) === 'sensor' && x.attributes.unit_of_measurement === 'h' && /(brush|filter|sensor).*left/.test(x.entity_id));
      add(s, 'vacuum-card', { entity: s.entity_id, name: name(s), battery_entity: sibling(s, (x) => sensor(x, 'battery')), map_entity: sibling(s, (x) => ['image', 'camera'].includes(domain(x))), parts: parts.length ? parts.map((x) => ({ entity: x.entity_id, name: name(x) })) : undefined }, 'rooms need the segment number of each room, and parts their life in hours (max)');
    } else if (d === 'media_player' && !inCar(s)) add(s, 'media-card', { entity: s.entity_id, name: name(s) }, cls(s) === 'tv' ? 'kind: projector if it is one' : undefined);
    else if (d === 'binary_sensor' && ['door', 'window', 'opening'].includes(cls(s)) && !inCar(s)) add(s, 'door-card', { entity: s.entity_id, name: name(s) }, cls(s) === 'opening' ? 'kind: window if it is on one' : undefined);
    else if (d === 'sensor' && printStatus(s) && !out.some((x) => x.config.type === 'custom:living-printer-card' && dev({ entity_id: x.config.status_entity }) === dev(s))) {
      const find = (test, unit) => sibling(s, (x) => domain(x) === 'sensor' && !/target/.test(x.entity_id) && test.test(x.entity_id) && (!unit || unit.includes(x.attributes.unit_of_measurement)));
      add(s, 'printer-card', { name: deviceName(s) || name(s), status_entity: sibling(s, (x) => printStatus(x) && /print_status/.test(x.entity_id)) || s.entity_id, progress_entity: find(/percent|progress/, ['%']), remaining_entity: find(/remaining/, ['min', 'h', 's']), nozzle_entity: find(/nozzle/, ['°C', '°F']), bed_entity: find(/bed/, ['°C', '°F']) });
    } else if (d === 'weather') add(s, 'forecast-card', { entity: s.entity_id });
    else if (d === 'light' && registry.get(s.entity_id)?.platform === 'nanoleaf') add(s, 'nanoleaf-card', { entity: s.entity_id, name: name(s) }, 'ask for a photo of the wall to write the layout');
    else if (d === 'humidifier' && cls(s) === 'dehumidifier') add(s, 'dehumidifier-orb', { entity: s.entity_id, power_entity: sibling(s, (x) => sensor(x, 'power')), tank_entity: sibling(s, (x) => domain(x) === 'binary_sensor' && /tank|bucket|full/.test(x.entity_id)) }, 'only the circle: it goes inside another card');
    else if (d === 'binary_sensor' && ['occupancy', 'motion', 'presence'].includes(cls(s)) && !inCar(s)) add(s, 'presence-card', { entity: s.entity_id, lux_entity: sibling(s, (x) => sensor(x, 'illuminance')), name: name(s) });
    else if (d === 'sensor' && KINDS[cls(s)] && a.state_class) add(s, 'metric-card', { entity: s.entity_id, kind: KINDS[cls(s)], name: name(s) });
  }
  // One set of car cards for each device that has a position and a battery.
  const batteryOf = new Map();
  for (const s of usable.filter((x) => sensor(x, 'battery') && inCar(x) && !/12v|key|usable/.test(x.entity_id))) if (!batteryOf.has(dev(s)) || /level/.test(s.entity_id) && !/level/.test(batteryOf.get(dev(s)).entity_id)) batteryOf.set(dev(s), s);
  for (const s of batteryOf.values()) {
    const all = siblings(s), find = (d, test) => all.find((x) => domain(x) === d && test.test(x.entity_id))?.entity_id;
    // Phones have a position and a battery too.
    if (!find('sensor', /odometer|tpms|ty[ri]e/) && !find('climate', /./)) continue;
    const states = ['online', 'asleep', 'offline', 'driving'], status = (all.find((x) => domain(x) === 'sensor' && (states.includes(x.state) || x.attributes.options?.some((o) => states.includes(o)))) || all.find((x) => domain(x) === 'sensor' && /(_state|_status)$/.test(x.entity_id) && !/charg|shift|door|ty[ri]e|update/.test(x.entity_id)))?.entity_id, title = deviceName(s) || name(s);
    add(s, 'car-card', { entity: s.entity_id, name: title, range_entity: find('sensor', /range/), status_entity: status, odometer_entity: find('sensor', /odometer/), power_entity: find('sensor', /charg.*power/), limit_entity: find('sensor', /charge_limit/) || find('number', /charge_limit/) }, 'ask for a photo of the car from the side, for picture');
    const tyres = ['fl|front_left', 'fr|front_right', 'rl|rear_left', 'rr|rear_right'].map((x) => all.find((y) => sensor(y, 'pressure') && new RegExp(`(${x})(_|$)`).test(y.entity_id))?.entity_id);
    const lock = find('lock', /./), part = (many, test) => { const ids = all.filter((x) => domain(x) === 'binary_sensor' && test.test(x.entity_id)).map((x) => x.entity_id), sum = ids.find((id) => new RegExp(`${many}(_open)?$`).test(id)); return sum ? { [`${many}_entity`]: sum } : ids.length > 1 ? { [many]: ids.slice(0, 4) } : { [`${many}_entity`]: ids[0] }; };
    const doors = part('doors', /(?<!port_|charge_)doors?(_open)?$/), windows = part('windows', /windows?(_open)?$/), some = (x) => Object.values(x).some(Boolean);
    if (some(doors) || some(windows) || tyres.every(Boolean)) add(s, 'car-body-card', { tyres: tyres.every(Boolean) ? tyres : undefined, ...doors, ...windows, trunk_entity: find('binary_sensor', /trunk|boot/), lock_entity: lock, status_entity: status }, 'actions are optional: ask which orders to add');
    const charging = find('sensor', /charging(_state)?$/), limit = find('number', /charge_limit/);
    if (charging || limit) add(s, 'car-charge-card', { battery_entity: s.entity_id, charging_entity: charging, power_entity: find('sensor', /charg.*power/), limit_entity: limit, current_entity: find('number', /charg.*current/), status_entity: status }, 'meters need the price of each tariff');
    const climate = find('climate', /./);
    if (climate) add(s, 'car-climate-card', { entity: climate, outside_entity: find('sensor', /outside_temp/), inside_entity: find('sensor', /inside_temp/), status_entity: status });
  }
  const batteries = usable.filter((s) => sensor(s, 'battery') && s.attributes.unit_of_measurement === '%');
  if (batteries.length) out.push({ area: null, state: `${batteries.length} batteries`, config: { type: 'custom:living-battery-card', entities: batteries.map((s) => ({ entity: s.entity_id, name: deviceName(s) || name(s) })) } });
  return out;
}
