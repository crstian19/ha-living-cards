import { DAY } from './history.js';

export const STRINGS = {
  en: {
    offline: 'Offline', on: 'On', off: 'Off', toggle: 'Turn on or off', since: 'since {time}', since_when: 'Since {time}', no_data: 'No data',
    today: 'Today', tomorrow: 'Tomorrow', month: 'This month', week: '7 days', today_at: 'today at {time}', yesterday_at: 'yesterday at {time}', last_24h: 'Last 24 h', unused: 'not used',
    raise: 'Raise', lower: 'Lower', stop: 'Stop', hold_raise: 'Raise, press and hold', hold_lower: 'Lower, press and hold', going_up: 'Going up…', going_down: 'Going down…', position: 'Position',
    appliance: 'Appliance', running: 'Running', running_for: 'running', idle: 'Idle', no_history: 'no history', no_power: 'No power draw', last_used: 'Last used', unused_week: 'Not used in 7 days', use: 'use', uses: 'uses',
    heating_name: 'Heating', heating: 'Heating', heating_for: 'heating', heating_ready: 'On · at temperature', window_open: 'Window open · paused', humidity: 'Humidity', target: 'Target',
    batteries: 'Batteries', batteries_low: '{n} low', batteries_ok: 'All good',
    loading_forecast: 'Loading forecast…', no_forecast: 'No forecast',
    blind: 'Blind', blind_closed: 'Closed', blind_open: 'Fully open', blind_mostly_open: 'Mostly open', blind_mostly_closed: 'Mostly closed', blind_half: 'Half open', moving_to: 'Moving to {n} %',
    purifier: 'Air purifier', auto: 'Auto', silent: 'Silent', manual: 'Manual', on_for: 'on', filter: 'Filter', filter_left: '{n} % left', filter_replace: '{n} % · replace it', air: 'Air',
    q_very_good: 'Very good', q_good: 'Good', q_medium: 'Medium', q_poor: 'Poor', q_very_poor: 'Very poor', q_extremely_poor: 'Extremely poor',
    temperature: 'Temperature', co2: 'CO₂', pm25: 'Particles', m_cold: 'Cold', m_cool: 'Cool', m_comfortable: 'Comfortable', m_warm: 'Warm', m_hot: 'Hot', m_dry: 'Dry', m_fine: 'Fine', m_humid: 'Humid', m_very_humid: 'Very humid', m_fresh_air: 'Fresh air', m_stuffy: 'A bit stuffy', m_ventilate: 'Open a window',
    presence: 'Presence', occupied: 'Occupied', empty: 'Empty', occupied_for: 'occupied', light: 'Light',
    brightness: 'Brightness', external: 'External control', solid: 'Solid color', warm_white: 'Warm white', cool_white: 'Cool white', red: 'Red', green: 'Green', blue: 'Blue', purple: 'Purple',
    desk: 'Desk', standing: 'Standing', sitting: 'Sitting', standing_today: 'Standing today', sitting_today: 'Sitting today',
    plant: 'Plant', plant_ok: 'Doing well', plant_check: 'Needs attention', plant_moisture_low: 'Thirsty', plant_moisture_high: 'Too much water', plant_temperature_low: 'Too cold', plant_temperature_high: 'Too hot', plant_light_low: 'Too little light', plant_light_high: 'Too much light', plant_food_low: 'Low nutrients', plant_food_high: 'Too much fertilizer', plant_air_low: 'Dry air', plant_air_high: 'Humid air',
    soil_moisture: 'Soil moisture', last_days: 'Last {n} days', ideal: 'ideal {min}–{max} %', fertilizer: 'Nutrients', watering: 'Watered', yesterday: 'Yesterday', days_ago: '{n} days ago', next_time: 'next: {day}', of_minimum: 'of the minimum', of_maximum: 'of the maximum',
    door: 'Door', window: 'Window', is_open: 'Open', is_closed: 'Closed', open_for: 'open', not_opened: 'not opened', closed_all_day: 'Closed all day', opened_never: 'Not opened today', opened_once: 'Opened once today', opened_times: 'Opened {n} times today',
    projector: 'Projector', tv: 'TV', music: 'Music', playing: 'Playing', paused: 'Paused', nothing_playing: 'Nothing playing', playing_for: 'playing', volume: 'Volume', previous: 'Previous', next: 'Next', play_pause: 'Play or pause', viewers: 'Streaming', m_nobody: 'Nobody watching', m_watching: 'Watching',
    printer: '3D printer', printer_printing: 'Printing', printer_preparing: 'Getting ready', printer_paused: 'Paused', printer_done: 'Finished', printer_failed: 'Stopped', printer_idle: 'Idle', printer_ready: 'Ready', printing_for: 'printing', time_left: '{time} left', nozzle: 'Nozzle', bed: 'Bed', layer: 'Layer',
    car: 'Car', confirm: 'Confirm?', data_from: 'Last data: {time}', car_charging: 'Charging', car_driving: 'Driving', car_parked: 'Parked', car_asleep: 'Asleep', range: 'range', limit: 'Limit', last_7_days: 'Battery, last 7 days', driven: '{n} driven', not_driven: 'not driven', odometer: 'Odometer', software: 'Software', update_ready: 'Update ready',
    doors: 'Doors', windows: 'Windows', trunk: 'Boot', frunk: 'Bonnet', open_doors: 'Open', open_windows: 'Open', open_trunk: 'Open', open_frunk: 'Open', closed_doors: 'Closed', closed_windows: 'Closed', closed_trunk: 'Closed', closed_frunk: 'Closed', n_open: '{n} open', tyre_fl: 'Front left', tyre_fr: 'Front right', tyre_rl: 'Rear left', tyre_rr: 'Rear right', tyres_fine: 'Tyres fine',
    doors_open: 'Doors open', windows_open: 'Windows open', trunk_open: 'Boot open', frunk_open: 'Bonnet open', tyre_low: 'Low tyre', tyre_high: 'Overinflated tyre', all_closed: 'All closed', locked: 'Locked', unlocked: 'Not locked', sentry_on: 'Guard on', sentry_off: 'Guard off',
    charge: 'Charging', charge_limit: 'Charge limit', fast_charge_limit: 'Fast charge limit', place_home: 'At home', place_not_home: 'Away from home', opt_on: 'On', charge_current: 'Current', charge_charging: 'Charging', charge_done: 'Fully charged', charge_plugged: 'Plugged in', charge_unplugged: 'Unplugged', charge_idle: 'Not charging', schedule: 'Scheduled charging', set_to: 'Set to {n}', total: 'Total',
    car_climate: 'Climate', air_off: 'Off', air_keep: 'On', air_heat: 'Warming up', air_cool: 'Cooling down', outside: 'Outside: {n}', turn_on: 'Turn on', turn_off: 'Turn off',
    vacuum: 'Vacuum', battery: 'battery', map: 'Map', vac_cleaning: 'Cleaning', vac_returning: 'Going home', vac_paused: 'Paused', vac_error: 'Needs help', vac_docked: 'At its dock', vac_charging: 'Charging', vac_idle: 'Idle', last_clean: 'Last: {time}', clean_all: 'Clean everything', clean_one: 'Clean: {room}', clean_rooms: 'Clean {n} rooms', pause: 'Pause', resume: 'Continue', go_home: 'Back to the dock', locate: 'Find it', suction: 'Suction', part_clean: 'Clean it', part_replace: 'Replace it',
    opt_off: 'Off', opt_quiet: 'Quiet', opt_balanced: 'Balanced', opt_turbo: 'Turbo', opt_max: 'Max', opt_max_plus: 'Max+', opt_smart_mode: 'Smart', opt_custom: 'Custom', opt_low: 'Low', opt_medium: 'Medium', opt_high: 'High', opt_custom_water_flow: 'Custom flow', opt_vacuum: 'Vacuum', opt_mop: 'Mop', opt_vac_and_mop: 'Vac + mop', opt_standard: 'Standard', opt_deep: 'Deep', opt_deep_plus: 'Deep+', opt_fast: 'Fast',
    err_waste_water_tank_full: 'Dock: empty the dirty water', err_cleaning_tank_full_or_blocked: 'Dock: cleaning tray full or blocked', err_water_empty: 'Dock: out of clean water', err_duct_blockage: 'Dock: duct blocked', err_no_dustbin: 'The dustbin is missing', err_dirty_tank_latch_open: 'Dock: dirty water tank open', err_robot_trapped: 'The robot is trapped', err_main_brush_jammed: 'Main brush jammed', err_side_brush_jammed: 'Side brush jammed', err_wheels_jammed: 'Wheels jammed', err_wheels_suspended: 'The wheels do not touch the floor', err_bumper_stuck: 'Bumper stuck', err_lidar_blocked: 'Laser blocked', err_low_battery: 'Low battery',
  },
  es: {
    offline: 'Sin conexión', on: 'Encendido', off: 'Apagado', toggle: 'Encender o apagar', since: 'desde {time}', since_when: 'Desde {time}', no_data: 'Sin datos',
    today: 'Hoy', tomorrow: 'Mañana', month: 'Este mes', week: '7 días', today_at: 'hoy a las {time}', yesterday_at: 'ayer a las {time}', last_24h: 'Últimas 24 h', unused: 'sin usar',
    raise: 'Subir', lower: 'Bajar', stop: 'Parar', hold_raise: 'Subir, mantener pulsado', hold_lower: 'Bajar, mantener pulsado', going_up: 'Subiendo…', going_down: 'Bajando…', position: 'Posición',
    appliance: 'Electrodoméstico', running: 'En marcha', running_for: 'en marcha', idle: 'En reposo', no_history: 'sin historial', no_power: 'Sin consumo', last_used: 'Último uso', unused_week: 'Sin usar en 7 días', use: 'uso', uses: 'usos',
    heating_name: 'Calefacción', heating: 'Calentando', heating_for: 'calentando', heating_ready: 'Encendida · ya en temperatura', window_open: 'Ventana abierta · en pausa', humidity: 'Humedad', target: 'Objetivo',
    batteries: 'Baterías', batteries_low: 'Bajas: {n}', batteries_ok: 'Todas bien',
    loading_forecast: 'Cargando previsión…', no_forecast: 'Sin previsión',
    blind: 'Persiana', blind_closed: 'Cerrada', blind_open: 'Abierta del todo', blind_mostly_open: 'Casi abierta', blind_mostly_closed: 'Casi cerrada', blind_half: 'A media altura', moving_to: 'Yendo al {n} %',
    purifier: 'Purificador', auto: 'Automático', silent: 'Silencio', manual: 'Manual', on_for: 'encendido', filter: 'Filtro', filter_left: 'queda {n} %', filter_replace: '{n} % · cámbialo', air: 'Aire',
    q_very_good: 'Muy bueno', q_good: 'Bueno', q_medium: 'Regular', q_poor: 'Malo', q_very_poor: 'Muy malo', q_extremely_poor: 'Pésimo',
    temperature: 'Temperatura', co2: 'CO₂', pm25: 'Partículas', m_cold: 'Frío', m_cool: 'Fresco', m_comfortable: 'Agradable', m_warm: 'Calor', m_hot: 'Mucho calor', m_dry: 'Seco', m_fine: 'Bien', m_humid: 'Húmedo', m_very_humid: 'Muy húmedo', m_fresh_air: 'Aire fresco', m_stuffy: 'Algo cargado', m_ventilate: 'Toca ventilar',
    presence: 'Presencia', occupied: 'Hay alguien', empty: 'Vacío', occupied_for: 'con gente', light: 'Luz',
    brightness: 'Brillo', external: 'Modo externo', solid: 'Color fijo', warm_white: 'Cálido', cool_white: 'Frío', red: 'Rojo', green: 'Verde', blue: 'Azul', purple: 'Morado',
    desk: 'Mesa', standing: 'De pie', sitting: 'Sentado', standing_today: 'De pie hoy', sitting_today: 'Sentado hoy',
    plant: 'Planta', plant_ok: 'Está bien', plant_check: 'Necesita atención', plant_moisture_low: 'Tiene sed', plant_moisture_high: 'Demasiada agua', plant_temperature_low: 'Pasa frío', plant_temperature_high: 'Pasa calor', plant_light_low: 'Poca luz', plant_light_high: 'Demasiada luz', plant_food_low: 'Poco abono', plant_food_high: 'Demasiado abono', plant_air_low: 'Aire seco', plant_air_high: 'Aire húmedo',
    soil_moisture: 'Humedad de la tierra', last_days: 'Últimos {n} días', ideal: 'ideal {min}–{max} %', fertilizer: 'Abono', watering: 'Riego', yesterday: 'Ayer', days_ago: 'Hace {n} días', next_time: 'próximo: {day}', of_minimum: 'del mínimo', of_maximum: 'del máximo',
    door: 'Puerta', window: 'Ventana', is_open: 'Abierta', is_closed: 'Cerrada', open_for: 'abierta', not_opened: 'sin abrir', closed_all_day: 'Cerrada todo el día', opened_never: 'Hoy no se ha abierto', opened_once: 'Abierta 1 vez hoy', opened_times: 'Abierta {n} veces hoy',
    projector: 'Proyector', tv: 'Tele', music: 'Música', playing: 'Reproduciendo', paused: 'En pausa', nothing_playing: 'Nada sonando', playing_for: 'sonando', volume: 'Volumen', previous: 'Anterior', next: 'Siguiente', play_pause: 'Reproducir o pausar', viewers: 'Streaming', m_nobody: 'Nadie viendo', m_watching: 'Viendo algo',
    printer: 'Impresora 3D', printer_printing: 'Imprimiendo', printer_preparing: 'Preparándose', printer_paused: 'En pausa', printer_done: 'Terminada', printer_failed: 'Detenida', printer_idle: 'En reposo', printer_ready: 'Lista', printing_for: 'imprimiendo', time_left: 'quedan {time}', nozzle: 'Boquilla', bed: 'Cama', layer: 'Capa',
    car: 'Coche', confirm: '¿Confirmar?', data_from: 'Último dato: {time}', car_charging: 'Cargando', car_driving: 'En marcha', car_parked: 'Aparcado', car_asleep: 'Dormido', range: 'autonomía', limit: 'Límite', last_7_days: 'Batería, últimos 7 días', driven: '{n} hechos', not_driven: 'sin moverse', odometer: 'Kilómetros', software: 'Software', update_ready: 'Hay actualización',
    doors: 'Puertas', windows: 'Ventanas', trunk: 'Maletero', frunk: 'Capó', open_doors: 'Abiertas', open_windows: 'Abiertas', open_trunk: 'Abierto', open_frunk: 'Abierto', closed_doors: 'Cerradas', closed_windows: 'Cerradas', closed_trunk: 'Cerrado', closed_frunk: 'Cerrado', n_open: '{n} sin cerrar', tyre_fl: 'Del. izq.', tyre_fr: 'Del. der.', tyre_rl: 'Tras. izq.', tyre_rr: 'Tras. der.', tyres_fine: 'Ruedas bien',
    doors_open: 'Puertas abiertas', windows_open: 'Ventanas abiertas', trunk_open: 'Maletero abierto', frunk_open: 'Capó abierto', tyre_low: 'Rueda baja', tyre_high: 'Rueda muy inflada', all_closed: 'Todo cerrado', locked: 'Con cierre', unlocked: 'Sin cierre', sentry_on: 'Centinela activo', sentry_off: 'Centinela apagado',
    charge: 'Carga', charge_limit: 'Límite de carga', fast_charge_limit: 'Límite en carga rápida', place_home: 'En casa', place_not_home: 'Fuera de casa', opt_on: 'Encendido', charge_current: 'Intensidad', charge_charging: 'Cargando', charge_done: 'Carga completa', charge_plugged: 'Enchufado', charge_unplugged: 'Desenchufado', charge_idle: 'Sin cargar', schedule: 'Carga programada', set_to: 'Poner a {n}', total: 'Total',
    car_climate: 'Clima', air_off: 'Apagado', air_keep: 'Encendido', air_heat: 'Calentando', air_cool: 'Enfriando', outside: 'Fuera: {n}', turn_on: 'Encender', turn_off: 'Apagar',
    vacuum: 'Robot aspirador', battery: 'batería', map: 'Mapa', vac_cleaning: 'Limpiando', vac_returning: 'Volviendo a la base', vac_paused: 'En pausa', vac_error: 'Necesita ayuda', vac_docked: 'En la base', vac_charging: 'Cargando', vac_idle: 'En reposo', last_clean: 'Última: {time}', clean_all: 'Limpiar todo', clean_one: 'Limpiar: {room}', clean_rooms: 'Limpiar {n} habitaciones', pause: 'Pausar', resume: 'Seguir', go_home: 'Volver a la base', locate: 'Localizar', suction: 'Succión', part_clean: 'Toca limpiar', part_replace: 'Toca cambiar',
    opt_off: 'Apagado', opt_quiet: 'Silencio', opt_balanced: 'Equilibrado', opt_turbo: 'Turbo', opt_max: 'Máximo', opt_max_plus: 'Máximo+', opt_smart_mode: 'Inteligente', opt_custom: 'Personalizado', opt_low: 'Bajo', opt_medium: 'Medio', opt_high: 'Alto', opt_custom_water_flow: 'Caudal propio', opt_vacuum: 'Aspirar', opt_mop: 'Fregar', opt_vac_and_mop: 'Asp. y fregar', opt_standard: 'Normal', opt_deep: 'Profundo', opt_deep_plus: 'Profundo+', opt_fast: 'Rápido',
    err_waste_water_tank_full: 'Base: vacía el agua sucia', err_cleaning_tank_full_or_blocked: 'Base: bandeja de lavado llena o atascada', err_water_empty: 'Base: falta agua limpia', err_duct_blockage: 'Base: conducto atascado', err_no_dustbin: 'Falta el depósito de polvo', err_dirty_tank_latch_open: 'Base: depósito de agua sucia abierto', err_robot_trapped: 'El robot está atrapado', err_main_brush_jammed: 'Cepillo principal atascado', err_side_brush_jammed: 'Cepillo lateral atascado', err_wheels_jammed: 'Ruedas atascadas', err_wheels_suspended: 'Las ruedas no tocan el suelo', err_bumper_stuck: 'Parachoques atascado', err_lidar_blocked: 'Láser tapado', err_low_battery: 'Batería baja',
  },
};

