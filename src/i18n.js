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
  const strip = (cycles, now, verb) => {
    const start = now - DAY, pct = (x) => ((Math.max(x, start) - start) / DAY) * 100;
    const recent = cycles.filter((x) => x.b > start), ms = recent.reduce((n, x) => n + x.b - Math.max(x.a, start), 0);
    const bars = recent.map((x) => `<i style="left:${pct(x.a)}%;width:${pct(x.b) - pct(x.a)}%"></i>`).join('');
    let ticks = '';
    const d = new Date(start); d.setMinutes(0, 0, 0);
    for (d.setHours(d.getHours() + 1); d.getTime() < now; d.setHours(d.getHours() + 1)) {
      const x = pct(d.getTime());
      if (d.getHours() % 3 === 0 && x > 2 && x < 98) ticks += `<span style="left:${x}%">${String(d.getHours()).padStart(2, '0')}h</span>`;
    }
    return `<div class="top"><span>${t('last_24h')}</span><span>${verb === null ? '' : ms ? `${verb} ${dur(ms)}` : t('unused')}</span></div><div class="bar">${bars}</div><div class="ticks">${ticks}</div>`;
  };
  return { key, t, nf, hm, dur, when, day, date, money, strip };
}