// The card option wins over the language of the user. Anything that changes the texts is part of the key.
export const localeKey = (config, hass) => `${config.language || hass.locale?.language || hass.language || 'en'}|${hass.locale?.time_format || 'language'}`;

export function translator(key, currency = 'EUR') {
  const [lang, clock] = key.split('|');
  const strings = STRINGS[lang.split('-')[0]] || STRINGS.en;
  const locale = strings === STRINGS.en && !lang.startsWith('en') ? 'en' : lang;
  const time = { hour: '2-digit', minute: '2-digit', ...(clock === '24' ? { hourCycle: 'h23' } : clock === '12' ? { hour12: true } : {}) };
  const t = (id, vars = {}) => (strings[id] ?? STRINGS.en[id] ?? id).replace(/\{(\w+)\}/g, (_, k) => vars[k]);
  const nf = (n, d) => n.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
  const hm = (ts) => new Date(ts).toLocaleTimeString(locale, time).replace(/^0(?=.*[ap]\.?\s?m)/i, '');
  const dur = (ms) => { const m = Math.max(1, Math.round(ms / 60e3)); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
  const when = (ts, now = Date.now(), short = false) => {
    const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
    if (ts >= midnight.getTime()) return short ? hm(ts) : t('today_at', { time: hm(ts) });
    midnight.setDate(midnight.getDate() - 1);
    if (ts >= midnight.getTime()) return t('yesterday_at', { time: hm(ts) });
    return `${date(ts)}, ${hm(ts)}`;
  };
  const day = (iso, now = Date.now()) => {
    const d = new Date(iso), next = new Date(now); next.setDate(next.getDate() + 1);
    if (d.toDateString() === new Date(now).toDateString()) return t('today');
    if (d.toDateString() === next.toDateString()) return t('tomorrow');
    const n = d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '');
    return n[0].toUpperCase() + n.slice(1);
  };
  const date = (ts) => new Date(ts).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const money = (n, code) => n.toLocaleString(locale, { style: 'currency', currency: code || currency });
  // Last 24 h as a bar. `verb` is null while the history is still loading.
  const strip = (cycles, now, verb, none = t('unused')) => {
    const start = now - DAY, pct = (x) => ((Math.max(x, start) - start) / DAY) * 100;
    const recent = cycles.filter((x) => x.b > start), ms = recent.reduce((n, x) => n + x.b - Math.max(x.a, start), 0);
    const bars = recent.map((x) => `<i style="left:${pct(x.a)}%;width:${pct(x.b) - pct(x.a)}%"></i>`).join('');
    let ticks = '';
    const d = new Date(start); d.setMinutes(0, 0, 0);
    for (d.setHours(d.getHours() + 1); d.getTime() < now; d.setHours(d.getHours() + 1)) {
      const x = pct(d.getTime());
      if (d.getHours() % 3 === 0 && x > 2 && x < 98) ticks += `<span style="left:${x}%">${String(d.getHours()).padStart(2, '0')}h</span>`;
    }
    return `<div class="top"><span>${t('last_24h')}</span><span>${verb === null ? '' : ms ? `${verb} ${dur(ms)}` : none}</span></div><div class="bar">${bars}</div><div class="ticks">${ticks}</div>`;
  };
  return { key, t, nf, hm, dur, when, day, date, money, strip };
}
