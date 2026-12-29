console.info('Living Cards 0.1.0'); // x-releaser-pleaser-version
(() => {

  // src/history.js
  var BUCKET = 5 * 60000;
  var DAY = 24 * 3600000;
  var REFRESH_MS = 5 * 60000;
  function findCycles(buckets, threshold, gap = 10 * 60000) {
    const out = [];
    for (const b of buckets) {
      if (!(b.max >= threshold))
        continue;
      const last = out[out.length - 1];
      if (last && b.start - last.b <= gap)
        last.b = b.start + BUCKET;
      else
        out.push({ a: b.start, b: b.start + BUCKET });
    }
    return out;
  }
  function periodsOf(history, value, end) {
    const out = [], hit = typeof value === "function" ? value : (s) => s === value;
    history.forEach((p, i) => {
      if (hit(p.s)) {
        const a = p.lu * 1000, b = i + 1 < history.length ? history[i + 1].lu * 1000 : end, last = out[out.length - 1];
        if (last && last.b === a)
          last.b = b;
        else
          out.push({ a, b });
      }
    });
    return out;
  }
  async function dayHistory(hass, id, end = Date.now(), span = DAY) {
    return (await hass.callWS({ type: "history/history_during_period", start_time: new Date(end - span).toISOString(), end_time: new Date(end).toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true }))[id] || [];
  }
  var dayPeriods = async (hass, id, value) => periodsOf(await dayHistory(hass, id), value, Infinity);
  function hourlyMax(history, end) {
    const points = history.map((p) => ({ v: parseFloat(p.s), a: p.lu * 1000 }));
    return Array.from({ length: 24 }, (_, i) => {
      const from = end - (24 - i) * 3600000, to = from + 3600000;
      return Math.max(0, ...points.filter((p, n) => p.a < to && (points[n + 1]?.a ?? Infinity) > from && !Number.isNaN(p.v)).map((p) => p.v));
    });
  }
  function livePeriods(periods, on, changed, now) {
    const out = (periods || []).map((x) => ({ ...x })), last = out[out.length - 1], open = last?.b === Infinity;
    if (on && !open)
      out.push({ a: changed, b: Infinity });
    else if (!on && open)
      last.b = Math.max(last.a, changed);
    else if (on && last.a <= now - DAY + 2 * REFRESH_MS)
      last.a = Math.min(last.a, changed);
    return clip(out, now);
  }
  var knownStates = (history) => history.filter((p) => !["unavailable", "unknown"].includes(p.s));
  var clip = (periods, now) => (periods || []).map((x) => ({ a: x.a, b: Math.min(x.b, now) }));
  var readings = (history) => history.map((p) => ({ at: p.lu * 1000, v: parseFloat(p.s) })).filter((p) => !Number.isNaN(p.v));
  function stepPath(points, from, to, w, h) {
    const f = (n) => Math.round(n * 10) / 10, x = (at) => f((Math.min(to, Math.max(from, at)) - from) / (to - from) * w), y = (v) => f(h - Math.min(100, Math.max(0, v)) / 100 * h);
    return points.length ? `${points.map((p, i) => i ? `H${x(p.at)}V${y(p.v)}` : `M${x(p.at)},${y(p.v)}`).join("")}H${f(w)}` : "";
  }

  // src/i18n.js
  var STRINGS = {
    en: {
      offline: "Offline",
      on: "On",
      off: "Off",
      toggle: "Turn on or off",
      since: "since {time}",
      since_when: "Since {time}",
      no_data: "No data",
      today: "Today",
      tomorrow: "Tomorrow",
      month: "This month",
      week: "7 days",
      today_at: "today at {time}",
      yesterday_at: "yesterday at {time}",
      last_24h: "Last 24 h",
      unused: "not used",
      raise: "Raise",
      lower: "Lower",
      stop: "Stop",
      hold_raise: "Raise, press and hold",
      hold_lower: "Lower, press and hold",
      going_up: "Going up…",
      going_down: "Going down…",
      position: "Position",
      appliance: "Appliance",
      running: "Running",
      running_for: "running",
      idle: "Idle",
      no_history: "no history",
      no_power: "No power draw",
      last_used: "Last used",
      unused_week: "Not used in 7 days",
      use: "use",
      uses: "uses",
      heating_name: "Heating",
      heating: "Heating",
      heating_for: "heating",
      heating_ready: "On · at temperature",
      window_open: "Window open · paused",
      humidity: "Humidity",
      target: "Target",
      batteries: "Batteries",
      batteries_low: "{n} low",
      batteries_ok: "All good",
      loading_forecast: "Loading forecast…",
      no_forecast: "No forecast",
      blind: "Blind",
      blind_closed: "Closed",
      blind_open: "Fully open",
      blind_mostly_open: "Mostly open",
      blind_mostly_closed: "Mostly closed",
      blind_half: "Half open",
      moving_to: "Moving to {n} %",
      purifier: "Air purifier",
      auto: "Auto",
      silent: "Silent",
      manual: "Manual",
      on_for: "on",
      filter: "Filter",
      filter_left: "{n} % left",
      filter_replace: "{n} % · replace it",
      air: "Air",
      q_very_good: "Very good",
      q_good: "Good",
      q_medium: "Medium",
      q_poor: "Poor",
      q_very_poor: "Very poor",
      q_extremely_poor: "Extremely poor",
      temperature: "Temperature",
      co2: "CO₂",
      pm25: "Particles",
      m_cold: "Cold",
      m_cool: "Cool",
      m_comfortable: "Comfortable",
      m_warm: "Warm",
      m_hot: "Hot",
      m_dry: "Dry",
      m_fine: "Fine",
      m_humid: "Humid",
      m_very_humid: "Very humid",
      m_fresh_air: "Fresh air",
      m_stuffy: "A bit stuffy",
      m_ventilate: "Open a window",
      presence: "Presence",
      occupied: "Occupied",
      empty: "Empty",
      occupied_for: "occupied",
      light: "Light",
      brightness: "Brightness",
      external: "External control",
      solid: "Solid color",
      warm_white: "Warm white",
      cool_white: "Cool white",
      red: "Red",
      green: "Green",
      blue: "Blue",
      purple: "Purple",
      desk: "Desk",
      standing: "Standing",
      sitting: "Sitting",
      standing_today: "Standing today",
      sitting_today: "Sitting today",
      plant: "Plant",
      plant_ok: "Doing well",
      plant_check: "Needs attention",
      plant_moisture_low: "Thirsty",
      plant_moisture_high: "Too much water",
      plant_temperature_low: "Too cold",
      plant_temperature_high: "Too hot",
      plant_light_low: "Too little light",
      plant_light_high: "Too much light",
      plant_food_low: "Low nutrients",
      plant_food_high: "Too much fertilizer",
      plant_air_low: "Dry air",
      plant_air_high: "Humid air",
      soil_moisture: "Soil moisture",
      last_days: "Last {n} days",
      ideal: "ideal {min}–{max} %",
      fertilizer: "Nutrients",
      watering: "Watered",
      yesterday: "Yesterday",
      days_ago: "{n} days ago",
      next_time: "next: {day}",
      of_minimum: "of the minimum",
      of_maximum: "of the maximum",
      door: "Door",
      window: "Window",
      is_open: "Open",
      is_closed: "Closed",
      open_for: "open",
      not_opened: "not opened",
      closed_all_day: "Closed all day",
      opened_never: "Not opened today",
      opened_once: "Opened once today",
      opened_times: "Opened {n} times today",
      projector: "Projector",
      tv: "TV",
      music: "Music",
      playing: "Playing",
      paused: "Paused",
      nothing_playing: "Nothing playing",
      playing_for: "playing",
      volume: "Volume",
      previous: "Previous",
      next: "Next",
      play_pause: "Play or pause",
      viewers: "Streaming",
      m_nobody: "Nobody watching",
      m_watching: "Watching",
      printer: "3D printer",
      printer_printing: "Printing",
      printer_preparing: "Getting ready",
      printer_paused: "Paused",
      printer_done: "Finished",
      printer_failed: "Stopped",
      printer_idle: "Idle",
      printer_ready: "Ready",
      printing_for: "printing",
      time_left: "{time} left",
      nozzle: "Nozzle",
      bed: "Bed",
      layer: "Layer",
      car: "Car",
      confirm: "Confirm?",
      data_from: "Last data: {time}",
      car_charging: "Charging",
      car_driving: "Driving",
      car_parked: "Parked",
      car_asleep: "Asleep",
      range: "range",
      limit: "Limit",
      last_7_days: "Battery, last 7 days",
      driven: "{n} driven",
      not_driven: "not driven",
      odometer: "Odometer",
      software: "Software",
      update_ready: "Update ready",
      doors: "Doors",
      windows: "Windows",
      trunk: "Boot",
      frunk: "Bonnet",
      open_doors: "Open",
      open_windows: "Open",
      open_trunk: "Open",
      open_frunk: "Open",
      closed_doors: "Closed",
      closed_windows: "Closed",
      closed_trunk: "Closed",
      closed_frunk: "Closed",
      n_open: "{n} open",
      tyre_fl: "Front left",
      tyre_fr: "Front right",
      tyre_rl: "Rear left",
      tyre_rr: "Rear right",
      tyres_fine: "Tyres fine",
      doors_open: "Doors open",
      windows_open: "Windows open",
      trunk_open: "Boot open",
      frunk_open: "Bonnet open",
      tyre_low: "Low tyre",
      tyre_high: "Overinflated tyre",
      all_closed: "All closed",
      locked: "Locked",
      unlocked: "Not locked",
      sentry_on: "Guard on",
      sentry_off: "Guard off",
      charge: "Charging",
      charge_limit: "Charge limit",
      fast_charge_limit: "Fast charge limit",
      place_home: "At home",
      place_not_home: "Away from home",
      opt_on: "On",
      charge_current: "Current",
      charge_charging: "Charging",
      charge_done: "Fully charged",
      charge_plugged: "Plugged in",
      charge_unplugged: "Unplugged",
      charge_idle: "Not charging",
      schedule: "Scheduled charging",
      set_to: "Set to {n}",
      total: "Total",
      car_climate: "Climate",
      air_off: "Off",
      air_keep: "On",
      air_heat: "Warming up",
      air_cool: "Cooling down",
      outside: "Outside: {n}",
      turn_on: "Turn on",
      turn_off: "Turn off",
      vacuum: "Vacuum",
      battery: "battery",
      map: "Map",
      vac_cleaning: "Cleaning",
      vac_returning: "Going home",
      vac_paused: "Paused",
      vac_error: "Needs help",
      vac_docked: "At its dock",
      vac_charging: "Charging",
      vac_idle: "Idle",
      last_clean: "Last: {time}",
      clean_all: "Clean everything",
      clean_one: "Clean: {room}",
      clean_rooms: "Clean {n} rooms",
      pause: "Pause",
      resume: "Continue",
      go_home: "Back to the dock",
      locate: "Find it",
      suction: "Suction",
      part_clean: "Clean it",
      part_replace: "Replace it",
      opt_off: "Off",
      opt_quiet: "Quiet",
      opt_balanced: "Balanced",
      opt_turbo: "Turbo",
      opt_max: "Max",
      opt_max_plus: "Max+",
      opt_smart_mode: "Smart",
      opt_custom: "Custom",
      opt_low: "Low",
      opt_medium: "Medium",
      opt_high: "High",
      opt_custom_water_flow: "Custom flow",
      opt_vacuum: "Vacuum",
      opt_mop: "Mop",
      opt_vac_and_mop: "Vac + mop",
      opt_standard: "Standard",
      opt_deep: "Deep",
      opt_deep_plus: "Deep+",
      opt_fast: "Fast",
      err_waste_water_tank_full: "Dock: empty the dirty water",
      err_cleaning_tank_full_or_blocked: "Dock: cleaning tray full or blocked",
      err_water_empty: "Dock: out of clean water",
      err_duct_blockage: "Dock: duct blocked",
      err_no_dustbin: "The dustbin is missing",
      err_dirty_tank_latch_open: "Dock: dirty water tank open",
      err_robot_trapped: "The robot is trapped",
      err_main_brush_jammed: "Main brush jammed",
      err_side_brush_jammed: "Side brush jammed",
      err_wheels_jammed: "Wheels jammed",
      err_wheels_suspended: "The wheels do not touch the floor",
      err_bumper_stuck: "Bumper stuck",
      err_lidar_blocked: "Laser blocked",
      err_low_battery: "Low battery"
    },
    es: {
      offline: "Sin conexión",
      on: "Encendido",
      off: "Apagado",
      toggle: "Encender o apagar",
      since: "desde {time}",
      since_when: "Desde {time}",
      no_data: "Sin datos",
      today: "Hoy",
      tomorrow: "Mañana",
      month: "Este mes",
      week: "7 días",
      today_at: "hoy a las {time}",
      yesterday_at: "ayer a las {time}",
      last_24h: "Últimas 24 h",
      unused: "sin usar",
      raise: "Subir",
      lower: "Bajar",
      stop: "Parar",
      hold_raise: "Subir, mantener pulsado",
      hold_lower: "Bajar, mantener pulsado",
      going_up: "Subiendo…",
      going_down: "Bajando…",
      position: "Posición",
      appliance: "Electrodoméstico",
      running: "En marcha",
      running_for: "en marcha",
      idle: "En reposo",
      no_history: "sin historial",
      no_power: "Sin consumo",
      last_used: "Último uso",
      unused_week: "Sin usar en 7 días",
      use: "uso",
      uses: "usos",
      heating_name: "Calefacción",
      heating: "Calentando",
      heating_for: "calentando",
      heating_ready: "Encendida · ya en temperatura",
      window_open: "Ventana abierta · en pausa",
      humidity: "Humedad",
      target: "Objetivo",
      batteries: "Baterías",
      batteries_low: "Bajas: {n}",
      batteries_ok: "Todas bien",
      loading_forecast: "Cargando previsión…",
      no_forecast: "Sin previsión",
      blind: "Persiana",
      blind_closed: "Cerrada",
      blind_open: "Abierta del todo",
      blind_mostly_open: "Casi abierta",
      blind_mostly_closed: "Casi cerrada",
      blind_half: "A media altura",
      moving_to: "Yendo al {n} %",
      purifier: "Purificador",
      auto: "Automático",
      silent: "Silencio",
      manual: "Manual",
      on_for: "encendido",
      filter: "Filtro",
      filter_left: "queda {n} %",
      filter_replace: "{n} % · cámbialo",
      air: "Aire",
      q_very_good: "Muy bueno",
      q_good: "Bueno",
      q_medium: "Regular",
      q_poor: "Malo",
      q_very_poor: "Muy malo",
      q_extremely_poor: "Pésimo",
      temperature: "Temperatura",
      co2: "CO₂",
      pm25: "Partículas",
      m_cold: "Frío",
      m_cool: "Fresco",
      m_comfortable: "Agradable",
      m_warm: "Calor",
      m_hot: "Mucho calor",
      m_dry: "Seco",
      m_fine: "Bien",
      m_humid: "Húmedo",
      m_very_humid: "Muy húmedo",
      m_fresh_air: "Aire fresco",
      m_stuffy: "Algo cargado",
      m_ventilate: "Toca ventilar",
      presence: "Presencia",
      occupied: "Hay alguien",
      empty: "Vacío",
      occupied_for: "con gente",
      light: "Luz",
      brightness: "Brillo",
      external: "Modo externo",
      solid: "Color fijo",
      warm_white: "Cálido",
      cool_white: "Frío",
      red: "Rojo",
      green: "Verde",
      blue: "Azul",
      purple: "Morado",
      desk: "Mesa",
      standing: "De pie",
      sitting: "Sentado",
      standing_today: "De pie hoy",
      sitting_today: "Sentado hoy",
      plant: "Planta",
      plant_ok: "Está bien",
      plant_check: "Necesita atención",
      plant_moisture_low: "Tiene sed",
      plant_moisture_high: "Demasiada agua",
      plant_temperature_low: "Pasa frío",
      plant_temperature_high: "Pasa calor",
      plant_light_low: "Poca luz",
      plant_light_high: "Demasiada luz",
      plant_food_low: "Poco abono",
      plant_food_high: "Demasiado abono",
      plant_air_low: "Aire seco",
      plant_air_high: "Aire húmedo",
      soil_moisture: "Humedad de la tierra",
      last_days: "Últimos {n} días",
      ideal: "ideal {min}–{max} %",
      fertilizer: "Abono",
      watering: "Riego",
      yesterday: "Ayer",
      days_ago: "Hace {n} días",
      next_time: "próximo: {day}",
      of_minimum: "del mínimo",
      of_maximum: "del máximo",
      door: "Puerta",
      window: "Ventana",
      is_open: "Abierta",
      is_closed: "Cerrada",
      open_for: "abierta",
      not_opened: "sin abrir",
      closed_all_day: "Cerrada todo el día",
      opened_never: "Hoy no se ha abierto",
      opened_once: "Abierta 1 vez hoy",
      opened_times: "Abierta {n} veces hoy",
      projector: "Proyector",
      tv: "Tele",
      music: "Música",
      playing: "Reproduciendo",
      paused: "En pausa",
      nothing_playing: "Nada sonando",
      playing_for: "sonando",
      volume: "Volumen",
      previous: "Anterior",
      next: "Siguiente",
      play_pause: "Reproducir o pausar",
      viewers: "Streaming",
      m_nobody: "Nadie viendo",
      m_watching: "Viendo algo",
      printer: "Impresora 3D",
      printer_printing: "Imprimiendo",
      printer_preparing: "Preparándose",
      printer_paused: "En pausa",
      printer_done: "Terminada",
      printer_failed: "Detenida",
      printer_idle: "En reposo",
      printer_ready: "Lista",
      printing_for: "imprimiendo",
      time_left: "quedan {time}",
      nozzle: "Boquilla",
      bed: "Cama",
      layer: "Capa",
      car: "Coche",
      confirm: "¿Confirmar?",
      data_from: "Último dato: {time}",
      car_charging: "Cargando",
      car_driving: "En marcha",
      car_parked: "Aparcado",
      car_asleep: "Dormido",
      range: "autonomía",
      limit: "Límite",
      last_7_days: "Batería, últimos 7 días",
      driven: "{n} hechos",
      not_driven: "sin moverse",
      odometer: "Kilómetros",
      software: "Software",
      update_ready: "Hay actualización",
      doors: "Puertas",
      windows: "Ventanas",
      trunk: "Maletero",
      frunk: "Capó",
      open_doors: "Abiertas",
      open_windows: "Abiertas",
      open_trunk: "Abierto",
      open_frunk: "Abierto",
      closed_doors: "Cerradas",
      closed_windows: "Cerradas",
      closed_trunk: "Cerrado",
      closed_frunk: "Cerrado",
      n_open: "{n} sin cerrar",
      tyre_fl: "Del. izq.",
      tyre_fr: "Del. der.",
      tyre_rl: "Tras. izq.",
      tyre_rr: "Tras. der.",
      tyres_fine: "Ruedas bien",
      doors_open: "Puertas abiertas",
      windows_open: "Ventanas abiertas",
      trunk_open: "Maletero abierto",
      frunk_open: "Capó abierto",
      tyre_low: "Rueda baja",
      tyre_high: "Rueda muy inflada",
      all_closed: "Todo cerrado",
      locked: "Con cierre",
      unlocked: "Sin cierre",
      sentry_on: "Centinela activo",
      sentry_off: "Centinela apagado",
      charge: "Carga",
      charge_limit: "Límite de carga",
      fast_charge_limit: "Límite en carga rápida",
      place_home: "En casa",
      place_not_home: "Fuera de casa",
      opt_on: "Encendido",
      charge_current: "Intensidad",
      charge_charging: "Cargando",
      charge_done: "Carga completa",
      charge_plugged: "Enchufado",
      charge_unplugged: "Desenchufado",
      charge_idle: "Sin cargar",
      schedule: "Carga programada",
      set_to: "Poner a {n}",
      total: "Total",
      car_climate: "Clima",
      air_off: "Apagado",
      air_keep: "Encendido",
      air_heat: "Calentando",
      air_cool: "Enfriando",
      outside: "Fuera: {n}",
      turn_on: "Encender",
      turn_off: "Apagar",
      vacuum: "Robot aspirador",
      battery: "batería",
      map: "Mapa",
      vac_cleaning: "Limpiando",
      vac_returning: "Volviendo a la base",
      vac_paused: "En pausa",
      vac_error: "Necesita ayuda",
      vac_docked: "En la base",
      vac_charging: "Cargando",
      vac_idle: "En reposo",
      last_clean: "Última: {time}",
      clean_all: "Limpiar todo",
      clean_one: "Limpiar: {room}",
      clean_rooms: "Limpiar {n} habitaciones",
      pause: "Pausar",
      resume: "Seguir",
      go_home: "Volver a la base",
      locate: "Localizar",
      suction: "Succión",
      part_clean: "Toca limpiar",
      part_replace: "Toca cambiar",
      opt_off: "Apagado",
      opt_quiet: "Silencio",
      opt_balanced: "Equilibrado",
      opt_turbo: "Turbo",
      opt_max: "Máximo",
      opt_max_plus: "Máximo+",
      opt_smart_mode: "Inteligente",
      opt_custom: "Personalizado",
      opt_low: "Bajo",
      opt_medium: "Medio",
      opt_high: "Alto",
      opt_custom_water_flow: "Caudal propio",
      opt_vacuum: "Aspirar",
      opt_mop: "Fregar",
      opt_vac_and_mop: "Asp. y fregar",
      opt_standard: "Normal",
      opt_deep: "Profundo",
      opt_deep_plus: "Profundo+",
      opt_fast: "Rápido",
      err_waste_water_tank_full: "Base: vacía el agua sucia",
      err_cleaning_tank_full_or_blocked: "Base: bandeja de lavado llena o atascada",
      err_water_empty: "Base: falta agua limpia",
      err_duct_blockage: "Base: conducto atascado",
      err_no_dustbin: "Falta el depósito de polvo",
      err_dirty_tank_latch_open: "Base: depósito de agua sucia abierto",
      err_robot_trapped: "El robot está atrapado",
      err_main_brush_jammed: "Cepillo principal atascado",
      err_side_brush_jammed: "Cepillo lateral atascado",
      err_wheels_jammed: "Ruedas atascadas",
      err_wheels_suspended: "Las ruedas no tocan el suelo",
      err_bumper_stuck: "Parachoques atascado",
      err_lidar_blocked: "Láser tapado",
      err_low_battery: "Batería baja"
    }
  };
  var localeKey = (config, hass) => `${config.language || hass.locale?.language || hass.language || "en"}|${hass.locale?.time_format || "language"}`;
  function translator(key, currency = "EUR") {
    const [lang, clock] = key.split("|");
    const strings = STRINGS[lang.split("-")[0]] || STRINGS.en;
    const locale = strings === STRINGS.en && !lang.startsWith("en") ? "en" : lang;
    const time = { hour: "2-digit", minute: "2-digit", ...clock === "24" ? { hourCycle: "h23" } : clock === "12" ? { hour12: true } : {} };
    const t = (id, vars = {}) => (strings[id] ?? STRINGS.en[id] ?? id).replace(/\{(\w+)\}/g, (_, k) => vars[k]);
    const nf = (n, d) => n.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
    const hm = (ts) => new Date(ts).toLocaleTimeString(locale, time).replace(/^0(?=.*[ap]\.?\s?m)/i, "");
    const dur = (ms) => {
      const m = Math.max(1, Math.round(ms / 60000));
      return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`;
    };
    const when = (ts, now = Date.now(), short = false) => {
      const midnight = new Date(now);
      midnight.setHours(0, 0, 0, 0);
      if (ts >= midnight.getTime())
        return short ? hm(ts) : t("today_at", { time: hm(ts) });
      midnight.setDate(midnight.getDate() - 1);
      if (ts >= midnight.getTime())
        return t("yesterday_at", { time: hm(ts) });
      return `${date(ts)}, ${hm(ts)}`;
    };
    const day = (iso, now = Date.now()) => {
      const d = new Date(iso), next = new Date(now);
      next.setDate(next.getDate() + 1);
      if (d.toDateString() === new Date(now).toDateString())
        return t("today");
      if (d.toDateString() === next.toDateString())
        return t("tomorrow");
      const n = d.toLocaleDateString(locale, { weekday: "short" }).replace(".", "");
      return n[0].toUpperCase() + n.slice(1);
    };
    const date = (ts) => new Date(ts).toLocaleDateString(locale, { day: "numeric", month: "short" });
    const money = (n, code) => n.toLocaleString(locale, { style: "currency", currency: code || currency });
    const strip = (cycles, now, verb, none = t("unused")) => {
      const start = now - DAY, pct = (x) => (Math.max(x, start) - start) / DAY * 100;
      const recent = cycles.filter((x) => x.b > start), ms = recent.reduce((n, x) => n + x.b - Math.max(x.a, start), 0);
      const bars = recent.map((x) => `<i style="left:${pct(x.a)}%;width:${pct(x.b) - pct(x.a)}%"></i>`).join("");
      let ticks = "";
      const d = new Date(start);
      d.setMinutes(0, 0, 0);
      for (d.setHours(d.getHours() + 1);d.getTime() < now; d.setHours(d.getHours() + 1)) {
        const x = pct(d.getTime());
        if (d.getHours() % 3 === 0 && x > 2 && x < 98)
          ticks += `<span style="left:${x}%">${String(d.getHours()).padStart(2, "0")}h</span>`;
      }
      return `<div class="top"><span>${t("last_24h")}</span><span>${verb === null ? "" : ms ? `${verb} ${dur(ms)}` : none}</span></div><div class="bar">${bars}</div><div class="ticks">${ticks}</div>`;
    };
    return { key, t, nf, hm, dur, when, day, date, money, strip };
  }

  // src/base.js
  var esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  class LivingCard extends (globalThis.HTMLElement || class {
  }) {
    setConfig(config) {
      this._config = this.parse(config);
      if (!this.shadowRoot)
        this.attachShadow({ mode: "open" });
      this.forget();
      this.i = null;
      if (this._hass)
        this.hass = this._hass;
    }
    parse(config) {
      if (config.entity === undefined)
        throw new Error("entity is required");
      return { ...config };
    }
    set hass(hass) {
      const key = localeKey(this._config, hass);
      let old = this._hass?.states;
      this._hass = hass;
      if (this.i?.key !== key) {
        this.i = translator(key, hass.config?.currency);
        this._shown = {};
        this._last = 0;
        old = undefined;
        this.build();
      }
      if (old)
        this.changed(old);
      if (this.load && (!this._last || this.reload(old)))
        this._refresh();
      if (!old || this.watched().some((e) => old[e] !== hass.states[e]))
        this.render();
    }
    connectedCallback() {
      if (!this.load)
        return;
      clearInterval(this._timer);
      this._timer = setInterval(() => this._refresh(), REFRESH_MS);
      if (this.i && Date.now() - this._last > REFRESH_MS)
        this._refresh();
    }
    disconnectedCallback() {
      clearInterval(this._timer);
    }
    async _refresh() {
      if (!this.i)
        return;
      const seq = this._seq = (this._seq || 0) + 1;
      this._last = Date.now();
      let data;
      try {
        data = await this.load();
      } catch (err) {
        console.warn(`${this.localName}: history request failed`, err);
      }
      if (seq !== this._seq || !this.i)
        return;
      this.loaded(data);
      this.render();
    }
    watched() {
      return [this._config.entity];
    }
    reload() {
      return false;
    }
    changed() {}
    forget() {}
    getGridOptions() {
      return { columns: 12, rows: "auto" };
    }
    call(domain, service, data = {}) {
      return this._hass.callService(domain, service, data, { entity_id: this._config.entity });
    }
    more(entityId) {
      this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } }));
    }
  }

  // src/styles.js
  var COLORS = { heat: "255,112,67", wash: "33,150,243", spin: "0,188,212", cook: "255,120,30", water: "3,169,244", run: "76,175,80", done: "76,175,80", off: "158,158,158", lost: "219,68,55", dry: "33,150,243", idle: "255,152,0", clothes: "171,71,188", full: "219,68,55", warm: "255,112,67", ready: "255,152,0" };
  var orbHtml = (icon) => `<div class="orb"><div class="water"></div><div class="fx"><i></i><i></i><i></i><i></i><i></i></div><ha-icon icon="${icon}"></ha-icon></div>`;
  var ORB_STYLE = `
  .orb{position:relative;flex:none;width:76px;height:76px;border-radius:50%;overflow:hidden;isolation:isolate;background:rgba(127,127,127,.1);box-shadow:inset 0 0 0 1px rgba(127,127,127,.22);transition:box-shadow .6s}
  .on .orb,.p-done .orb{box-shadow:inset 0 0 0 2px rgba(var(--c),.65)}
  .orb ha-icon{position:absolute;inset:0;margin:auto;width:42px;height:42px;display:flex;align-items:center;justify-content:center;--mdc-icon-size:42px;color:#9e9e9e;opacity:.7;transform-origin:50% 55%;transition:color .6s}
  .on ha-icon,.p-done ha-icon{color:var(--primary-text-color);opacity:1}
  .water{position:absolute;left:-60%;width:220%;height:220%;top:calc(100% - var(--level));border-radius:41%;background:rgba(var(--c),.5);opacity:0;transition:top 1s ease,opacity .6s,background .6s}
  .fx{position:absolute;inset:0;pointer-events:none} .fx i{position:absolute;display:block;opacity:0}
  .p-wash .water,.p-heat .water,.p-spin .water,.p-water .water{opacity:1;animation:turn 5s linear infinite}
  .p-water .water{animation-duration:11s} .p-spin .water{animation-duration:1.4s}
  .p-wash ha-icon,.p-heat ha-icon{animation:rock 1.5s ease-in-out infinite}
  .p-spin ha-icon{animation:rattle .22s linear infinite}
  .p-spin .orb::after{content:'';position:absolute;inset:5px;border-radius:50%;border:3px solid transparent;border-top-color:rgb(var(--c));border-bottom-color:rgba(var(--c),.45);animation:turn .7s linear infinite}
  .p-wash .fx i,.p-heat .fx i,.p-water .fx i{bottom:3px;width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.7);box-shadow:0 0 0 1px rgba(var(--c),.55);animation:rise 2.2s ease-in infinite}
  .p-water .fx i{animation-duration:4.5s} .p-heat .fx i{animation-duration:1.3s}
  .fx i:nth-child(1){left:22%} .fx i:nth-child(2){left:42%;animation-delay:.5s!important;scale:.7} .fx i:nth-child(3){left:60%;animation-delay:1s!important} .fx i:nth-child(4){left:74%;animation-delay:.3s!important;scale:.6} .fx i:nth-child(5){left:32%;animation-delay:1.4s!important;scale:.8}
  .p-cook .orb{background:radial-gradient(circle at 50% 105%,rgba(255,60,0,.75),rgba(var(--c),.38) 45%,transparent 78%),rgba(127,127,127,.1);animation:ember 1.3s ease-in-out infinite alternate}
  .p-cook ha-icon{animation:shake .5s ease-in-out infinite}
  .p-cook .fx i{bottom:6px;width:5px;height:24px;border-radius:5px;background:linear-gradient(0deg,transparent,rgba(255,190,120,.95),transparent);animation:steam 1.8s ease-out infinite}
  .p-warm .orb{background:radial-gradient(circle at 50% 105%,rgba(255,60,0,.6),rgba(var(--c),.32) 50%,transparent 80%),rgba(127,127,127,.1);animation:ember 2.6s ease-in-out infinite alternate}
  .p-warm .fx i{bottom:6px;width:5px;height:24px;border-radius:5px;background:linear-gradient(0deg,transparent,rgba(255,150,80,.95),transparent);animation:steam 2.8s ease-out infinite}
  .p-run ha-icon{animation:shake 1.2s ease-in-out infinite}
  .p-done .water{opacity:.45} .p-done .orb{animation:breathe 4s ease-in-out infinite}
  @keyframes turn{to{transform:rotate(360deg)}}
  @keyframes rock{0%,100%{transform:rotate(0)}25%{transform:rotate(9deg) translateY(-2px)}75%{transform:rotate(-9deg) translateY(2px)}}
  @keyframes rattle{0%,100%{transform:translate(0,0)}25%{transform:translate(1.5px,-1.5px) rotate(2deg)}50%{transform:translate(-1.5px,1px)}75%{transform:translate(1px,1.5px) rotate(-2deg)}}
  @keyframes shake{0%,100%{transform:rotate(0)}25%{transform:rotate(3deg) translateY(-1px)}75%{transform:rotate(-3deg) translateY(1px)}}
  @keyframes rise{0%{transform:translateY(6px);opacity:0}25%{opacity:1}85%{opacity:.9}100%{transform:translateY(calc(var(--rise,20px) * -1));opacity:0}}
  @keyframes steam{0%{transform:translateY(12px) scaleY(.6);opacity:0}40%{opacity:.95}100%{transform:translateY(-46px) scaleY(1.2);opacity:0}}
  @keyframes ember{from{box-shadow:inset 0 0 0 2px rgba(var(--c),.5),inset 0 -8px 16px rgba(255,60,0,.25)}to{box-shadow:inset 0 0 0 2px rgba(var(--c),.95),inset 0 -16px 26px rgba(255,60,0,.65)}}
  @keyframes breathe{50%{opacity:.55}}
  @keyframes blink{50%{opacity:.35}}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important}}`;
  var ICON_STYLE = "ha-icon{display:flex;align-items:center;justify-content:center}";
  var STYLE = `
  ${ICON_STYLE}
  ha-card{position:relative;padding:16px 20px;cursor:pointer;overflow:hidden;color:var(--primary-text-color);--c:158,158,158;--level:0%}
  ha-card>*{position:relative}
  .glow{position:absolute!important;inset:0;pointer-events:none;opacity:0;transition:opacity 1s;background:radial-gradient(circle at calc(100% - 58px) 82px,rgba(var(--c),.28),transparent 62%)}
  .on .glow{opacity:1;animation:breathe 4s ease-in-out infinite} .p-done .glow{opacity:.6}
  .pill{display:inline-flex;align-items:center;gap:7px;max-width:100%;box-sizing:border-box;padding:4px 11px;border-radius:20px;font-size:12px;font-weight:600;background:rgba(var(--c),.16);transition:background .6s}
  .pill::before{content:'';flex:none;width:8px;height:8px;border-radius:50%;background:rgb(var(--c))}
  .on .pill::before{animation:blink 1.6s ease-in-out infinite}
  .main{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0 12px}
  .name{font-size:14px;font-weight:500} .w{font-size:2.6em;line-height:1.15;font-weight:700;opacity:.4;white-space:nowrap} .on .w{opacity:1} .w small{font-size:.45em;margin-left:4px}
  .top{display:flex;justify-content:space-between;font-size:12px;opacity:.75;margin-bottom:5px}
  .bar{position:relative;height:14px;border-radius:7px;overflow:hidden;background:rgba(127,127,127,.16)} .bar i{position:absolute;top:0;bottom:0;min-width:2px;background:#4caf50}
  .ticks{position:relative;height:14px;margin:3px 0 10px;font-size:10px;opacity:.6} .ticks span{position:absolute;transform:translateX(-50%)}
  .cells{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px} .cells div{display:flex;flex-direction:column;align-items:center;padding:7px 4px;border-radius:12px;background:rgba(127,127,127,.09)}
  .cells b{font-size:14px;white-space:nowrap} .cells span{font-size:11px;opacity:.7}`;
  var RANGE_STYLE = `
  input{-webkit-appearance:none;appearance:none;width:100%;margin:0;height:28px;background:none;cursor:pointer;touch-action:pan-y;outline-offset:2px}
  input::-webkit-slider-runnable-track{height:8px;border-radius:5px;background:linear-gradient(90deg,rgb(var(--c)) var(--v),rgba(127,127,127,.25) var(--v))} input::-moz-range-track{height:8px;border-radius:5px;background:linear-gradient(90deg,rgb(var(--c)) var(--v),rgba(127,127,127,.25) var(--v))}
  input::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:rgb(var(--c));border:3px solid #fff;box-sizing:border-box;box-shadow:0 1px 4px rgba(0,0,0,.35)} input::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:rgb(var(--c));border:3px solid #fff;box-sizing:border-box;box-shadow:0 1px 4px rgba(0,0,0,.35)}`;
  var BUTTON_STYLE = `
  button,select{all:unset;box-sizing:border-box;cursor:pointer;min-width:0;height:44px;display:flex;align-items:center;justify-content:center;gap:7px;border-radius:14px;font-size:13px;font-weight:600;background:rgba(127,127,127,.12);-webkit-tap-highlight-color:transparent;--mdc-icon-size:21px}
  button:focus-visible,select:focus-visible{outline:2px solid rgb(var(--c))} button:active{background:rgba(var(--c),.35)} button.sel{background:rgba(var(--c),.85);color:#fff} button[disabled],select[disabled]{opacity:.35;cursor:default;pointer-events:none}`;

  // src/cards/appliance.js
  var UNITS = { mW: 0.001, W: 1, kW: 1000, MW: 1e6, Wh: 0.001, kWh: 1, MWh: 1000, MJ: 1 / 3.6, GJ: 1000 / 3.6 };
  var reading = (st) => parseFloat(st?.state) * (UNITS[st?.attributes?.unit_of_measurement] ?? 1);
  function costOf(hours, tariff) {
    return hours.reduce((sum, h) => {
      const hour = new Date(h.start).getHours();
      const { cheap_from: from, cheap_to: to } = tariff;
      const cheap = from <= to ? hour >= from && hour < to : hour >= from || hour < to;
      return sum + (h.change || 0) * (cheap ? tariff.cheap_price : tariff.price);
    }, 0);
  }
  function withLive(hours, meter, now) {
    const last = hours[hours.length - 1], extra = meter - last?.state;
    return extra > 0 ? [...hours, { start: now, change: extra }] : hours;
  }
  function phaseOf(effect, watts, { lost, active, always, doneAgo }) {
    if (lost)
      return "lost";
    if (always)
      return watts > 0 ? effect === "water" ? "water" : "run" : "off";
    if (active) {
      if (effect === "wash")
        return watts >= 1000 ? "heat" : watts >= 150 ? "spin" : "wash";
      return effect === "cook" ? "cook" : "run";
    }
    return doneAgo < 60 * 60000 ? "done" : "off";
  }
  function levelOf(cycles, elapsed) {
    const past = cycles.slice(0, -1).map((c) => c.b - c.a).filter((d) => d > 20 * 60000).sort((a, b) => a - b);
    const usual = past[Math.floor(past.length / 2)] || 90 * 60000;
    return Math.round(Math.min(90, Math.max(18, elapsed / usual * 100)));
  }
  var riseOf = (level) => Math.max(4, Math.round(level / 100 * 76 - 10));

  class ApplianceCard extends LivingCard {
    static getStubConfig() {
      return { power_entity: "", energy_entity: "" };
    }
    parse(config) {
      if (config.power_entity === undefined || config.energy_entity === undefined)
        throw new Error("power_entity and energy_entity are required");
      if (config.tariff && typeof config.tariff.price !== "number")
        throw new Error("tariff.price must be a number");
      const tariff = config.tariff && { cheap_from: 0, cheap_to: 0, cheap_price: config.tariff.price, ...config.tariff };
      return { icon: "mdi:power-plug", threshold: 5, always_on: false, effect: "", ...config, tariff };
    }
    watched() {
      return [this._config.power_entity];
    }
    getCardSize() {
      return this._config?.always_on ? 3 : 4;
    }
    build() {
      const c = this._config, root = this.shadowRoot;
      root.innerHTML = `<style>${STYLE}${ORB_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? this.i.t("appliance"))}</div><div class="w"><span class="num"></span><small>W</small></div></div>${orbHtml(esc(c.icon))}</div>
      <div class="strip"></div><div class="cells"></div></ha-card>`;
      root.querySelector("ha-card").onclick = () => this.more(c.power_entity);
    }
    async load() {
      const { power_entity: p, energy_entity: e, threshold } = this._config, now = Date.now();
      const month = new Date(now);
      month.setDate(1);
      month.setHours(0, 0, 0, 0);
      const stats = (id, start, period, types) => this._hass.callWS({
        type: "recorder/statistics_during_period",
        start_time: new Date(start).toISOString(),
        statistic_ids: [id],
        period,
        types,
        units: { energy: "kWh", power: "W" }
      }).then((r) => r[id] || []);
      const [power, energy] = await Promise.all([stats(p, now - 7 * DAY, "5minute", ["max"]), stats(e, month, "hour", ["change", "state"])]);
      return { cycles: findCycles(power, threshold), energy };
    }
    loaded(data) {
      this._cycles = data?.cycles ?? this._cycles;
      this._energy = data?.energy ?? this._energy;
      this._error = !data;
    }
    forget() {
      this._cycles = this._energy = this._peak = this._live = undefined;
      this._wasOn = false;
      this._error = false;
    }
    render() {
      const c = this._config, st = this._hass.states[c.power_entity], now = Date.now();
      const w = reading(st), lost = Number.isNaN(w), on = !lost && w >= c.threshold;
      const cycles = (this._cycles || []).map((x) => ({ ...x }));
      if (on && !(this._live && now - this._live.b < 5 * 60000) && !this._wasOn)
        this._live = { a: Math.min(now - 60000, Date.parse(st.last_changed)) };
      if (on || this._wasOn)
        this._live.b = now;
      this._wasOn = on;
      let last = cycles[cycles.length - 1];
      if (this._live && (!last || this._live.b > last.b)) {
        if (last && this._live.a - last.b <= 15 * 60000)
          last.b = this._live.b;
        else
          cycles.push(last = { ...this._live });
      }
      const pause = !on && !lost && last && now - last.b < 5 * 60000;
      const active = on || pause;
      const t = this.i.t, running = c.running ?? t("running");
      let state = "off", text;
      if (lost) {
        state = "lost";
        text = t("offline");
      } else if (c.always_on) {
        state = w > 0 ? "on" : "off";
        text = w > 0 ? running : t("no_power");
      } else if (active) {
        state = "on";
        text = `${running} · ${t("since", { time: this.i.hm(last.a) })} (${this.i.dur(now - last.a)})`;
      } else if (this._error)
        text = `${t("idle")} · ${t("no_history")}`;
      else if (!this._cycles)
        text = t("idle");
      else
        text = last ? `${c.finished ?? t("last_used")} ${this.i.when(last.b, now)}` : t("unused_week");
      const kwh = (list) => list.reduce((n, x) => n + (x.change || 0), 0);
      const midnight = new Date(now);
      midnight.setHours(0, 0, 0, 0);
      const all = withLive(this._energy || [], reading(this._hass.states[c.energy_entity]), now), today = all.filter((x) => x.start >= midnight.getTime());
      const cell = (k, v, s) => `<div><span>${k}</span><b>${v}</b><span>${s}</span></div>`;
      const energy = (k, l) => cell(k, this._energy ? `${this.i.nf(kwh(l), kwh(l) < 10 ? 2 : 1)} kWh` : "–", this._energy && c.tariff ? this.i.money(costOf(l, c.tariff), c.currency) : "");
      let cells = energy(t("today"), today) + energy(t("month"), all);
      if (!c.always_on)
        cells += cell(t("week"), this._cycles ? cycles.length : "–", esc(cycles.length === 1 ? c.use ?? t("use") : c.uses ?? t("uses")));
      const strip = c.always_on ? "" : this.i.strip(cycles, now, !this._cycles ? null : t("running_for"));
      if (!lost && (!this._peak || w >= this._peak.w || now - this._peak.t > 20000))
        this._peak = { w, t: now };
      const phase = phaseOf(c.effect, lost ? 0 : this._peak.w, { lost, active, always: c.always_on, doneAgo: last ? now - last.b : Infinity });
      const level = phase === "water" ? 55 : phase === "done" ? 100 : active && c.effect === "wash" ? levelOf(cycles, now - last.a) : 0;
      this._paint({ state, phase, level, text, watts: lost ? "–" : this.i.nf(w, 0), strip, cells });
    }
    _paint(v) {
      const root = this.shadowRoot, card = root.querySelector("ha-card"), old = this._shown;
      if (old.state !== v.state || old.phase !== v.phase) {
        card.className = `${v.state} p-${v.phase}`;
        card.style.setProperty("--c", COLORS[v.phase]);
      }
      if (old.level !== v.level) {
        card.style.setProperty("--level", `${v.level}%`);
        card.style.setProperty("--rise", `${riseOf(v.level)}px`);
      }
      if (old.text !== v.text)
        root.querySelector(".pill").textContent = v.text;
      if (old.watts !== v.watts)
        root.querySelector(".num").textContent = v.watts;
      if (old.strip !== v.strip)
        root.querySelector(".strip").innerHTML = v.strip;
      if (old.cells !== v.cells)
        root.querySelector(".cells").innerHTML = v.cells;
      this._shown = v;
    }
  }

  // src/cards/battery.js
  var batteryColor = (level) => level <= 20 ? "229,57,53" : level <= 30 ? "251,140,0" : level <= 50 ? "192,176,20" : "67,160,71";
  function sortBatteries(list, below) {
    const known = list.filter((x) => !Number.isNaN(x.level) && (below === undefined || x.level <= below)).sort((a, b) => a.level - b.level);
    return below === undefined ? [...known, ...list.filter((x) => Number.isNaN(x.level))] : known;
  }
  var STYLE2 = `
  ha-card{padding:16px;color:var(--primary-text-color)} .head{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:14px;font-weight:500}
  .pill{padding:4px 11px;border-radius:20px;font-size:12px;font-weight:600;background:rgba(var(--p),.18);white-space:nowrap}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin-top:12px} .grid:empty{display:none}
  .b{display:flex;align-items:center;gap:10px;min-width:0;padding:8px;border-radius:14px;background:rgba(127,127,127,.09);cursor:pointer}
  .cell{position:relative;flex:none;width:26px;height:42px;margin-top:4px} .cell::before{content:'';position:absolute;top:-4px;left:8px;width:10px;height:4px;border-radius:2px 2px 0 0;background:rgba(var(--c),.8)}
  .in{position:absolute;inset:0;border-radius:7px;overflow:hidden;isolation:isolate;box-shadow:inset 0 0 0 2px rgba(var(--c),.8);background:rgba(var(--c),.1)}
  .liq{position:absolute;left:-75%;width:250%;height:160%;top:calc(100% - var(--l));border-radius:42%;background:rgba(var(--c),.75);animation:turn 9s linear infinite}
  .low .cell{animation:pulse 2s ease-in-out infinite}
  .t{min-width:0} .t div{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .t b{font-size:16px;line-height:1.2} .t span{font-size:10.5px;opacity:.65;margin-left:5px}
  @keyframes turn{to{transform:rotate(360deg)}} @keyframes pulse{50%{opacity:.45}}
  @media (prefers-reduced-motion:reduce){*,*::before{animation:none!important}}`;

  class BatteryCard extends LivingCard {
    static getStubConfig(hass) {
      const found = Object.values(hass.states).filter((s) => s.attributes.device_class === "battery" && s.entity_id.startsWith("sensor.")).slice(0, 6);
      return { entities: found.map((s) => ({ entity: s.entity_id, name: s.attributes.friendly_name })) };
    }
    parse(config) {
      if (!Array.isArray(config.entities))
        throw new Error("entities is required");
      return { ...config };
    }
    watched() {
      return this._config.entities.map((e) => e.entity);
    }
    getCardSize() {
      return 4;
    }
    build() {
      this._key = null;
    }
    render() {
      const t = this.i.t, c = this._config, all = c.entities.map((e) => ({ ...e, level: parseFloat(this._hass.states[e.entity]?.state) }));
      const key = JSON.stringify(all.map((x) => x.level));
      if (key === this._key)
        return;
      this._key = key;
      const list = sortBatteries(all, c.only_below), low = all.filter((x) => x.level <= 30).length;
      this.shadowRoot.innerHTML = `<style>${STYLE2}</style><ha-card style="--p:${low ? "251,140,0" : "67,160,71"}"><div class="head"><span>${esc(c.title ?? t("batteries"))}</span><span class="pill">${low ? t("batteries_low", { n: low }) : t("batteries_ok")}</span></div>
      <div class="grid">${list.map((x) => {
        const no = Number.isNaN(x.level);
        return `<div class="b${x.level <= 20 ? " low" : ""}" data-e="${esc(x.entity)}" title="${esc(x.name ?? x.entity)}" style="--c:${no ? "158,158,158" : batteryColor(x.level)};--l:${no ? 0 : Math.max(8, x.level)}%"><div class="cell"><div class="in">${no ? "" : '<div class="liq"></div>'}</div></div><div class="t"><div>${esc(x.name ?? x.entity)}</div><b>${no ? "–" : `${Math.round(x.level)} %`}</b>${x.type ? `<span>${esc(x.type)}</span>` : ""}</div></div>`;
      }).join("")}</div></ha-card>`;
      this.shadowRoot.querySelectorAll(".b").forEach((x) => {
        x.onclick = () => this.more(x.dataset.e);
      });
    }
  }

  // src/range.js
  function touchIntent(dx, dy, cancelled) {
    if (cancelled)
      return false;
    return Math.hypot(dx, dy) < 8 || Math.abs(dx) > Math.abs(dy) * 1.5;
  }
  function bindRange(range, { preview, commit, reset }) {
    let g = null, changed = false;
    range.onclick = (e) => e.stopPropagation();
    const settle = () => setTimeout(() => {
      if (!changed) {
        g = null;
        reset();
      }
    }, 150);
    range.onpointerdown = (e) => {
      changed = false;
      addEventListener("pointerup", settle, { once: true, capture: true });
      g = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY, dx: 0, dy: 0, off: false };
    };
    range.onpointermove = (e) => {
      if (g) {
        g.dx = e.clientX - g.x;
        g.dy = e.clientY - g.y;
      }
    };
    range.onpointercancel = () => {
      removeEventListener("pointerup", settle, { capture: true });
      if (g) {
        g.off = true;
        const mine = g;
        setTimeout(() => {
          if (g === mine) {
            g = null;
            reset();
          }
        }, 150);
      }
    };
    range.oninput = () => {
      if (!g || touchIntent(g.dx, g.dy, g.off))
        preview(Number(range.value));
    };
    range.onchange = () => {
      changed = true;
      const value = Number(range.value), mine = g;
      setTimeout(() => {
        if (mine && !touchIntent(mine.dx, mine.dy, mine.off))
          reset();
        else
          commit(value);
        if (g === mine)
          g = null;
      }, 60);
    };
  }

  // src/cards/blind.js
  function blindText(state, position) {
    if (state === "opening")
      return "going_up";
    if (state === "closing")
      return "going_down";
    if (position <= 0)
      return "blind_closed";
    return position >= 100 ? "blind_open" : position >= 70 ? "blind_mostly_open" : position <= 30 ? "blind_mostly_closed" : "blind_half";
  }
  var BLIND_STYLE = `
  .window{position:relative;flex:none;width:112px;height:92px;border-radius:10px;overflow:hidden;border:4px solid rgba(140,150,165,.55);box-sizing:border-box;background:linear-gradient(#4fb3f0,#bfe6fb);transition:background 2s;isolation:isolate}
  .night .window{background:linear-gradient(#101a3a,#33426f)}
  .astro{position:absolute;right:14px;bottom:12px;width:22px;height:22px;border-radius:50%;background:#ffca28;box-shadow:0 0 14px 4px rgba(255,202,40,.6)} .night .astro{background:#e6ebf5;box-shadow:0 0 10px 2px rgba(220,230,255,.35)}
  .pane{position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1.5px;background:rgba(140,150,165,.55)}
  .slats{position:absolute;left:0;right:0;top:0;height:var(--down);transition:height 2.5s ease-in-out;background:repeating-linear-gradient(#eceff3 0 7px,#c3c9d2 7px 9px);box-shadow:0 2px 5px rgba(0,0,0,.35);border-bottom:3px solid #9aa3b0;box-sizing:border-box} .down0 .slats{border-bottom-width:0}
  .night .slats{background:repeating-linear-gradient(#b9c0cc 0 7px,#959daa 7px 9px)}
  .moving .slats{animation:rattle .35s linear infinite} @keyframes rattle{50%{transform:translateY(1px)}}
  .btns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  button{all:unset;cursor:pointer;height:46px;display:flex;align-items:center;justify-content:center;border-radius:14px;background:rgba(127,127,127,.12);-webkit-tap-highlight-color:transparent} button:focus-visible{outline:2px solid rgb(var(--c))} button:active{background:rgba(var(--c),.35)} button[disabled]{opacity:.35;cursor:default;pointer-events:none}
  .lost .window,.lost input{filter:grayscale(1);opacity:.4} .lost input{pointer-events:none}
  @media (prefers-reduced-motion:reduce){.slats{animation:none!important;transition:none}}`;

  class BlindCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((e) => e.startsWith("cover.")) || "" };
    }
    watched() {
      return [this._config.entity, "sun.sun"];
    }
    getCardSize() {
      return 4;
    }
    forget() {
      this._drag = false;
      this._pending = undefined;
      clearTimeout(this._wait);
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      clearTimeout(this._wait);
      this._pending = undefined;
    }
    build() {
      const t = this.i.t, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
      root.innerHTML = `<style>${STYLE}${RANGE_STYLE}${BLIND_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? t("blind"))}</div><div class="w"><span class="num"></span><small>%</small></div></div><div class="window"><div class="astro"></div><div class="pane"></div><div class="slats"></div></div></div>
      <input type="range" min="0" max="100" step="1" aria-label="${t("position")}"><div class="btns"><button data-s="open_cover" aria-label="${t("raise")}"><ha-icon icon="mdi:arrow-up"></ha-icon></button><button data-s="stop_cover" aria-label="${t("stop")}"><ha-icon icon="mdi:stop"></ha-icon></button><button data-s="close_cover" aria-label="${t("lower")}"><ha-icon icon="mdi:arrow-down"></ha-icon></button></div></ha-card>`;
      $("ha-card").onclick = () => this.more(c.entity);
      $(".btns").onclick = (e) => {
        e.stopPropagation();
        const b = e.target.closest("button");
        if (b) {
          this._pending = undefined;
          this._call(b.dataset.s);
        }
      };
      const range = $("input");
      bindRange(range, {
        preview: (v) => {
          this._drag = true;
          range.style.setProperty("--v", `${v}%`);
          $(".num").textContent = v;
        },
        commit: (v) => {
          this._drag = false;
          this._pending = v;
          this._call("set_cover_position", { position: v });
          clearTimeout(this._wait);
          this._wait = setTimeout(() => {
            this._pending = undefined;
            this.render();
          }, 30000);
          this.render();
        },
        reset: () => {
          this._drag = false;
          this.render();
        }
      });
    }
    _call(service, data) {
      this.call("cover", service, data);
    }
    render() {
      if (this._drag)
        return;
      const t = this.i.t, st = this._hass.states[this._config.entity], lost = !st || st.state === "unavailable" || st.state === "unknown";
      const known = st?.attributes.current_position, pos = known ?? (st?.state === "closed" ? 0 : 100);
      if (this._pending !== undefined && Math.abs(pos - this._pending) <= 3)
        this._pending = undefined;
      const moving = !lost && (st.state === "opening" || st.state === "closing"), night = this._hass.states["sun.sun"]?.state === "below_horizon";
      const v = { cls: `${lost ? "lost" : "on"}${night ? " night" : ""}${moving ? " moving" : ""}${pos >= 100 ? " down0" : ""}`, text: lost ? t("offline") : this._pending !== undefined && !moving ? t("moving_to", { n: this._pending }) : t(blindText(st.state, pos)), num: lost ? "–" : String(Math.round(pos)), pos: this._pending ?? pos, down: `${100 - pos}%` };
      const root = this.shadowRoot, o = this._shown, $ = (q) => root.querySelector(q);
      if (o.cls !== v.cls) {
        $("ha-card").className = v.cls;
        $("ha-card").style.setProperty("--c", lost ? COLORS.lost : night ? "121,134,203" : "33,150,243");
        root.querySelectorAll("button,input").forEach((x) => {
          x.disabled = lost;
        });
      }
      if (o.text !== v.text)
        $(".pill").textContent = v.text;
      $(".num").textContent = v.num;
      $("input").value = v.pos;
      $("input").style.setProperty("--v", `${v.pos}%`);
      if (o.down !== v.down)
        $(".slats").style.setProperty("--down", v.down);
      this._shown = v;
    }
  }

  // src/cards/dehumidifier-orb.js
  function dehumidifierPhase({ state, tank, watts, clothes, threshold = 100 }) {
    if (state === undefined || state === "unavailable" || state === "unknown")
      return "lost";
    if (tank === "on")
      return "full";
    if (state !== "on")
      return "off";
    if (watts < threshold)
      return "idle";
    return clothes === "on" ? "clothes" : "dry";
  }
  var STYLE3 = `
  :host{display:block;pointer-events:none} .root{position:relative;--c:158,158,158;--level:0%}
  .glow{position:absolute;width:320px;height:320px;left:50%;top:50%;margin:-160px;border-radius:50%;background:radial-gradient(circle,rgba(var(--c),.3),transparent 68%);opacity:0;transition:opacity 1s}
  .on .glow{opacity:1;animation:breathe 4s ease-in-out infinite} .p-full .glow{opacity:.8}
  .p-dry .water,.p-clothes .water,.p-idle .water,.p-full .water{opacity:1;animation:turn 5s linear infinite} .p-idle .water{animation-duration:13s}
  .p-dry ha-icon{animation:shake 1s ease-in-out infinite} .p-clothes ha-icon{animation:sway 2.4s ease-in-out infinite;transform-origin:50% 12%}
  .p-dry .orb::after,.p-clothes .orb::after{content:'';position:absolute;inset:4px;border-radius:50%;border:3px solid transparent;border-top-color:rgba(var(--c),.95);border-bottom-color:rgba(var(--c),.4);animation:turn 1.6s linear infinite}
  .p-full .orb{box-shadow:inset 0 0 0 2px rgba(var(--c),.8)} .p-full ha-icon{color:var(--primary-text-color);opacity:1;animation:alert 2.4s ease-in-out infinite}
  @keyframes sway{0%,100%{transform:rotate(-13deg)}50%{transform:rotate(13deg)}}
  @keyframes alert{0%,60%,100%{transform:rotate(0)}66%,78%,90%{transform:rotate(-10deg)}72%,84%{transform:rotate(10deg)}}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important}}`;

  class DehumidifierOrb extends LivingCard {
    static getStubConfig() {
      return { entity: "" };
    }
    watched() {
      const c = this._config;
      return [c.entity, c.tank_entity, c.power_entity, c.clothes_entity];
    }
    getCardSize() {
      return 1;
    }
    build() {
      this._key = null;
      this.shadowRoot.innerHTML = `<style>${ORB_STYLE}${STYLE3}</style><div class="root"><div class="glow"></div>${orbHtml("mdi:air-humidifier")}</div>`;
    }
    render() {
      const c = this._config, S = this._hass.states, ent = S[c.entity], root = this.shadowRoot;
      const phase = dehumidifierPhase({ state: ent?.state, tank: S[c.tank_entity]?.state, watts: parseFloat(S[c.power_entity]?.state), clothes: S[c.clothes_entity]?.state, threshold: c.threshold });
      const hum = parseFloat(ent?.attributes.current_humidity), level = phase === "off" || phase === "lost" ? 0 : phase === "full" ? 88 : Math.min(75, Math.max(20, hum || 50));
      const icon = phase === "clothes" ? "mdi:tshirt-crew" : phase === "full" ? "mdi:cup-water" : c.icon || "mdi:air-humidifier";
      const el = root.querySelector(".root"), key = `${phase}|${level}|${icon}`;
      if (this._key === key)
        return;
      this._key = key;
      el.className = `root p-${phase}${["dry", "clothes", "idle"].includes(phase) ? " on" : ""}`;
      el.style.setProperty("--c", COLORS[phase]);
      el.style.setProperty("--level", `${level}%`);
      root.querySelector("ha-icon").setAttribute("icon", icon);
    }
  }

  // src/car.js
  var known = (st) => !!st && !["unavailable", "unknown", ""].includes(st.state);
  var away = (st) => !!st && ["offline", "unavailable", "unknown"].includes(String(st.state).toLowerCase());
  var ASLEEP = ["asleep", "suspended"];
  var num = (st) => known(st) ? parseFloat(st.state) : NaN;
  function carPhase(status, power) {
    const s = String(status ?? "").toLowerCase();
    if (away({ state: s || "online" }))
      return "away";
    if (power > 0 || s === "charging")
      return "charging";
    if (s === "driving")
      return "driving";
    return ASLEEP.includes(s) ? "asleep" : "parked";
  }
  var HOURS = { s: 1 / 3600, min: 1 / 60, h: 1, d: 24 };
  var hoursLeft = (st) => num(st) * (HOURS[st?.attributes?.unit_of_measurement] ?? 1);
  function oldData(card) {
    const c = card._config, S = card._hass.states, st = S[c.status_entity];
    if (!away(st) && !ASLEEP.includes(st?.state?.toLowerCase()))
      return "";
    const at = Date.parse(known(S[c.since_entity]) ? S[c.since_entity].state : st.last_changed);
    return card.i.t("data_from", { time: card.i.when(at) });
  }
  function readAt(card) {
    const st = card._hass.states[card._config.updated_entity], at = known(st) ? Date.parse(st.state) : NaN;
    return Number.isNaN(at) ? "" : card.i.t("data_from", { time: card.i.when(at) });
  }
  var lower = (s) => s && s[0].toLowerCase() + s.slice(1);

  // src/cards/car.js
  var COLOR = { charging: "0,190,140", driving: "33,150,243", asleep: "121,134,203", away: "158,158,158" };
  var SPAN = 7 * DAY;
  var CAR_STYLE = `
  .main{margin:8px 0 0;align-items:flex-end} .main>div{min-width:0} .hum{font-size:12px;opacity:.75;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .old .w{opacity:.8} .far{font-size:20px;font-weight:700;text-align:right;white-space:nowrap} .far span{display:block;font-size:12px;font-weight:400;opacity:.75}
  .main .orb{display:none} .plain .main .orb{display:block} .plain .main{align-items:center} .plain .far{margin-left:auto} .plain .scene{display:none} .plain .soc{margin-top:14px}
  .scene{position:relative;margin:6px 0 14px;text-align:center} .scene img{display:block;width:100%;max-width:400px;max-height:170px;margin:0 auto;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.25))} .asleep .scene img{filter:brightness(.7)}
  .road{height:3px;border-radius:2px;margin-top:4px;opacity:0} .driving .road{opacity:1;background:repeating-linear-gradient(90deg,rgba(var(--c),.9) 0 26px,transparent 26px 48px);animation:road .5s linear infinite} .driving .scene img{animation:drive 1s ease-in-out infinite} @keyframes road{to{background-position:48px 0}} @keyframes drive{50%{translate:0 -1.5px}}
  .soc{position:relative;height:16px;border-radius:8px;overflow:hidden;background:rgba(127,127,127,.18)} .soc i{position:absolute;inset:0 auto 0 0;border-radius:8px;background:rgb(var(--b));transition:width 1s} .soc b{position:absolute;top:0;bottom:0;width:2px;background:var(--primary-text-color);opacity:.65} .charging .soc i::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent) 0/90px 100% no-repeat;animation:flow 1.6s linear infinite} @keyframes flow{from{background-position:-90px 0}to{background-position:420px 0}}
  .week{margin:14px 0 10px} .week svg{display:block;width:100%;height:46px;border-radius:8px;background:rgba(127,127,127,.09)} .week path{fill:none;stroke:rgb(var(--b));stroke-width:2;vector-effect:non-scaling-stroke} .week path.a{fill:rgba(var(--b),.16);stroke:none}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important}}`;

  class CarCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.values(hass.states).find((s) => s.attributes.device_class === "battery")?.entity_id || "" };
    }
    parse(config) {
      if (config.extra !== undefined && (!Array.isArray(config.extra) || config.extra.some((x) => !x.entity || !x.name)))
        throw new Error("every extra needs entity and name");
      return super.parse({ icon: "mdi:car-electric", extra: [], ...config });
    }
    watched() {
      const c = this._config;
      return [c.entity, c.range_entity, c.status_entity, c.since_entity, c.updated_entity, c.driving_entity, c.location_entity, c.limit_entity, c.power_entity, c.time_entity, c.speed_entity, c.odometer_entity, c.version_entity, c.update_entity, ...c.extra.map((x) => x.entity)].filter(Boolean);
    }
    getCardSize() {
      return 6;
    }
    forget() {
      this._battery = this._km = undefined;
    }
    build() {
      const c = this._config, root = this.shadowRoot, { t } = this.i;
      root.innerHTML = `<style>${STYLE}${ORB_STYLE}${CAR_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t("car"))}</div><div class="w"><span class="num"></span><small>%</small></div><div class="hum"></div></div><div class="far"></div>${orbHtml(esc(c.icon))}</div>
      <div class="scene">${c.picture ? `<img alt="" src="${esc(c.picture)}">` : ""}<div class="road"></div></div><div class="soc"><i></i></div>
      <div class="week"><div class="top"><span>${t("last_7_days")}</span><span class="trip"></span></div><svg viewBox="0 0 300 46" preserveAspectRatio="none"><path class="a"></path><path class="l"></path></svg></div><div class="cells"></div></ha-card>`;
      const card = root.querySelector("ha-card"), img = root.querySelector("img");
      this._plain = !c.picture;
      if (img)
        img.onerror = () => {
          this._plain = true;
          this.render();
        };
      card.onclick = (e) => this.more(e.target.closest("[data-e]")?.dataset.e || c.entity);
    }
    async load() {
      const c = this._config, now = Date.now(), get = async (id) => id ? readings(await dayHistory(this._hass, id, now, SPAN)) : [];
      return Promise.all([get(c.entity), get(c.odometer_entity)]);
    }
    loaded(data) {
      if (data)
        [this._battery, this._km] = data;
    }
    render() {
      const { t, nf, dur } = this.i, c = this._config, S = this._hass.states, now = Date.now(), unit = (id) => S[id]?.attributes.unit_of_measurement ?? "";
      const soc = num(S[c.entity]), range = num(S[c.range_entity]), power = num(S[c.power_entity]), left = hoursLeft(S[c.time_entity]), speed = num(S[c.speed_entity]), limit = num(S[c.limit_entity]), km = num(S[c.odometer_entity]), last = Number.isNaN(km) ? this._km?.at(-1)?.v : km;
      const phase = carPhase(S[c.status_entity]?.state ?? (S[c.driving_entity]?.state === "on" ? "driving" : undefined), power), old = oldData(this), read = old || readAt(this), place = S[c.location_entity], first = this._km?.[0]?.v, line = this._battery ? stepPath(this._battery, now - SPAN, now, 300, 46) : "";
      const v = {
        cls: `${phase} ${phase === "away" ? "old" : "on"}${this._plain ? " plain" : ""}${phase === "charging" ? " p-water" : ""}`,
        color: COLOR[phase] ?? batteryColor(soc),
        battery: batteryColor(Number.isNaN(soc) ? 100 : soc),
        pill: phase === "away" ? `${t("offline")} · ${lower(old)}` : [t(`car_${phase}`), ["asleep", "parked"].includes(phase) && lower(read), phase === "charging" && power > 0 && `${nf(power, 1)} ${unit(c.power_entity)}`, phase === "charging" && left > 0 && t("time_left", { time: dur(left * 3600000) }), phase === "driving" && speed > 0 && `${nf(speed, 0)} ${unit(c.speed_entity)}`].filter(Boolean).join(" · "),
        num: Number.isNaN(soc) ? "–" : nf(soc, 0),
        hum: !known(place) ? "" : place.state === "home" || place.state === "not_home" ? t(`place_${place.state}`) : place.state,
        far: Number.isNaN(range) ? "" : `${nf(range, 0)} ${esc(unit(c.range_entity))}<span>${t("range")}</span>`,
        soc: `<i style="width:${Number.isNaN(soc) ? 0 : soc}%"></i>${limit > 0 && limit < 100 ? `<b style="left:${limit}%" title="${t("limit")}"></b>` : ""}`,
        line,
        trip: last - first >= 1 ? t("driven", { n: `${nf(last - first, 0)} ${unit(c.odometer_entity)}` }) : first === undefined ? "" : t("not_driven"),
        cells: (Number.isNaN(km) ? "" : `<div data-e="${esc(c.odometer_entity)}"><span>${t("odometer")}</span><b>${nf(km, 0)} ${esc(unit(c.odometer_entity))}</b></div>`) + (known(S[c.version_entity]) ? `<div data-e="${esc(c.version_entity)}"><span>${S[c.update_entity]?.state === "on" ? t("update_ready") : t("software")}</span><b>${esc(S[c.version_entity].state)}</b></div>` : "") + c.extra.filter((x) => known(S[x.entity])).map((x) => {
          const n = Number(S[x.entity].state);
          return `<div data-e="${esc(x.entity)}"><span>${esc(x.name)}</span><b>${esc(Number.isNaN(n) ? S[x.entity].state : nf(n, Math.min(3, (S[x.entity].state.split(".")[1] ?? "").length)))} ${esc(unit(x.entity))}</b></div>`;
        }).join("")
      };
      const root = this.shadowRoot, shown = this._shown, $ = (q) => root.querySelector(q), card = $("ha-card");
      if (shown.cls !== v.cls)
        card.className = v.cls;
      if (shown.color !== v.color)
        card.style.setProperty("--c", v.color);
      if (shown.battery !== v.battery)
        card.style.setProperty("--b", v.battery);
      if (shown.num !== v.num)
        card.style.setProperty("--level", `${Number.isNaN(soc) ? 0 : soc}%`);
      for (const [k, q] of [["pill", ".pill"], ["num", ".num"], ["hum", ".hum"], ["trip", ".trip"]])
        if (shown[k] !== v[k])
          $(q).textContent = v[k];
      for (const k of ["far", "soc", "cells"])
        if (shown[k] !== v[k])
          $(`.${k}`).innerHTML = v[k];
      if (shown.line !== v.line) {
        $(".l").setAttribute("d", v.line);
        $(".a").setAttribute("d", v.line && `${v.line}V46H${v.line.match(/^M([\d.]+)/)[1]}Z`);
      }
      this._shown = v;
    }
  }

  // src/actions.js
  var ASK_MS = 5000;
  var TOO_SOON_MS = 350;
  var ACTION_STYLE = `
  .acts{display:flex;flex-wrap:wrap;gap:8px} .acts:empty{display:none} .acts button{flex:1 1 30%;min-width:0;height:58px;flex-direction:column;gap:3px;font-size:11.5px;padding:0 4px} .acts.two button{flex-basis:45%} .acts button span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  button{position:relative} button.ask{background:rgb(230,120,0)!important;color:#fff!important} button.ask>*{visibility:hidden} button.ask::after{content:attr(data-ask);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700}`;
  function checkActions(actions) {
    if (!Array.isArray(actions))
      throw new Error("actions must be a list");
    for (const a of actions)
      if (!a.name || !/^\w+\.\w+$/.test(a.action ?? "") || !a.entity)
        throw new Error("every action needs name, entity and action, such as cover.open_cover");
    return actions;
  }
  var actionsHtml = (actions, t) => `<div class="acts${actions.length === 4 ? " two" : ""}">${actions.map((a, i) => `<button data-a="${i}" data-ask="${esc(t("confirm"))}"><ha-icon icon="${esc(a.icon ?? "mdi:gesture-tap")}"></ha-icon><span>${esc(a.name)}</span></button>`).join("")}</div>`;
  function askFirst(button, send, now = Date.now) {
    let asked = 0, timer;
    const calm = () => {
      clearTimeout(timer);
      asked = 0;
      button.classList.remove("ask");
    };
    button.addEventListener("calm", calm);
    button.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!asked) {
        for (const other of button.getRootNode().querySelectorAll(".ask"))
          other.dispatchEvent(new Event("calm"));
        asked = now();
        button.classList.add("ask");
        timer = setTimeout(calm, ASK_MS);
      } else if (now() - asked > TOO_SOON_MS) {
        calm();
        send();
      }
    });
  }
  function bindActions(card, actions) {
    card.shadowRoot.querySelectorAll("[data-a]").forEach((button) => {
      const a = actions[button.dataset.a], [domain, service] = a.action.split(".");
      askFirst(button, () => card._hass.callService(domain, service, { ...a.data }, { entity_id: a.entity }));
    });
  }
  function renderActions(card, actions) {
    card.shadowRoot.querySelectorAll("[data-a]").forEach((button) => {
      const a = actions[button.dataset.a], state = card._hass.states[a.entity]?.state;
      button.disabled = state === undefined || state === "unavailable";
      button.classList.toggle("sel", a.action.endsWith(".toggle") && state === "on");
    });
  }

  // src/cards/car-body.js
  var SPOTS = ["tyre_fl", "tyre_fr", "tyre_rl", "tyre_rr"];
  var GROUPS = [["doors", "mdi:car-door"], ["windows", "mdi:car-windshield-outline"], ["trunk", "mdi:car-back"], ["frunk", "mdi:car"]];
  function openState(states) {
    const list = states.filter(known), open = list.filter((s) => !["off", "closed"].includes(s.state)).length;
    return open || list.length && list.length === states.length ? { open, of: list.length } : null;
  }
  var PER_BAR = { bar: 1, psi: 14.5038, kPa: 100, hPa: 1000, Pa: 1e5 };
  var tyreRange = (unit) => [2.5, 3.3].map((v) => v * (PER_BAR[unit] ?? 1));
  function partsOf(list, own, S) {
    const each = Array.isArray(list) && openState(list.map((id) => S[id]));
    return each?.open ? each : openState(own.map((id) => S[id]));
  }
  var tyreState = (v, [min, max]) => Number.isNaN(v) ? "none" : v < min ? "low" : v > max ? "high" : "fine";
  var lockedState = (st) => !known(st) ? null : st.entity_id?.startsWith("lock.") || st.state.includes("lock") ? st.state === "locked" : st.state === "off";
  var BODY_STYLE = `
  .photo{display:block;width:100%;max-width:340px;max-height:170px;object-fit:contain;margin:8px auto 14px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.25))} .photo.none{display:none}
  .pill{margin-bottom:12px} .stamp:not(:empty){margin:-4px 0 12px} .parts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px} .part{display:flex;align-items:center;gap:9px;min-width:0;padding:9px 10px;border-radius:14px;background:rgba(127,127,127,.09);--mdc-icon-size:22px} .part ha-icon{flex:none;opacity:.6} .part div{min-width:0} .part span{display:block;font-size:11px;opacity:.75} .part b{font-size:13.5px} .part.open{background:rgba(255,160,0,.2)} .part.open ha-icon{opacity:1;color:rgb(240,140,0);animation:warn 2.4s ease-in-out infinite} @keyframes warn{50%{opacity:.5}}
  .tyres{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-bottom:12px;text-align:center} .tyres:empty{display:none} .p{padding:8px 2px;border-radius:12px;background:rgba(127,127,127,.09);border-bottom:3px solid transparent} .p b{display:block;font-size:15px} .p span{display:block;font-size:10.5px;opacity:.75;white-space:nowrap} .p.fine{border-color:rgb(67,160,71)} .p.low{border-color:rgb(229,57,53);background:rgba(229,57,53,.16)} .p.high{border-color:rgb(251,140,0);background:rgba(251,140,0,.16)}
  .facts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px} .facts:empty{display:none} .facts span{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:12px;font-size:12px;font-weight:600;background:rgba(127,127,127,.12);--mdc-icon-size:17px} .facts .bad{background:rgba(255,160,0,.2)} .stamp{font-size:12px;opacity:.75} .stamp:empty{display:none}
  @media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

  class CarBodyCard extends LivingCard {
    static getStubConfig() {
      return { tyres: [] };
    }
    parse(config) {
      for (const key of ["tyres", "doors", "windows"])
        if (config[key] !== undefined && (!Array.isArray(config[key]) || config[key].length > 4))
          throw new Error(`${key} must be a list of up to four entities`);
      const c = { tyres: [], doors: [], windows: [], actions: [], ...config };
      if (c.tyre_range !== undefined && (!Array.isArray(c.tyre_range) || c.tyre_range.length !== 2))
        throw new Error("tyre_range must be [lowest, highest]");
      checkActions(c.actions);
      return c;
    }
    watched() {
      const c = this._config;
      return [...c.tyres, ...c.doors, ...c.windows, c.doors_entity, c.windows_entity, c.trunk_entity, c.frunk_entity, c.lock_entity, c.sentry_entity, c.status_entity, c.since_entity, c.updated_entity, ...c.actions.map((a) => a.entity)].filter(Boolean);
    }
    getCardSize() {
      return 8;
    }
    build() {
      const c = this._config, root = this.shadowRoot, { t } = this.i;
      root.innerHTML = `<style>${STYLE}${BUTTON_STYLE}${ACTION_STYLE}${BODY_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="stamp"></div>${c.picture ? `<img class="photo" alt="" src="${esc(c.picture)}">` : ""}<div class="parts"></div><div class="tyres"></div><div class="facts"></div>${actionsHtml(c.actions, t)}</ha-card>`;
      bindActions(this, c.actions);
      const img = root.querySelector(".photo");
      if (img)
        img.onerror = () => img.classList.add("none");
      root.querySelector("ha-card").onclick = (e) => {
        const id = e.target.closest("[data-e]")?.dataset.e || c.lock_entity || c.doors_entity;
        if (id && !e.target.closest(".acts"))
          this.more(id);
      };
    }
    render() {
      const { t, nf } = this.i, c = this._config, S = this._hass.states, root = this.shadowRoot, $ = (q) => root.querySelector(q);
      const ids = { doors: [...c.doors, c.doors_entity], windows: [...c.windows, c.windows_entity], trunk: [c.trunk_entity], frunk: [c.frunk_entity] };
      const groups = GROUPS.map(([key, icon]) => {
        const own = ids[key].filter(Boolean);
        return { key, icon, id: own.find((id) => known(S[id]) && !["off", "closed"].includes(S[id].state)) ?? own[0], has: own.length > 0, now: partsOf(c[key], own, S) };
      }).filter((g) => g.has);
      const locked = lockedState(S[c.lock_entity]), values = c.tyres.map((id) => num(S[id])), tyres = values.map((x, i) => tyreState(x, c.tyre_range ?? tyreRange(S[c.tyres[i]]?.attributes.unit_of_measurement)));
      const issues = [...groups.filter((g) => g.now?.open).map((g) => `${g.key}_open`), tyres.includes("low") && "tyre_low", tyres.includes("high") && "tyre_high"].filter(Boolean), seen = groups.some((g) => g.now) || values.some((x) => !Number.isNaN(x));
      const word = (g) => !g.now ? "–" : g.now.open ? c[g.key]?.length > 1 ? t("n_open", { n: g.now.open }) : t(`open_${g.key}`) : t(`closed_${g.key}`);
      const v = {
        pill: issues.length ? `${t(issues[0])}${issues[1] ? ` · ${t(issues[1])}` : ""}${issues.length > 2 ? ` +${issues.length - 2}` : ""}` : t(!seen || groups.some((g) => !g.now) ? "no_data" : groups.length ? "all_closed" : "tyres_fine"),
        color: issues.length ? "240,140,0" : seen && groups.every((g) => g.now) ? "67,160,71" : "158,158,158",
        stamp: oldData(this) || readAt(this),
        parts: groups.map((g) => `<div class="part${g.now?.open ? " open" : ""}" data-e="${esc(g.id)}"><ha-icon icon="${g.icon}"></ha-icon><div><span>${t(g.key)}</span><b>${word(g)}</b></div></div>`).join(""),
        tyres: values.map((x, i) => `<div class="p ${tyres[i]}" data-e="${esc(c.tyres[i])}"><b>${Number.isNaN(x) ? "–" : nf(x, x < 10 ? 2 : 0)}</b><span>${t(SPOTS[i])}</span></div>`).join(""),
        facts: (locked === null ? "" : `<span class="${locked ? "" : "bad"}"><ha-icon icon="mdi:${locked ? "lock" : "lock-open-variant"}"></ha-icon><b>${t(locked ? "locked" : "unlocked")}</b></span>`) + (known(S[c.sentry_entity]) ? `<span><ha-icon icon="mdi:cctv"></ha-icon><b>${t(S[c.sentry_entity].state === "on" ? "sentry_on" : "sentry_off")}</b></span>` : "")
      };
      const old = this._shown;
      if (old.color !== v.color) {
        $("ha-card").className = seen ? "on" : "off";
        $("ha-card").style.setProperty("--c", v.color);
      }
      for (const k of ["pill", "stamp"])
        if (old[k] !== v[k])
          $(`.${k}`).textContent = v[k];
      for (const k of ["parts", "tyres", "facts"])
        if (old[k] !== v[k])
          $(`.${k}`).innerHTML = v[k];
      renderActions(this, c.actions);
      this._shown = v;
    }
  }

  // src/cards/car-charge.js
  var COLOR2 = { charging: "0,190,140", done: "67,160,71", plugged: "33,150,243", unplugged: "158,158,158" };
  function chargePhase(status, power, plugged, gone = false) {
    const s = known(status) ? status.state.toLowerCase() : "", charging = ["charging", "starting", "on"].includes(s);
    if (gone && (charging || power > 0))
      return "plugged";
    if (power > 0 || charging)
      return "charging";
    if (s === "complete")
      return "done";
    return plugged?.state === "on" || ["stopped", "no_power"].includes(s) ? "plugged" : "unplugged";
  }
  function chargeSums(meters, days, midnight, month) {
    const sum = (from) => meters.map((m, i) => ({ kwh: (days[i] || []).filter((d) => d.start >= from).reduce((n, d) => n + (d.change || 0), 0), price: m.price ?? 0 }));
    const add = (list) => ({ kwh: list.reduce((n, x) => n + x.kwh, 0), cost: list.reduce((n, x) => n + x.kwh * x.price, 0) });
    return { today: add(sum(midnight)), month: add(sum(month)) };
  }
  var KWH = { Wh: 0.001, kWh: 1, MWh: 1000 };
  var SLIDERS = [["limit", "charge_limit", "%"], ["fast_limit", "fast_charge_limit", "%"], ["current", "charge_current", "A"]];
  var CHARGE_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px} .hum:empty{display:none} .state{font-size:1.7em;font-weight:700;line-height:1.3} .main>div:first-child{min-width:0}
  .sl{margin-bottom:8px} .sl p{display:flex;justify-content:space-between;align-items:center;margin:0;font-size:12px;min-height:30px} .sl p b{font-size:14px} .sl .apply{height:30px;padding:0 12px;border-radius:10px;font-size:12.5px;background:rgb(230,120,0);color:#fff} [hidden]{display:none!important}
  .row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;font-size:13px;font-weight:600} .row button{flex:none;width:112px;height:38px} .row small{display:block;font-size:11px;font-weight:400;opacity:.7}
  .row button.sel{background:rgb(67,160,71);color:#fff} .cells{margin-bottom:10px} .cells small{font-size:11px;opacity:.75} .share{margin-bottom:12px} .share:empty{display:none} .share .mix{display:flex;height:10px;border-radius:5px;overflow:hidden;gap:2px} .share i{background:rgb(var(--m))}`;
  var MIX = ["67,160,71", "251,140,0", "229,57,53"];

  class CarChargeCard extends LivingCard {
    static getStubConfig(hass) {
      return { battery_entity: Object.values(hass.states).find((s) => s.attributes.device_class === "battery")?.entity_id || "" };
    }
    parse(config) {
      if (config.battery_entity === undefined)
        throw new Error("battery_entity is required");
      if (config.meters !== undefined && (!Array.isArray(config.meters) || config.meters.some((m) => !m.entity || !m.name)))
        throw new Error("every meter needs entity and name");
      return { meters: [], ...config, actions: checkActions(config.actions ?? []) };
    }
    watched() {
      const c = this._config;
      return [c.battery_entity, c.charging_entity, c.power_entity, c.plugged_entity, c.time_entity, c.limit_entity, c.limit_sensor, c.fast_limit_entity, c.fast_limit_sensor, c.current_entity, c.current_sensor, c.schedule_entity, c.status_entity, c.since_entity, ...c.meters.map((m) => m.entity), ...c.actions.map((a) => a.entity)].filter(Boolean);
    }
    getCardSize() {
      return 7;
    }
    forget() {
      this._sums = undefined;
      this._new = {};
      clearTimeout(this._wait);
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      clearTimeout(this._wait);
      this._new = {};
      if (this.i)
        this.render();
    }
    build() {
      const { t } = this.i, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q), sliders = SLIDERS.filter(([k]) => c[`${k}_entity`]);
      root.innerHTML = `<style>${STYLE}${ORB_STYLE}${RANGE_STYLE}${BUTTON_STYLE}${ACTION_STYLE}${CHARGE_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t("charge"))}</div><div class="state"></div><div class="hum"></div></div>${orbHtml("mdi:ev-station")}</div>
      <div class="cells"></div><div class="share"></div>${sliders.map(([k, label]) => `<div class="sl" data-k="${k}"><p><span>${t(label)}</span><b></b><button class="apply" hidden></button></p><input type="range" aria-label="${t(label)}"></div>`).join("")}
      ${c.schedule_entity ? `<div class="row"><span>${esc(c.schedule_name ?? t("schedule"))}<small></small></span><button class="plan" data-ask="${t("confirm")}"><span></span></button></div>` : ""}${actionsHtml(c.actions, t)}</ha-card>`;
      $("ha-card").onclick = (e) => {
        if (!e.target.closest(".acts,.sl,.row"))
          this.more(e.target.closest("[data-e]")?.dataset.e || c.charging_entity || c.battery_entity);
      };
      bindActions(this, c.actions);
      if (c.schedule_entity)
        askFirst($(".plan"), () => this._hass.callService("homeassistant", this._hass.states[c.schedule_entity]?.state === "on" ? "turn_off" : "turn_on", {}, { entity_id: c.schedule_entity }));
      for (const [k] of sliders) {
        const range = $(`[data-k=${k}] input`), forget = () => {
          delete this._new[k];
          this.render();
        };
        const propose = (v) => {
          this._new[k] = v;
          this.render();
          clearTimeout(this._wait);
          this._wait = setTimeout(() => {
            this._new = {};
            this.render();
          }, 15000);
        };
        bindRange(range, { preview: propose, commit: propose, reset: forget });
        $(`[data-k=${k}] .apply`).onclick = (e) => {
          e.stopPropagation();
          const value = this._new[k];
          if (value === undefined)
            return;
          forget();
          this._hass.callService("number", "set_value", { value }, { entity_id: c[`${k}_entity`] });
        };
      }
    }
    async load() {
      const list = this._config.meters;
      if (!list.length)
        return;
      const now = new Date, midnight = new Date(now).setHours(0, 0, 0, 0), month = new Date(now.getFullYear(), now.getMonth(), 1).getTime(), ids = list.map((m) => m.entity);
      const days = await this._hass.callWS({ type: "recorder/statistics_during_period", start_time: new Date(month).toISOString(), statistic_ids: ids, period: "day", types: ["change"], units: { energy: "kWh" } });
      return chargeSums(list, ids.map((id) => days[id]), midnight, month);
    }
    loaded(sums) {
      this._sums = sums ?? this._sums;
    }
    render() {
      const { t, nf, dur, money } = this.i, c = this._config, S = this._hass.states, unit = (id) => S[id]?.attributes.unit_of_measurement ?? "";
      const soc = num(S[c.battery_entity]), power = num(S[c.power_entity]), left = hoursLeft(S[c.time_entity]), phase = chargePhase(S[c.charging_entity], power, S[c.plugged_entity], away(S[c.status_entity])), stamp = oldData(this);
      const totals = c.meters.map((m) => ({ ...m, kwh: (num(S[m.entity]) || 0) * (KWH[unit(m.entity)] ?? 1) })), all = totals.reduce((n, m) => n + m.kwh, 0), cost = totals.reduce((n, m) => n + m.kwh * (m.price ?? 0), 0);
      const cell = (label, x) => `<div><span>${t(label)}</span><b>${nf(x.kwh, x.kwh < 100 ? 1 : 0)} kWh</b><small>${money(x.cost, c.currency)}</small></div>`;
      const v = {
        phase,
        pill: stamp || (phase === "charging" && left > 0 ? t("time_left", { time: dur(left * 3600000) }) : phase === "charging" ? t("car_charging") : t(phase === "done" ? "charge_done" : "charge_idle")),
        state: phase === "charging" && power > 0 ? `${nf(power, 1)} ${unit(c.power_entity)}` : t(`charge_${phase}`),
        hum: phase === "charging" && !Number.isNaN(soc) ? `${nf(soc, 0)} %` : "",
        level: `${Number.isNaN(soc) ? 0 : soc}%`,
        cells: c.meters.length ? (this._sums ? cell("today", this._sums.today) + cell("month", this._sums.month) : "") + cell("total", { kwh: all, cost }) : "",
        share: all > 0 && totals.length > 1 ? `<div class="top">${totals.map((m) => `<span>${esc(m.name)}: ${nf(m.kwh / all * 100, 0)} %</span>`).join("")}</div><div class="mix">${totals.map((m, i) => `<i style="flex:${m.kwh};--m:${MIX[i % 3]}"></i>`).join("")}</div>` : ""
      };
      const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q), card = $("ha-card");
      if (old.phase !== phase) {
        card.className = phase === "charging" ? "on p-water" : phase === "done" ? "on p-done" : phase === "plugged" ? "on" : "off";
        card.style.setProperty("--c", COLOR2[phase]);
      }
      if (old.level !== v.level)
        card.style.setProperty("--level", v.level);
      for (const k of ["pill", "state", "hum"])
        if (old[k] !== v[k])
          $(`.${k}`).textContent = v[k];
      for (const k of ["cells", "share"])
        if (old[k] !== v[k])
          $(`.${k}`).innerHTML = v[k];
      for (const [k, , fallback] of SLIDERS) {
        const id = c[`${k}_entity`], box = $(`[data-k=${k}]`), a = S[id]?.attributes || {}, range = box?.querySelector("input");
        if (!box)
          continue;
        const min = a.min ?? 0, max = a.max ?? 100, real = known(S[id]) ? num(S[id]) : num(S[c[`${k}_sensor`]]), value = this._new[k] ?? real, u = a.unit_of_measurement ?? fallback, apply = box.querySelector(".apply"), fresh = this._new[k] !== undefined && this._new[k] !== real;
        range.min = min;
        range.max = max;
        range.step = a.step ?? 1;
        range.disabled = !S[id] || S[id].state === "unavailable";
        range.value = Number.isNaN(value) ? min : value;
        range.style.setProperty("--v", `${Number.isNaN(value) ? 0 : (value - min) / (max - min) * 100}%`);
        box.querySelector("b").textContent = Number.isNaN(value) ? "–" : `${nf(value, 0)} ${u}`;
        box.querySelector("b").hidden = fresh;
        apply.hidden = !fresh;
        apply.textContent = fresh ? t("set_to", { n: `${nf(value, 0)} ${u}` }) : "";
      }
      if (c.schedule_entity) {
        const st = S[c.schedule_entity], b = $(".plan"), on = st?.state === "on";
        b.disabled = !known(st);
        b.classList.toggle("sel", on);
        b.querySelector("span").textContent = t(on ? "on" : "off");
        $(".row small").textContent = c.schedule_hint ?? "";
      }
      renderActions(this, c.actions);
      this._shown = v;
    }
  }

  // src/cards/heating.js
  function stepTarget(value, delta, min, max, step = 0.5) {
    const n = delta > 0 ? Math.floor(value / step + 0.000001) + 1 : Math.ceil(value / step - 0.000001) - 1;
    return Math.min(max, Math.max(min, n * step));
  }
  var HEATING_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px}
  .ctl{display:grid;grid-template-columns:1fr auto;gap:8px} .set{display:grid;grid-template-columns:48px 1fr 48px;align-items:center;border-radius:14px;background:rgba(127,127,127,.12);text-align:center}
  .off .set{opacity:.4} .set b{font-size:17px} .set span{display:block;font-size:11px;opacity:.7}
  button{all:unset;cursor:pointer;height:48px;display:flex;align-items:center;justify-content:center;border-radius:14px;box-sizing:border-box;-webkit-tap-highlight-color:transparent} button:focus-visible{outline:2px solid rgb(var(--c))} button:active{background:rgba(127,127,127,.22)} button[disabled]{cursor:default;pointer-events:none}
  .pow{width:52px;background:rgba(127,127,127,.12)} .on .pow,.ready .pow{background:rgba(var(--c),.85);color:#fff}
  .bar i{background:#ff7043!important}`;

  class HeatingCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((e) => e.startsWith("climate.")) || "" };
    }
    parse(config) {
      return super.parse({ icon: "mdi:radiator", ...config });
    }
    watched() {
      return [this._config.entity, this._config.action_entity];
    }
    reload(old) {
      const a = this._config.action_entity;
      return a && old?.[a]?.state !== this._hass.states[a]?.state;
    }
    getCardSize() {
      return 5;
    }
    forget() {
      this._periods = this._pending = undefined;
      clearTimeout(this._send);
    }
    build() {
      const t = this.i.t, c = this._config, root = this.shadowRoot;
      root.innerHTML = `<style>${STYLE}${ORB_STYLE}${HEATING_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? t("heating_name"))}</div><div class="w"><span class="num"></span><small></small></div><div class="hum"></div></div>${orbHtml(esc(c.icon))}</div>
      <div class="strip"></div><div class="ctl"><div class="set"><button class="less" aria-label="${t("lower")}"><ha-icon icon="mdi:minus"></ha-icon></button><div><span>${t("target")}</span><b></b></div><button class="more" aria-label="${t("raise")}"><ha-icon icon="mdi:plus"></ha-icon></button></div>
      <button class="pow" aria-label="${t("toggle")}"><ha-icon icon="mdi:power"></ha-icon></button></div></ha-card>`;
      root.querySelector("ha-card").onclick = () => this.more(c.entity);
      root.querySelector(".ctl").onclick = (e) => e.stopPropagation();
      root.querySelector(".less").onclick = () => this._step(-1);
      root.querySelector(".more").onclick = () => this._step(1);
      root.querySelector(".pow").onclick = () => this._hass.callService("climate", "set_hvac_mode", { hvac_mode: this._hass.states[c.entity].state === "off" ? "heat" : "off" }, { entity_id: c.entity });
    }
    _unit() {
      return this._hass.config?.unit_system?.temperature || "°C";
    }
    _step(delta) {
      const at = this._hass.states[this._config.entity].attributes;
      const from = this._pending ?? at.temperature;
      if (typeof from !== "number")
        return;
      this._pending = stepTarget(from, delta, at.min_temp, at.max_temp, at.target_temp_step || (this._unit() === "°F" ? 1 : 0.5));
      this.render();
      clearTimeout(this._send);
      this._send = setTimeout(() => {
        const temperature = this._pending;
        this._hass.callService("climate", "set_temperature", { temperature }, { entity_id: this._config.entity });
        this._send = setTimeout(() => {
          this._pending = undefined;
          this.render();
        }, 4000);
      }, 800);
    }
    async load() {
      const id = this._config.action_entity;
      return id ? dayPeriods(this._hass, id, "heating") : undefined;
    }
    loaded(periods) {
      this._periods = periods ?? this._periods;
    }
    render() {
      const t = this.i.t, c = this._config, S = this._hass.states, st = S[c.entity], at = st?.attributes || {}, act = S[c.action_entity], now = Date.now();
      const lost = !st || st.state === "unavailable" || st.state === "unknown", on = !lost && st.state !== "off";
      const heating = on && (act && act.state !== "unavailable" && act.state !== "unknown" ? act.state : at.hvac_action) === "heating";
      const phase = lost ? "lost" : heating ? "warm" : on ? "ready" : "off", target = this._pending ?? at.temperature;
      const since = heating && act ? Date.parse(act.last_changed) : 0;
      const text = lost ? t("offline") : at.window_open && on ? t("window_open") : heating ? `${t("heating")}${since ? ` · ${t("since", { time: this.i.hm(since) })} (${this.i.dur(now - since)})` : ""}` : on ? t("heating_ready") : t("off");
      const num = (v) => typeof v === "number" ? this.i.nf(v, 1) : "–";
      const v = { cls: `${lost ? "lost" : heating ? "on" : on ? "ready" : "off"} p-${phase}`, phase, text, now: num(at.current_temperature), target: `${num(target)}°`, hum: at.current_humidity ? `${t("humidity")} ${this.i.nf(at.current_humidity, 0)} %` : "", disabled: !on || typeof target !== "number", strip: c.action_entity ? this.i.strip(clip(this._periods, now), now, this._periods ? t("heating_for") : null) : "" };
      const root = this.shadowRoot, o = this._shown, $ = (q) => root.querySelector(q);
      if (o.cls !== v.cls) {
        $("ha-card").className = v.cls;
        $("ha-card").style.setProperty("--c", COLORS[phase]);
      }
      if (o.text !== v.text)
        $(".pill").textContent = v.text;
      if (o.now !== v.now)
        $(".num").textContent = v.now;
      $(".w small").textContent = this._unit();
      if (o.hum !== v.hum)
        $(".hum").textContent = v.hum;
      if (o.target !== v.target)
        $(".set b").textContent = v.target;
      if (o.strip !== v.strip)
        $(".strip").innerHTML = v.strip;
      if (o.disabled !== v.disabled)
        root.querySelectorAll(".set button").forEach((x) => {
          x.disabled = v.disabled;
        });
      $(".pow").disabled = lost;
      this._shown = v;
    }
  }

  // src/cards/car-climate.js
  var airMode = (on, inside, target) => !on ? "off" : Number.isNaN(inside) || Number.isNaN(target) || Math.abs(target - inside) < 1 ? "keep" : target > inside ? "heat" : "cool";
  var COLOR3 = { off: "158,158,158", keep: "67,160,71", heat: "255,112,67", cool: "33,150,243" };
  var CLIMATE_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px} .hum:empty{display:none} .off .w{opacity:.8} .on .orb ha-icon{animation:turn 2.4s linear infinite;transform-origin:50% 50%}
  .ctl{display:grid;grid-template-columns:1fr 104px;gap:8px;margin-bottom:8px} .set{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;border-radius:14px;background:rgba(127,127,127,.12);text-align:center} .set button{background:none;height:48px} .set b{font-size:17px} .set span{display:block;font-size:11px;opacity:.7} .ctl>button{height:48px} .apply{grid-column:1/-1;height:48px;background:rgb(230,120,0);color:#fff} [hidden]{display:none!important}
  .word .num{font-size:.75em} .sets .ro{min-width:0;padding:7px 9px;border-radius:12px;background:rgba(127,127,127,.09);cursor:pointer} .sets .ro b{display:block;height:19px;line-height:19px;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .save{margin-bottom:8px;width:100%;height:auto;min-height:48px;padding:8px 12px;box-sizing:border-box;text-align:center} .sets{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px;margin-bottom:8px} .sets:empty{display:none} .sets label{display:block;min-width:0;padding:7px 9px;border-radius:12px;background:rgba(127,127,127,.09);cursor:pointer} .sets span{display:block;font-size:11px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .sets select{display:block;width:100%;height:19px;line-height:19px;border-radius:4px;background:none;font-size:12.5px} .sets option{color:#111;background:#fff}
  @media (prefers-reduced-motion:reduce){.orb ha-icon{animation:none!important}}`;

  class CarClimateCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((e) => e.startsWith("climate.")) || "" };
    }
    parse(config) {
      if (config.settings !== undefined && !Array.isArray(config.settings))
        throw new Error("settings must be a list");
      return super.parse({ settings: [], ...config, actions: checkActions(config.actions ?? []) });
    }
    watched() {
      const c = this._config;
      return [c.entity, c.inside_entity, c.outside_entity, c.running_entity, c.status_entity, c.since_entity, c.updated_entity, ...c.settings.map((x) => x.entity), ...c.actions.map((a) => a.entity)].filter(Boolean);
    }
    getCardSize() {
      return 6;
    }
    forget() {
      this._target = this._pick = undefined;
      clearTimeout(this._wait);
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      this.forget();
      if (this.i)
        this.render();
    }
    build() {
      const { t } = this.i, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
      root.innerHTML = `<style>${STYLE}${ORB_STYLE}${BUTTON_STYLE}${ACTION_STYLE}${CLIMATE_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t("car_climate"))}</div><div class="w"><span class="num"></span><small></small></div><div class="hum"></div></div>${orbHtml("mdi:fan")}</div>
      <div class="ctl"><div class="set"><button class="less" aria-label="${t("lower")}"><ha-icon icon="mdi:minus"></ha-icon></button><div><span>${t("target")}</span><b></b></div><button class="more" aria-label="${t("raise")}"><ha-icon icon="mdi:plus"></ha-icon></button></div><button class="pow" data-ask="${t("confirm")}"><ha-icon icon="mdi:power"></ha-icon><span></span></button><button class="apply" hidden></button></div>
      <div class="sets"></div><button class="save apply" hidden></button>${actionsHtml(c.actions, t)}</ha-card>`;
      $("ha-card").onclick = (e) => {
        if (!e.target.closest(".ctl,.sets,.save,.acts"))
          this.more(c.entity);
        const id = e.target.closest(".sets [data-e]")?.dataset.e;
        if (id)
          this.more(id);
      };
      $(".less").onclick = () => this._step(-1);
      $(".more").onclick = () => this._step(1);
      $(".ctl .apply").onclick = () => {
        const temperature = this._target;
        if (temperature === undefined)
          return;
        this._target = undefined;
        this.render();
        this.call("climate", "set_temperature", { temperature });
      };
      askFirst($(".pow"), () => {
        const st = this._hass.states[c.entity];
        this.call("climate", "set_hvac_mode", { hvac_mode: this._on() ? "off" : (st.attributes.hvac_modes || []).find((m) => m !== "off") ?? "heat_cool" });
      });
      bindActions(this, c.actions);
      $(".sets").onchange = (e) => {
        const { id } = e.target.dataset;
        this._pick = { ...this._pick, [id]: { option: e.target.value, text: `${e.target.previousElementSibling.textContent}: ${e.target.selectedOptions[0].textContent}` } };
        this._later();
        this.render();
      };
      $(".save").onclick = () => {
        const picks = Object.entries(this._pick ?? {});
        this._pick = undefined;
        this.render();
        for (const [id, p] of picks)
          this._hass.callService("select", "select_option", { option: p.option }, { entity_id: id });
      };
    }
    _on() {
      const S = this._hass.states, c = this._config;
      return known(S[c.entity]) ? S[c.entity].state !== "off" : !oldData(this) && S[c.running_entity]?.state === "on";
    }
    _step(delta) {
      const at = this._hass.states[this._config.entity]?.attributes || {}, from = this._target ?? at.temperature ?? 21;
      this._target = stepTarget(from, delta, at.min_temp ?? 15, at.max_temp ?? 28, at.target_temp_step || 0.5);
      this._later();
      this.render();
    }
    _later() {
      clearTimeout(this._wait);
      this._wait = setTimeout(() => {
        this.forget();
        this.render();
      }, 15000);
    }
    render() {
      const { t, nf } = this.i, c = this._config, S = this._hass.states, st = S[c.entity], at = st?.attributes || {}, unit = S[c.inside_entity]?.attributes.unit_of_measurement ?? this._hass.config?.unit_system?.temperature ?? "°C";
      const inside = known(S[c.inside_entity]) ? num(S[c.inside_entity]) : parseFloat(at.current_temperature), outside = num(S[c.outside_entity]), target = parseFloat(this._target ?? at.temperature), on = this._on(), mode = airMode(on, inside, target), gone = !st || st.state === "unavailable";
      const option = (x) => {
        const id = `opt_${String(x).toLowerCase()}`, s = t(id);
        return s === id ? x : s;
      };
      const blind = Number.isNaN(inside), stamp = oldData(this) || (blind ? readAt(this) : "");
      const v = {
        mode,
        pill: stamp || t(`air_${mode}`),
        word: blind,
        num: blind ? on || known(st) || known(S[c.running_entity]) ? t(on ? "air_keep" : "air_off") : "–" : nf(inside, 1),
        unit: blind ? "" : unit,
        hum: Number.isNaN(outside) ? "" : t("outside", { n: `${nf(outside, 1)} ${unit}` }),
        target: Number.isNaN(target) ? "–" : `${nf(target, 1)}°`,
        power: t(on ? "turn_off" : "turn_on"),
        gone,
        save: this._pick ? `${Object.values(this._pick).map((p) => p.text).join(", ")} · ${t("confirm")}` : "",
        apply: this._target === undefined ? "" : t("set_to", { n: `${nf(this._target, 1)}°` }),
        sets: c.settings.filter((x) => S[x.entity]).map((x) => {
          const s = S[x.entity];
          if (!s.attributes.options || !x.entity.includes("select."))
            return `<div class="ro" data-e="${esc(x.entity)}"><span>${esc(x.name ?? s.attributes.friendly_name ?? x.entity)}</span><b>${known(s) ? esc(option(s.state)) : "–"}</b></div>`;
          const list = s.attributes.options, chosen = this._pick?.[x.entity]?.option ?? s.state;
          return `<label><span>${esc(x.name ?? s.attributes.friendly_name ?? x.entity)}</span><select data-id="${esc(x.entity)}"${s.state === "unavailable" ? " disabled" : ""}>${list.includes(chosen) ? "" : '<option value="" selected disabled>–</option>'}${list.map((o) => `<option value="${esc(o)}"${o === chosen ? " selected" : ""}>${esc(option(o))}</option>`).join("")}</select></label>`;
        }).join("")
      };
      const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q), card = $("ha-card");
      if (old.mode !== mode) {
        card.className = on ? "on" : "off";
        card.style.setProperty("--c", COLOR3[mode]);
      }
      for (const [k, q] of [["pill", ".pill"], ["num", ".num"], ["unit", ".w small"], ["hum", ".hum"], ["target", ".set b"], ["power", ".pow span"]])
        if (old[k] !== v[k])
          $(q).textContent = v[k];
      if (old.word !== v.word)
        $(".w").classList.toggle("word", v.word);
      if (old.apply !== v.apply) {
        $(".ctl .apply").hidden = !v.apply;
        $(".ctl .apply").textContent = v.apply;
      }
      if (old.save !== v.save) {
        $(".save").hidden = !v.save;
        $(".save").textContent = v.save;
      }
      if (old.gone !== gone)
        root.querySelectorAll(".ctl button").forEach((b) => {
          b.disabled = gone;
        });
      if (old.sets !== v.sets)
        $(".sets").innerHTML = v.sets;
      renderActions(this, c.actions);
      this._shown = v;
    }
  }

  // src/cards/door.js
  var DOOR_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px} .state{font-size:1.7em;font-weight:700;line-height:1.3} .bar i{background:rgb(230,140,0)!important}
  .frame{position:relative;flex:none;width:58px;height:84px;margin-right:12px;border:5px solid rgba(140,150,165,.6);border-bottom-width:0;border-radius:6px 6px 0 0;box-sizing:border-box;perspective:260px;background:linear-gradient(#ffe9b0,#ffd36b)} .frame::after{content:'';position:absolute;left:-14px;right:-14px;bottom:-3px;height:3px;border-radius:2px;background:rgba(140,150,165,.6)}
  .leaf{position:absolute;inset:0;transform-origin:0 50%;transition:transform 1.2s cubic-bezier(.3,.8,.4,1);background:linear-gradient(90deg,#8d6e63,#a1887f)} .leaf::before{content:'';position:absolute;inset:8px 9px 44px;border-radius:3px;box-shadow:inset 0 0 0 2px rgba(0,0,0,.16),0 38px 0 -0px rgba(0,0,0,.08)} .leaf::after{content:'';position:absolute;right:5px;top:50%;width:6px;height:6px;border-radius:50%;background:#ffd54f}
  .open .leaf{transform:rotateY(-62deg)} .lost .frame{filter:grayscale(1);opacity:.5}
  .window .frame{width:76px;height:72px;margin-right:4px;border-bottom-width:5px;background:linear-gradient(#4fb3f0,#bfe6fb)} .window .frame::after{display:none} .window .leaf{background:rgba(210,235,250,.55);box-shadow:inset 0 0 0 5px #eceff1} .window .leaf::before{display:none} .window .leaf::after{background:#90a4ae;height:14px;border-radius:3px;margin-top:-7px;right:0}
  @media (prefers-reduced-motion:reduce){.leaf{transition:none}}`;

  class DoorCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.values(hass.states).find((s) => ["door", "opening", "window", "garage_door"].includes(s.attributes.device_class))?.entity_id || "" };
    }
    parse(config) {
      if (config.kind !== undefined && !["door", "window"].includes(config.kind))
        throw new Error("kind must be door or window");
      return super.parse(config);
    }
    reload(old) {
      const e = this._config.entity;
      return old && old[e]?.state !== this._hass.states[e]?.state;
    }
    getCardSize() {
      return 3;
    }
    forget() {
      this._periods = undefined;
    }
    build() {
      const c = this._config, root = this.shadowRoot;
      this._window = (c.kind ?? this._hass.states[c.entity]?.attributes.device_class) === "window";
      root.innerHTML = `<style>${STYLE}${DOOR_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? this.i.t(this._window ? "window" : "door"))}</div><div class="state"></div><div class="hum"></div></div><div class="frame"><div class="leaf"></div></div></div><div class="strip"></div></ha-card>`;
      root.querySelector("ha-card").onclick = () => this.more(c.entity);
    }
    async load() {
      return periodsOf(knownStates(await dayHistory(this._hass, this._config.entity)), "on", Infinity);
    }
    loaded(periods) {
      this._periods = periods ?? this._periods;
    }
    render() {
      const { t, when, dur, strip } = this.i, st = this._hass.states[this._config.entity], now = Date.now(), lost = !st || !["on", "off"].includes(st.state), open = st?.state === "on", $ = (q) => this.shadowRoot.querySelector(q);
      const changed = Date.parse(st?.last_changed), periods = livePeriods(this._periods, open, changed, now), last = periods[periods.length - 1], since = (open ? last?.a : last?.b) ?? changed;
      const midnight = new Date(now).setHours(0, 0, 0, 0), today = periods.filter((x) => x.a >= midnight).length;
      const v = {
        cls: `${lost ? "lost" : open ? "on open" : "off"}${this._window ? " window" : ""}`,
        pill: lost ? t("offline") : open ? `${t("since_when", { time: when(since, now, true) })} (${dur(now - since)})` : last || !this._periods ? t("since_when", { time: when(since, now, true) }) : t("closed_all_day"),
        state: lost ? "–" : t(open ? "is_open" : "is_closed"),
        hum: lost || !this._periods || open && !today ? "" : t(["opened_never", "opened_once"][today] ?? "opened_times", { n: today }),
        strip: strip(periods, now, this._periods ? t("open_for") : null, t("not_opened"))
      };
      const old = this._shown;
      if (old.cls !== v.cls) {
        $("ha-card").className = v.cls;
        $("ha-card").style.setProperty("--c", lost ? "219,68,55" : open ? "230,140,0" : "67,160,71");
      }
      for (const [k, q] of [["pill", ".pill"], ["state", ".state"], ["hum", ".hum"]])
        if (old[k] !== v[k])
          $(q).textContent = v[k];
      if (old.strip !== v.strip)
        $(".strip").innerHTML = v.strip;
      this._shown = v;
    }
  }

  // src/cards/forecast.js
  var SKY = {
    sunny: ["mdi:weather-sunny", "#ffb300", "spin"],
    "clear-night": ["mdi:weather-night", "#90a4d4", "sway"],
    partlycloudy: ["mdi:weather-partly-cloudy", "#f5a623", "drift"],
    cloudy: ["mdi:weather-cloudy", "#90a4ae", "drift"],
    fog: ["mdi:weather-fog", "#90a4ae", "drift"],
    rainy: ["mdi:weather-rainy", "#42a5f5", "bob"],
    pouring: ["mdi:weather-pouring", "#1e88e5", "bob"],
    snowy: ["mdi:weather-snowy", "#4fc3f7", "bob"],
    "snowy-rainy": ["mdi:weather-snowy-rainy", "#4fc3f7", "bob"],
    hail: ["mdi:weather-hail", "#4fc3f7", "bob"],
    night: ["mdi:weather-night-partly-cloudy", "#90a4d4", "drift"],
    lightning: ["mdi:weather-lightning", "#ab47bc", "flash"],
    "lightning-rainy": ["mdi:weather-lightning-rainy", "#ab47bc", "flash"],
    windy: ["mdi:weather-windy", "#78909c", "drift"],
    "windy-variant": ["mdi:weather-windy-variant", "#78909c", "drift"],
    exceptional: ["mdi:alert-circle-outline", "#ef5350", "flash"]
  };
  var upcoming = (hourly, now, n = 6, every = 2) => hourly.filter((x) => Date.parse(x.datetime) > now).filter((_, i) => i % every === 0).slice(0, n);
  function isNight(t, sun) {
    if (!sun?.next_rising || !sun?.next_setting)
      return false;
    const m = (x) => {
      const d = new Date(x);
      return d.getHours() * 60 + d.getMinutes();
    };
    return m(t) < m(sun.next_rising) || m(t) >= m(sun.next_setting);
  }
  var STYLE4 = `
  ${ICON_STYLE}
  ha-card{padding:14px 12px;cursor:pointer;color:var(--primary-text-color)} .row{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px} .row+.row{margin-top:10px;padding-top:12px;border-top:1px solid rgba(127,127,127,.2)}
  .c{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:6px 0;border-radius:12px;font-size:12px} .days .c:first-child{background:rgba(127,127,127,.1)} .c span{opacity:.75;white-space:nowrap} .c b{font-size:14px} .c small{opacity:.6;font-size:12px} .c em{font-style:normal;font-size:10.5px;color:#1e88e5;min-height:13px;white-space:nowrap}
  .c ha-icon{--mdc-icon-size:28px} .hours ha-icon{--mdc-icon-size:22px} .wait{font-size:12px;opacity:.7;text-align:center;padding:10px}
  .spin{animation:spin 24s linear infinite} .drift{animation:drift 5s ease-in-out infinite} .bob{animation:bob 1.8s ease-in-out infinite} .flash{animation:flash 2.6s ease-in-out infinite} .sway{animation:sway 6s ease-in-out infinite}
  @keyframes spin{to{transform:rotate(360deg)}} @keyframes drift{0%,100%{transform:translateX(-2px)}50%{transform:translateX(2.5px)}} @keyframes bob{50%{transform:translateY(3px)}} @keyframes flash{0%,70%,80%,100%{opacity:1}75%,85%{opacity:.25}} @keyframes sway{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
  @media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

  class ForecastCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((e) => e.startsWith("weather.")) || "" };
    }
    parse(config) {
      return super.parse({ days: 5, ...config });
    }
    watched() {
      return [];
    }
    getCardSize() {
      return 4;
    }
    build() {
      this._stop();
      this._data = {};
      this._html = null;
      this.shadowRoot.innerHTML = `<style>${STYLE4}</style><ha-card><div class="wait">${this.i.t("loading_forecast")}</div></ha-card>`;
      this.shadowRoot.querySelector("ha-card").onclick = () => this.more(this._config.entity);
      this._start();
    }
    connectedCallback() {
      super.connectedCallback();
      if (this.i)
        this._start();
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      this._stop();
    }
    _start() {
      if (this._subs || !this.isConnected)
        return;
      const data = this._data;
      const receive = (type, forecast) => {
        data[type] = forecast || [];
        if (data === this._data)
          this.render();
      };
      this._subs = ["daily", "hourly"].map((type) => this._hass.connection.subscribeMessage((m) => receive(type, m.forecast), { type: "weather/subscribe_forecast", forecast_type: type, entity_id: this._config.entity }).catch((err) => {
        receive(type, []);
        if (err?.code === "forecast_not_supported")
          return;
        console.warn("living-forecast-card: subscription failed", err);
        this._again();
      }));
    }
    _again() {
      clearTimeout(this._retry);
      this._retry = setTimeout(() => {
        this._stop();
        this._start();
      }, 30000);
    }
    _stop() {
      clearTimeout(this._retry);
      this._subs?.forEach((p) => p.then((off) => off?.()));
      this._subs = null;
    }
    render() {
      if (!this._data?.daily && !this._data?.hourly)
        return;
      const now = Date.now(), wet = (x) => x.precipitation >= 0.1, next = upcoming(this._data.hourly || [], now), week = (this._data.daily || []).slice(0, this._config.days);
      const rain = (x, row) => row.some(wet) ? `<em>${wet(x) ? `${this.i.nf(x.precipitation, 1)} mm` : ""}</em>` : "";
      const ic = (k) => {
        const [i, col, an] = SKY[k] || ["mdi:weather-cloudy", "#90a4ae", ""];
        return `<ha-icon class="${an}" icon="${i}" style="color:${col}"></ha-icon>`;
      };
      const deg = (t) => typeof t === "number" ? `${Math.round(t)}°` : "–";
      const hours = next.map((x) => `<div class="c"><span>${new Date(x.datetime).getHours()} h</span>${ic(x.condition === "partlycloudy" && isNight(x.datetime, this._hass.states["sun.sun"]?.attributes) ? "night" : x.condition)}<b>${deg(x.temperature)}</b>${rain(x, next)}</div>`).join("");
      const days = week.map((x) => `<div class="c"><span>${esc(this.i.day(x.datetime, now))}</span>${ic(x.condition)}<b>${deg(x.temperature)}</b><small>${deg(x.templow)}</small>${rain(x, week)}</div>`).join("");
      const html = (hours ? `<div class="row hours">${hours}</div>` : "") + (days ? `<div class="row days">${days}</div>` : "") || `<div class="wait">${this.i.t("no_forecast")}</div>`;
      if (html !== this._html) {
        this._html = html;
        this.shadowRoot.querySelector("ha-card").innerHTML = html;
      }
    }
  }

  // src/cards/media.js
  var CAN = { pause: 1, volume: 4, previous: 16, next: 32, on: 128, off: 256, play: 16384 };
  var COLOR4 = { music: "30,185,84", projector: "92,107,220", tv: "0,150,190" };
  var AWAKE = ["on", "idle", "playing", "paused", "buffering"];
  function mediaPhase(state, kind) {
    if (state === "playing" || state === "buffering")
      return "playing";
    if (state === "paused")
      return "paused";
    if (state === "on" || state === "idle")
      return "idle";
    return kind === "music" && (state === undefined || state === "unavailable") ? "lost" : "off";
  }
  var ART = {
    projector: '<svg viewBox="0 0 96 76"><path class="beam" d="M40 40L0 8V72Z"/><rect class="case" x="38" y="28" width="50" height="26" rx="7"/><circle class="lens" cx="45" cy="41" r="8"/><circle class="glass" cx="45" cy="41" r="4.5"/><path class="vent" d="M62 36h18M62 41h18M62 46h18"/><path class="feet" d="M48 54v4M78 54v4"/></svg>',
    tv: '<svg viewBox="0 0 96 76"><rect class="case" x="6" y="8" width="84" height="52" rx="5"/><rect class="screen" x="10" y="12" width="76" height="44" rx="2"/><path class="feet" d="M34 66h28M48 60v6"/></svg>',
    music: '<div class="disc"><img alt=""><i></i></div><div class="eq"><i></i><i></i><i></i><i></i></div>'
  };
  var MEDIA_STYLE = `
  .main>div:first-child{min-width:0} .hum{font-size:12px;opacity:.75;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .hum:empty{display:none} .state{font-size:1.5em;font-weight:700;line-height:1.25;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical} .off .state{opacity:.45} .bar i{background:rgb(var(--k))!important}
  .art{position:relative;flex:none;width:96px;height:76px} .kind-music .art{width:76px} .art svg{width:100%;height:100%;overflow:visible}
  .case{fill:#78808f} .off .case{fill:#a3a8b2} .lens{fill:#3a4150} .glass{fill:#6b7385;transition:fill .8s} .on .glass{fill:#fff7d1} .vent{fill:none;stroke:rgba(255,255,255,.35);stroke-width:2;stroke-linecap:round} .feet{fill:none;stroke:#5d6472;stroke-width:4;stroke-linecap:round}
  .beam{fill:rgba(255,226,120,.75);opacity:0;transition:opacity 1s} .on .beam{opacity:.4} .playing .beam{animation:film 2.6s ease-in-out infinite} @keyframes film{0%,100%{opacity:.55;fill:rgba(255,226,120,.8)}25%{opacity:.8;fill:rgba(140,190,255,.8)}50%{opacity:.5;fill:rgba(255,170,150,.8)}75%{opacity:.75;fill:rgba(170,240,190,.8)}}
  .screen{fill:#20242e} .on .screen{fill:#3f6fb5} .playing .screen{animation:screen 5s ease-in-out infinite} @keyframes screen{0%,100%{fill:#3f6fb5}33%{fill:#a85b8f}66%{fill:#4a9a78}}
  .disc{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:repeating-radial-gradient(circle,#23262d 0 3px,#30343d 3px 4px)} .disc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover} .disc img:not([src]){display:none} .disc i{position:absolute;inset:0;margin:auto;width:14px;height:14px;border-radius:50%;background:var(--ha-card-background,var(--card-background-color,#fff));box-shadow:0 0 0 5px rgba(var(--k),.8)} .playing .disc{animation:turn 8s linear infinite} .off .disc,.lost .disc{opacity:.45} @keyframes turn{to{transform:rotate(360deg)}}
  .eq{position:absolute;right:-4px;bottom:0;display:none;align-items:flex-end;gap:2px;height:20px;padding:3px 4px;border-radius:7px;background:rgb(var(--k))} .playing .eq{display:flex} .eq i{width:3px;height:100%;border-radius:2px;background:#fff;transform-origin:50% 100%;animation:eq .9s ease-in-out infinite alternate} .eq i:nth-child(2){animation-delay:-.5s} .eq i:nth-child(3){animation-delay:-.2s} .eq i:nth-child(4){animation-delay:-.7s} @keyframes eq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}
  .volume{display:flex;align-items:center;gap:12px;margin-bottom:10px;--mdc-icon-size:20px} .volume b{font-size:13px;width:44px;text-align:right;white-space:nowrap} .volume input{flex:1;min-width:0}
  .btns{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px} [hidden]{display:none!important}
  @media (prefers-reduced-motion:reduce){.disc,.eq i,.beam,.screen{animation:none!important}}`;

  class MediaCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((e) => e.startsWith("media_player.")) || "" };
    }
    parse(config) {
      if (config.kind !== undefined && !COLOR4[config.kind])
        throw new Error(`kind must be one of ${Object.keys(COLOR4).join(", ")}`);
      return super.parse(config);
    }
    reload(old) {
      const e = this._config.entity;
      return old && old[e]?.state !== this._hass.states[e]?.state;
    }
    getCardSize() {
      return 4;
    }
    forget() {
      this._periods = undefined;
      this._drag = false;
    }
    build() {
      const { t } = this.i, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
      this._kind = c.kind ?? (this._hass.states[c.entity]?.attributes.device_class === "tv" ? "tv" : "music");
      const button = (k, icon, label) => `<button data-k="${k}" aria-label="${label}" title="${label}"><ha-icon icon="${icon}"></ha-icon></button>`;
      root.innerHTML = `<style>${STYLE}${RANGE_STYLE}${BUTTON_STYLE}${MEDIA_STYLE}</style><ha-card style="--k:${COLOR4[this._kind]}"><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? this._hass.states[c.entity]?.attributes.friendly_name ?? t(this._kind))}</div><div class="state"></div><div class="hum"></div></div><div class="art">${ART[this._kind]}</div></div>
      <div class="volume"><ha-icon icon="mdi:volume-high"></ha-icon><input type="range" min="0" max="100" step="1" aria-label="${t("volume")}"><b></b></div><div class="strip"></div>
      <div class="btns">${button("power", "mdi:power", t("toggle"))}${button("previous", "mdi:skip-previous", t("previous"))}${button("play", "mdi:play", t("play_pause"))}${button("next", "mdi:skip-next", t("next"))}</div></ha-card>`;
      $("ha-card").onclick = () => this.more(c.entity);
      const img = $("img");
      if (img)
        img.onerror = () => img.removeAttribute("src");
      $(".btns").onclick = (e) => {
        e.stopPropagation();
        const k = e.target.closest("button")?.dataset.k;
        if (k)
          this.call("media_player", { power: AWAKE.includes(this._hass.states[c.entity]?.state) ? "turn_off" : "turn_on", previous: "media_previous_track", next: "media_next_track", play: mediaPhase(this._hass.states[c.entity]?.state, this._kind) === "playing" ? "media_pause" : "media_play" }[k]);
      };
      bindRange($("input"), {
        preview: (v) => {
          this._drag = true;
          this._volume(v);
        },
        commit: (v) => {
          this._drag = false;
          this.call("media_player", "volume_set", { volume_level: v / 100 });
        },
        reset: () => {
          this._drag = false;
          this.render();
        }
      });
    }
    _inUse(state) {
      return this._kind === "music" ? state === "playing" : AWAKE.includes(state);
    }
    load() {
      return dayPeriods(this._hass, this._config.entity, (s) => this._inUse(s));
    }
    loaded(periods) {
      this._periods = periods ?? this._periods;
    }
    _volume(v) {
      const root = this.shadowRoot;
      root.querySelector("input").value = v;
      root.querySelector("input").style.setProperty("--v", `${v}%`);
      root.querySelector(".volume b").textContent = `${v} %`;
    }
    render() {
      const { t, when, hm, dur, strip } = this.i, st = this._hass.states[this._config.entity], a = st?.attributes || {}, now = Date.now(), music = this._kind === "music", phase = mediaPhase(st?.state, this._kind);
      const awake = !["off", "lost"].includes(phase), active = phase === "playing" || phase === "paused", on = music ? active : awake, can = (x) => awake && !!(a.supported_features & CAN[x]);
      const changed = Date.parse(st?.last_changed), used = this._inUse(st?.state), periods = livePeriods(this._periods, used, changed, now), last = periods[periods.length - 1], start = used ? last.a : changed;
      const title = a.media_title || (music ? "" : a.app_name) || "";
      const text = phase === "lost" ? t("offline") : !on ? last ? `${t("last_used")} ${when(last.b, now)}` : t(music ? "idle" : "off") : `${t(phase === "idle" ? "on" : phase)}${phase === "paused" ? "" : ` · ${t("since", { time: hm(start) })} (${dur(now - start)})`}`;
      const v = {
        cls: `kind-${this._kind} ${phase === "lost" ? "lost" : on ? "on" : "off"}${phase === "playing" ? " playing" : ""}`,
        text,
        state: phase === "lost" ? "–" : on ? title || t("on") : t(music ? "nothing_playing" : "off"),
        hum: on ? [a.media_artist || a.media_series_title, a.media_title && !music ? a.app_name : music ? a.source : ""].filter(Boolean).join(" · ") : "",
        picture: music && active ? a.entity_picture || "" : "",
        strip: strip(periods, now, this._periods ? t(music ? "playing_for" : "on_for") : null),
        icon: phase === "playing" ? "mdi:pause" : "mdi:play",
        buttons: { power: awake ? can("off") : phase === "off" && !!st && st.state !== "unavailable" && !!(a.supported_features & CAN.on), previous: on && can("previous"), play: on && can(phase === "playing" ? "pause" : "play"), next: on && can("next") },
        volume: on && can("volume") && typeof a.volume_level === "number"
      };
      const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q);
      if (old.cls !== v.cls) {
        $("ha-card").className = v.cls;
        $("ha-card").style.setProperty("--c", phase === "lost" ? "219,68,55" : on ? COLOR4[this._kind] : "158,158,158");
      }
      for (const [k, q] of [["text", ".pill"], ["state", ".state"], ["hum", ".hum"]])
        if (old[k] !== v[k])
          $(q).textContent = v[k];
      if (old.strip !== v.strip)
        $(".strip").innerHTML = v.strip;
      if (music && old.picture !== v.picture) {
        if (v.picture)
          $("img").src = v.picture;
        else
          $("img").removeAttribute("src");
      }
      if (old.icon !== v.icon)
        $("[data-k=play] ha-icon").setAttribute("icon", v.icon);
      for (const [k, show] of Object.entries(v.buttons))
        $(`[data-k=${k}]`).hidden = !show;
      $(".btns").hidden = !Object.values(v.buttons).some(Boolean);
      $(".volume").hidden = !v.volume;
      if (v.volume && !this._drag)
        this._volume(Math.round(a.volume_level * 100));
      this._shown = v;
    }
  }

  // src/air.js
  function airQuality(pm) {
    if (typeof pm !== "number" || Number.isNaN(pm))
      return ["no_data", "158,158,158"];
    if (pm <= 5)
      return ["q_very_good", "40,180,99"];
    if (pm <= 15)
      return ["q_good", "124,179,66"];
    if (pm <= 50)
      return ["q_medium", "214,140,0"];
    if (pm <= 90)
      return ["q_poor", "245,124,0"];
    return pm <= 140 ? ["q_very_poor", "229,57,53"] : ["q_extremely_poor", "142,36,170"];
  }

  // src/cards/metric.js
  var BLUE = "33,150,243";
  var GREEN = "67,160,71";
  var AMBER = "214,140,0";
  var RED = "229,57,53";
  var pick = (v, bands) => Number.isNaN(v) ? ["no_data", "158,158,158"] : bands.find(([max]) => v < max).slice(1);
  var METRICS = {
    temperature: { icon: "mdi:thermometer", digits: 1, unit: "°C", level: (v, unit) => pick(unit === "°F" ? (v - 32) * 5 / 9 : v, [[18, "m_cold", BLUE], [20, "m_cool", "0,172,193"], [25, "m_comfortable", GREEN], [27, "m_warm", AMBER], [Infinity, "m_hot", RED]]) },
    humidity: { icon: "mdi:water-percent", digits: 0, unit: "%", level: (v) => pick(v, [[30, "m_dry", AMBER], [60.5, "m_fine", "0,150,190"], [70, "m_humid", AMBER], [Infinity, "m_very_humid", RED]]) },
    co2: { icon: "mdi:molecule-co2", digits: 0, unit: "ppm", level: (v) => pick(v, [[800, "m_fresh_air", GREEN], [1200, "m_stuffy", AMBER], [Infinity, "m_ventilate", RED]]) },
    viewers: { icon: "mdi:play-network", digits: 0, unit: "", level: (v) => v === 0 ? ["m_nobody", "158,158,158"] : pick(v, [[Infinity, "m_watching", "0,150,190"]]) },
    pm25: { icon: "mdi:blur", digits: 0, unit: "µg/m³", level: airQuality }
  };
  function sparkline(values, w, h, pad = 3) {
    if (values.length < 2)
      return "";
    const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
    const p = values.map((v, i) => [i / (values.length - 1) * w, hi === lo ? h / 2 : h - pad - (v - lo) / span * (h - 2 * pad)]);
    const f = (n) => Math.round(n * 10) / 10;
    return p.slice(1).reduce((d, [x, y], i) => {
      const [a, b] = p[i], m = f((a + x) / 2);
      return `${d}C${m},${f(b)} ${m},${f(y)} ${f(x)},${f(y)}`;
    }, `M${f(p[0][0])},${f(p[0][1])}`);
  }
  var METRIC_STYLE = `
  ha-card{padding:14px 14px 0!important;min-height:168px;box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start}
  .glow{background:radial-gradient(circle at 100% 0,rgba(var(--c),.26),transparent 70%)} .head{display:flex;align-items:center;gap:8px;width:100%}
  .dot{flex:none;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(var(--c),.18);color:rgb(var(--c));--mdc-icon-size:20px}
  .name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .w{font-size:1.95em!important;margin:6px 0 4px} .pill{padding:3px 9px!important;font-size:11.5px!important;white-space:nowrap}
  svg{position:absolute!important;left:0;bottom:0;width:100%;height:46px} svg path{fill:none;stroke:rgba(var(--c),.75);stroke-width:2.5;vector-effect:non-scaling-stroke;stroke-linecap:round} svg path.a{fill:rgba(var(--c),.13);stroke:none}`;

  class MetricCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.values(hass.states).find((s) => s.attributes.device_class === "temperature")?.entity_id || "", kind: "temperature" };
    }
    parse(config) {
      if (config.entity === undefined || !METRICS[config.kind])
        throw new Error(`entity and kind (${Object.keys(METRICS).join(", ")}) are required`);
      return { ...config };
    }
    getCardSize() {
      return 3;
    }
    getGridOptions() {
      return { columns: 6, rows: "auto" };
    }
    build() {
      const t = this.i.t, c = this._config, root = this.shadowRoot;
      root.innerHTML = `<style>${STYLE}${METRIC_STYLE}</style><ha-card><div class="glow"></div><div class="head"><div class="dot"><ha-icon icon="${esc(c.icon ?? METRICS[c.kind].icon)}"></ha-icon></div><div class="name">${esc(c.name ?? t(c.kind))}</div></div>
      <div class="w"><span class="num"></span><small></small></div><div class="pill"></div><svg viewBox="0 0 200 46" preserveAspectRatio="none"><path class="a"></path><path class="l"></path></svg></ha-card>`;
      root.querySelector("ha-card").onclick = () => this.more(c.entity);
    }
    async load() {
      const id = this._config.entity;
      if (this._config.kind === "viewers") {
        const now = Date.now();
        return hourlyMax(await dayHistory(this._hass, id, now), now).map((mean) => ({ mean }));
      }
      return (await this._hass.callWS({ type: "recorder/statistics_during_period", start_time: new Date(Date.now() - DAY).toISOString(), statistic_ids: [id], period: "hour", types: ["mean"] }))[id] || [];
    }
    loaded(hours) {
      if (!hours)
        return;
      const line = sparkline(hours.map((x) => x.mean).filter((x) => typeof x === "number"), 200, 46);
      this.shadowRoot.querySelector(".l").setAttribute("d", line);
      this.shadowRoot.querySelector(".a").setAttribute("d", line && `${line}L200,46L0,46Z`);
    }
    render() {
      const m = METRICS[this._config.kind], n = parseFloat(this._hass.states[this._config.entity]?.state), unit = this._config.kind === "temperature" && this._hass.states[this._config.entity]?.attributes?.unit_of_measurement || m.unit, [text, color] = m.level(n, unit);
      const card = this.shadowRoot.querySelector("ha-card"), num = Number.isNaN(n) ? "–" : this.i.nf(n, m.digits), key = [num, text, unit].join();
      if (this._shown === key)
        return;
      this._shown = key;
      card.className = Number.isNaN(n) ? "lost" : "on";
      card.style.setProperty("--c", color);
      this.shadowRoot.querySelector(".w small").textContent = unit;
      this.shadowRoot.querySelector(".num").textContent = num;
      this.shadowRoot.querySelector(".pill").textContent = this.i.t(text);
    }
  }

  // src/cards/nanoleaf.js
  var SWATCHES = [["warm_white", "255,180,100", { color_temp_kelvin: 2700 }], ["cool_white", "205,225,255", { color_temp_kelvin: 6000 }], ["red", "244,67,54", { hs_color: [4, 95] }], ["green", "76,175,80", { hs_color: [122, 90] }], ["blue", "33,120,243", { hs_color: [214, 95] }], ["purple", "156,60,220", { hs_color: [278, 85] }]];
  var PALETTES = {
    "2021 Ultimate Grey": ["#f5df4d", "#939597", "#d9dade"],
    Beatdrop: ["#ff1e56", "#7a00ff", "#00c2ff"],
    Bedtime: ["#ff8a3d", "#b8431a", "#ffc27a"],
    Blaze: ["#ff3d00", "#ff9100", "#ffd000"],
    "Blooming Sakura": ["#ff9ec4", "#ffd6e6", "#e0588f"],
    "Breath of Fresh Air": ["#7ee0c0", "#c5f5e6", "#5fb8ff"],
    "Cocoa Beach": ["#ff9a56", "#ff5e8a", "#ffd38a"],
    "Cotton Candy": ["#ff8ad4", "#8fd3ff", "#d9a8ff"],
    "Date Night": ["#c2185b", "#ff5c8a", "#6a1b9a"],
    "Go Rogue": ["#00e5a8", "#8a2be2", "#ff2d6f"],
    Harmony: ["#4fc3f7", "#ba68c8", "#81c784"],
    "Hip Hop": ["#ffea00", "#ff00a8", "#00e5ff"],
    "Hot Sauce": ["#ff1a00", "#ff6a00", "#b30000"],
    Jungle: ["#1fa34a", "#a4d63a", "#0f6b4f"],
    Lightscape: ["#ffe0a8", "#a8d8ff", "#ffb27a"],
    "Morning Sky": ["#ffb88a", "#8ecbff", "#ffe6b0"],
    Nightclub: ["#ff00c8", "#3d2bff", "#00d9ff"],
    "Northern Lights": ["#1de9a0", "#22b8ff", "#8b4dff"],
    Ocean: ["#006bd6", "#00c6d9", "#0a3fa8"],
    "Pop Rocks": ["#ff3da5", "#ffd83d", "#3dd6ff"],
    Prism: ["#ff4d4d", "#ffd84d", "#4dff88", "#4dc3ff", "#b84dff"],
    Rain: ["#3a7bd5", "#8fb8de", "#1f4e9c"],
    "Relaxing Rhythmic Fire": ["#ff6a1a", "#ffb347", "#c93400"],
    "Scary Night In The Forest": ["#2e7d32", "#6a1b9a", "#ff6f00"],
    "Sea Flame": ["#00bfa5", "#ff7043", "#0277bd"],
    Starlight: ["#e8f0ff", "#9db8ff", "#fff3c9"],
    "Stranger Things": ["#d50000", "#ff5252", "#1a237e"],
    Sundown: ["#ff5f3d", "#ff9f45", "#b03a8c"],
    "Twinkling Midnight Sky": ["#1a2a8f", "#6f86ff", "#e6ebff"],
    "Water Cooler": ["#3fd0ff", "#2f80ed", "#b5f0ff"],
    Waterfall: ["#1fa2ff", "#a6ffcb", "#12d8fa"],
    moonlight: ["#cfd9ff", "#8fa3e8", "#f3f0dc"]
  };
  function paletteOf(effect) {
    if (PALETTES[effect])
      return PALETTES[effect];
    let h = 0;
    for (const ch of String(effect))
      h = (h * 31 + ch.charCodeAt(0)) % 360;
    return [0, 70, 150].map((d) => `hsl(${(h + d) % 360} 85% 60%)`);
  }
  var DEFAULT_LAYOUT = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]];
  function panelShapes(layout, side = 100, gap = 7) {
    const h = side * Math.sqrt(3) / 2;
    const all = layout.map(([c, r, dir]) => {
      const x = c * side / 2, y = r * h, up = dir ?? (c + r) % 2 === 0;
      const p = up ? [[x, y + h], [x + side, y + h], [x + side / 2, y]] : [[x, y], [x + side, y], [x + side / 2, y + h]];
      const cx = x + side / 2, cy = (p[0][1] + p[1][1] + p[2][1]) / 3, k = 1 - gap * Math.sqrt(3) / side;
      return p.map(([a, b]) => [cx + (a - cx) * k, cy + (b - cy) * k]);
    });
    const xs = all.flat().map((q) => q[0]), ys = all.flat().map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), f = (n) => Math.round(n * 10) / 10;
    return { w: f(Math.max(...xs) - x0), h: f(Math.max(...ys) - y0), panels: all.map((p) => ({ points: p.map(([a, b]) => `${f(a - x0)},${f(b - y0)}`).join(" "), at: f(((p[0][0] + p[1][0] + p[2][0]) / 3 - x0 + (p[0][1] + p[1][1] + p[2][1]) / 3 - y0) / (Math.max(...xs) - x0 + Math.max(...ys) - y0) * 100) / 100 })) };
  }
  var NANO_STYLE = `
  ha-card{padding:0 0 16px!important}
  .wall{position:relative;height:196px;overflow:hidden;background:radial-gradient(circle at 50% 45%,#262a35,#14161c 75%);color:#fff;isolation:isolate}
  svg{position:absolute;left:50%;top:56%;width:min(86%,400px);height:62%;transform:translate(-50%,-50%);overflow:visible} polygon{stroke-width:5;stroke-linejoin:round}
  .tall{height:272px} .tall svg{top:58%;width:auto;height:70%;max-width:80%}
  .halo{filter:blur(20px);opacity:0;transition:opacity 1.2s} .on .halo{opacity:var(--halo);animation:halo 6s ease-in-out infinite alternate} @keyframes halo{to{opacity:calc(var(--halo)*.65)}}
  .panel{fill:#343946;stroke:#3f4553;transition:fill 1s,stroke 1s,opacity .6s} .on .panel{opacity:var(--lit);fill:var(--p);stroke:var(--p);animation:flow var(--time) ease-in-out infinite;animation-delay:var(--d)} .on.solid .panel{animation:shimmer 7s ease-in-out infinite;animation-delay:var(--d)} @keyframes shimmer{50%{filter:brightness(.82)}}
  .shine{fill:url(#sh);pointer-events:none;opacity:.35} .on .shine{opacity:1}
  .bar1{position:absolute;left:16px;right:14px;top:14px;display:flex;align-items:flex-start;justify-content:space-between;gap:10px} .bar1 .name{margin-top:7px;font-size:16px;font-weight:600;text-shadow:0 1px 4px rgba(0,0,0,.6)}
  .pill{background:rgba(255,255,255,.16)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  button{all:unset;cursor:pointer;box-sizing:border-box;-webkit-tap-highlight-color:transparent} button:focus-visible{outline:2px solid #64b5f6;outline-offset:2px} button[disabled]{opacity:.35;pointer-events:none}
  .pow{flex:none;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.16)} .on .pow{background:#fff;color:#1b1e26} .pow ha-icon{color:inherit!important}
  .body{padding:12px 20px 0} .lum{display:flex;align-items:center;gap:12px;--mdc-icon-size:20px} .lum b{min-width:46px;text-align:right;font-size:15px} .off .lum{opacity:.55} .lost .lum{opacity:.35;pointer-events:none}
  .fx2{display:flex;gap:8px;overflow-x:auto;margin:10px -20px 0;padding:3px 20px 6px;scrollbar-width:none;overscroll-behavior-x:contain} .fx2::-webkit-scrollbar{display:none}
  .fx2 button{flex:none;width:92px;text-align:center;font-size:11.5px} .fx2 i{display:block;height:40px;border-radius:12px;margin-bottom:4px;background:var(--g);box-shadow:inset 0 0 0 1px rgba(127,127,127,.25)} .fx2 span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.8} .fx2 .sel i{box-shadow:0 0 0 2px var(--card-background-color,#fff),0 0 0 4px #42a5f5} .fx2 .sel span{opacity:1;font-weight:700}
  .sw{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:8px} .sw button{height:30px;border-radius:10px;background:rgb(var(--s));box-shadow:inset 0 0 0 1px rgba(127,127,127,.35)}
  :host{display:block;container-type:inline-size}
  @container (min-width:500px){ha-card{display:grid;grid-template-columns:1.15fr 1fr;padding:0!important} .wall,.tall{height:auto;min-height:253px} .body{min-width:0;align-self:center;padding:14px 20px} .sw{margin-top:12px}}
  @media (prefers-reduced-motion:reduce){.panel,.halo{animation:none!important}}`;
  var FAVORITES = ["Northern Lights", "Sundown", "Ocean", "Cotton Candy", "Nightclub", "Relaxing Rhythmic Fire", "Jungle", "Prism"];

  class NanoleafCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((e) => e.startsWith("light.")) || "" };
    }
    parse(config) {
      return super.parse({ layout: DEFAULT_LAYOUT, favorites: FAVORITES, ...config });
    }
    getCardSize() {
      return 6;
    }
    forget() {
      this._drag = false;
    }
    build() {
      const t = this.i.t, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q), g = panelShapes(c.layout);
      const tri = (cls) => g.panels.map((p, i) => `<polygon class="${cls}" data-i="${i}" points="${p.points}" style="--d:${-p.at * 8}s"></polygon>`).join("");
      root.innerHTML = `<style>${STYLE}${RANGE_STYLE}${NANO_STYLE}</style><style class="kf"></style><ha-card><div class="wall${g.h > g.w * 0.7 ? " tall" : ""}"><svg viewBox="0 0 ${g.w} ${g.h}" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs><g class="halo">${tri("h")}</g>${tri("panel")}${tri("shine")}</svg>
      <div class="bar1"><div style="min-width:0"><div class="pill"></div><div class="name">${esc(c.name ?? "Nanoleaf")}</div></div><button class="pow" aria-label="${t("toggle")}"><ha-icon icon="mdi:power"></ha-icon></button></div></div>
      <div class="body"><div class="lum"><ha-icon icon="mdi:brightness-6"></ha-icon><input type="range" min="1" max="100" step="1" aria-label="${t("brightness")}"><b></b></div><div class="fx2"></div><div class="sw">${SWATCHES.map(([n, col], i) => `<button data-i="${i}" title="${t(n)}" aria-label="${t(n)}" style="--s:${col}"></button>`).join("")}</div></div></ha-card>`;
      $(".wall").onclick = () => this.more(c.entity);
      $("ha-card").style.cursor = "default";
      $(".wall").style.cursor = "pointer";
      $(".pow").onclick = (e) => {
        e.stopPropagation();
        this._call(this._hass.states[c.entity].state === "on" ? "turn_off" : "turn_on");
      };
      $(".sw").onclick = (e) => {
        const b = e.target.closest("button");
        if (b)
          this._call("turn_on", SWATCHES[b.dataset.i][2]);
      };
      $(".fx2").onclick = (e) => {
        const b = e.target.closest("button");
        if (b)
          this._call("turn_on", { effect: b.dataset.fx });
      };
      const range = $("input");
      bindRange(range, {
        preview: (v) => {
          this._drag = true;
          range.style.setProperty("--v", `${v}%`);
          $(".lum b").textContent = `${v} %`;
        },
        commit: (v) => {
          this._drag = false;
          this._call("turn_on", { brightness_pct: v });
          this.render();
        },
        reset: () => {
          this._drag = false;
          this.render();
        }
      });
    }
    _call(service, data) {
      this.call("light", service, data);
    }
    render() {
      if (this._drag)
        return;
      const t = this.i.t, root = this.shadowRoot, $ = (q) => root.querySelector(q), o = this._shown, c = this._config;
      const st = this._hass.states[c.entity], at = st?.attributes || {}, lost = !st || !["on", "off"].includes(st.state), on = st?.state === "on";
      const own = /^\*.*\*$/.test(at.effect || ""), scene = on && at.effect && !own ? at.effect : null, outside = on && own && at.effect !== "*Solid*", plain = on && !scene && !outside;
      const palette = scene ? paletteOf(scene) : outside ? ["#ff8a65", "#ba68c8", "#4fc3f7", "#ffd54f"] : [`rgb(${(at.rgb_color || [255, 214, 150]).join()})`];
      const pct = on ? Math.max(1, Math.round((at.brightness ?? 255) / 2.55)) : 0;
      const key = palette.join();
      if (o.key !== key) {
        const n = palette.length;
        $(".kf").textContent = n > 1 ? `@keyframes flow{${palette.map((p, i) => `${i ? "" : `0%,100%{fill:${p};stroke:${p}}`}${i ? `${Math.round(i / n * 100)}%{fill:${p};stroke:${p}}` : ""}`).join("")}}` : "";
        root.querySelectorAll(".h,.panel").forEach((e) => {
          const p = palette[e.dataset.i % n];
          e.style.setProperty("--p", p);
          if (e.classList.contains("h"))
            e.style.fill = p;
        });
      }
      const cls = `${lost ? "lost" : on ? "on" : "off"}${plain ? " solid" : ""}`, card = $("ha-card");
      if (o.cls !== cls)
        card.className = cls;
      card.style.setProperty("--c", lost ? COLORS.lost : on ? "255,193,7" : COLORS.off);
      card.style.setProperty("--time", `${palette.length * 4}s`);
      card.style.setProperty("--lit", 0.45 + pct * 0.0055);
      card.style.setProperty("--halo", 0.25 + pct * 0.006);
      $(".pill").textContent = lost ? t("offline") : scene ? scene : outside ? t("external") : on ? t("solid") : t("off");
      $(".lum b").textContent = lost ? "–" : `${pct} %`;
      $("input").value = pct;
      $("input").style.setProperty("--v", `${pct}%`);
      const list = (at.effect_list || []).join("|");
      if (list && o.list !== list) {
        const all = at.effect_list.filter((x) => !/^\*.*\*$/.test(x)), order = [...c.favorites.filter((x) => all.includes(x)), ...all.filter((x) => !c.favorites.includes(x))];
        $(".fx2").innerHTML = order.map((x) => `<button data-fx="${esc(x)}" title="${esc(x)}" style="--g:linear-gradient(120deg,${paletteOf(x).join()})"><i></i><span>${esc(x)}</span></button>`).join("");
      }
      root.querySelectorAll(".fx2 button").forEach((b) => b.classList.toggle("sel", b.dataset.fx === scene));
      root.querySelectorAll("button").forEach((b) => {
        b.disabled = lost;
      });
      this._shown = { key, cls, list: list || o.list };
    }
  }

  // src/cards/plant.js
  var DAYS = 14;
  var FRESH = 2 * 3600000;
  var GREEN2 = "67,160,71";
  var AMBER2 = "230,140,0";
  var RED2 = "229,80,40";
  var BLUE2 = "33,150,243";
  var LOST = "158,158,158";
  var KINDS = [["moisture", "moisture"], ["temperature", "temperature"], ["dli", "light"], ["illuminance", "light"], ["conductivity", "food"], ["humidity", "air"]];
  function problemsOf(attributes) {
    const raw = Array.isArray(attributes.problems) ? Object.fromEntries(attributes.problems.map((p) => [p.sensor_type, p.status])) : Object.fromEntries(KINDS.filter(([k]) => k !== "illuminance").map(([k]) => [k, attributes[`${k}_status`]]));
    const out = {};
    for (const [key, kind] of KINDS) {
      const s = String(raw[key] ?? "").toLowerCase();
      if (s === "low" || s === "high")
        out[kind] ??= s;
    }
    return out;
  }
  function soilPath(hours, from, to, top, w, h) {
    const f = (n) => Math.round(n * 10) / 10;
    return hours.filter((x) => typeof x.mean === "number" && x.start >= from).map((x, i) => `${i ? "L" : "M"}${f((x.start - from) / (to - from) * w)},${f(h - Math.min(x.mean, top) / top * h)}`).join("");
  }
  var daysAgo = (ts, now) => {
    const day = (x) => {
      const d = new Date(x);
      return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    };
    return Math.round((day(now) - day(ts)) / DAY);
  };
  var leaf = (x, y, angle, size = 1) => `<path class="leaf" transform="translate(${x} ${y}) rotate(${angle}) scale(${size})" d="M0 0C4-8 13-9 19-4C14 3 6 5 0 0Z"/>`;
  var SHAPES = {
    leafy: `<g class="top-growth"><path class="stem" d="M38 54C37 44 39 34 38 22"/>${leaf(38, 48, -8)}${leaf(38, 46, 188)}${leaf(38, 38, -24, 0.95)}${leaf(38, 36, 204, 0.95)}${leaf(38, 27, -50, 0.8)}${leaf(38, 27, 230, 0.8)}</g><path class="pot" d="M26 53h24l-3 15a3 3 0 0 1-3 2H32a3 3 0 0 1-3-2Z"/><path class="rim" d="M24 51h28v5H24Z"/>`,
    bonsai: `<g class="top-growth"><path class="trunk" d="M35 58C34 50 44 48 41 40C39 35 33 34 34 27"/><path class="trunk thin" d="M41 44C46 42 50 41 54 38M37 34C31 36 27 37 23 36"/><g class="pads"><ellipse cx="35" cy="22" rx="14" ry="7.5"/><ellipse cx="22" cy="35" rx="10" ry="5.5"/><ellipse cx="54" cy="36" rx="11" ry="6"/></g><g class="pads light"><ellipse cx="33" cy="19.5" rx="9" ry="4"/><ellipse cx="20.5" cy="33" rx="6" ry="2.8"/><ellipse cx="52.5" cy="33.5" rx="7" ry="3"/></g></g><path class="pot" d="M20 60h36l-3 7a3 3 0 0 1-3 2H26a3 3 0 0 1-3-2Z"/><path class="rim" d="M18 57h40v4H18Z"/>`
  };
  var PLANT_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px}
  .orb svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible} .leaf{fill:#43a047} .leaf:nth-of-type(even){fill:#66bb6a} .stem{fill:none;stroke:#388e3c;stroke-width:2.5;stroke-linecap:round}
  .trunk{fill:none;stroke:#8d6e63;stroke-width:5;stroke-linecap:round} .trunk.thin{stroke-width:2.8} .pads{fill:#388e3c} .pads.light{fill:#66bb6a} .pot{fill:#c1694f} .rim{fill:#d9826a}
  .top-growth{transform-box:view-box;transform-origin:38px 56px;transition:transform 2s,filter 2s;animation:sway 6s ease-in-out infinite} @keyframes sway{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}
  .dry .top-growth{animation:none;transform:rotate(9deg) scaleY(.86);filter:sepia(.75) saturate(.9) brightness(.95)} .lost .top-growth{animation:none;filter:grayscale(1)} .lost .pot,.lost .rim{filter:grayscale(1)}
  .soil{position:absolute;left:0;right:0;bottom:0;height:var(--level);background:rgba(${BLUE2},.32);border-top:2px solid rgba(${BLUE2},.65);transition:height 1.5s} .lost .soil{display:none}
  .orb.photo{width:96px;height:96px} .photo img{position:absolute;inset:7px;width:82px;height:82px;border-radius:50%;object-fit:cover;transition:filter 2s} .dry .photo img{filter:sepia(.55) saturate(.7)} .lost .photo img{filter:grayscale(1);opacity:.5}
  .orb:not(.photo) img,.orb:not(.photo) .ring,.photo .drawing,.photo .soil{display:none} .on .orb.photo{box-shadow:none}
  .ring{fill:none;stroke-width:4} .ring circle{stroke:rgba(127,127,127,.22)} .ring .level{stroke:rgb(${BLUE2});stroke-linecap:round;stroke-dasharray:var(--dash) 100;transform:rotate(-90deg);transform-origin:50% 50%;transition:stroke-dasharray 1.5s} .lost .ring .level{display:none}
  .sun{position:absolute;top:9px;right:12px;width:12px;height:12px;border-radius:50%;background:#ffc107;opacity:0;transition:opacity 2s} .bright .sun{opacity:1;animation:shine 3s ease-in-out infinite} @keyframes shine{0%,100%{box-shadow:0 0 0 2px rgba(255,193,7,.25)}50%{box-shadow:0 0 0 6px rgba(255,193,7,.25)}}
  .fresh .fx i{top:4px;width:4px;height:8px;border-radius:50% 50% 50% 50%/70% 70% 40% 40%;background:rgb(${BLUE2});animation:drop 1.7s ease-in infinite} @keyframes drop{0%{transform:translateY(-8px);opacity:0}20%{opacity:.95}80%{opacity:.8}100%{transform:translateY(50px);opacity:0}}
  .chart{display:block;width:100%;height:46px;border-radius:7px;background:rgba(127,127,127,.1)} .chart rect{fill:rgba(${GREEN2},.2)} .chart path{fill:none;stroke:rgb(${BLUE2});stroke-width:2;vector-effect:non-scaling-stroke;stroke-linejoin:round}
  .cells .bad b{color:rgb(225,110,0)}
  @media (prefers-reduced-motion:reduce){.top-growth,.sun{animation:none!important}}`;

  class PlantCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((id) => id.startsWith("plant.")) || "" };
    }
    parse(config) {
      if (config.shape !== undefined && !SHAPES[config.shape])
        throw new Error(`shape must be one of ${Object.keys(SHAPES).join(", ")}`);
      return super.parse(config);
    }
    getCardSize() {
      return 4;
    }
    forget() {
      this._info = this._hours = undefined;
    }
    watched() {
      const i = this._info || {};
      return [this._config.entity, i.care?.events?.water, i.care?.next_watering, ...KINDS.map(([k]) => i[k]?.sensor), i.dli_24h?.sensor].filter(Boolean);
    }
    reload(old) {
      const e = this._info?.care?.events?.water;
      return !!(old && e && old[e]?.state !== this._hass.states[e]?.state);
    }
    build() {
      const root = this.shadowRoot;
      root.innerHTML = `<style>${STYLE}${ORB_STYLE}${PLANT_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name"></div><div class="w"><span class="num"></span><small>%</small></div><div class="hum">${this.i.t("soil_moisture")}</div></div><div class="orb"><div class="soil"></div><svg class="drawing" viewBox="0 0 76 76">${SHAPES[this._config.shape] || SHAPES.leafy}</svg><img alt=""><svg class="ring" viewBox="0 0 76 76"><circle cx="38" cy="38" r="35.5"/><circle class="level" cx="38" cy="38" r="35.5" pathLength="100"/></svg><div class="sun"></div><div class="fx"><i></i><i></i><i></i><i></i><i></i></div></div></div>
      <div class="history"></div><div class="cells"></div></ha-card>`;
      root.querySelector("img").onerror = () => root.querySelector(".orb").classList.remove("photo");
      root.querySelector("ha-card").onclick = (e) => this.more(e.target.closest("[data-e]")?.dataset.e || this._config.entity);
    }
    async load() {
      const answer = await this._hass.callWS({ type: "plant/get_info", entity_id: this._config.entity }), info = answer?.result ?? answer, id = info?.moisture?.sensor;
      const hours = id ? (await this._hass.callWS({ type: "recorder/statistics_during_period", start_time: new Date(Date.now() - DAYS * DAY).toISOString(), statistic_ids: [id], period: "hour", types: ["mean"] }))[id] : [];
      return { info, hours: hours || [] };
    }
    loaded(data) {
      this._info = data?.info ?? this._info;
      this._hours = data?.hours ?? this._hours;
    }
    _value(kind) {
      const x = this._info?.[kind];
      return x ? parseFloat(this._hass.states[x.sensor]?.state ?? x.current) : Number.NaN;
    }
    render() {
      const { t, nf } = this.i, S = this._hass.states, st = S[this._config.entity], now = Date.now(), info = this._info || {}, care = info.care;
      const lost = !st || ["unavailable", "unknown"].includes(st.state), bad = lost ? {} : problemsOf(st.attributes), kinds = Object.keys(bad);
      const soil = lost ? Number.NaN : this._value("moisture"), watered = Date.parse(S[care?.events?.water]?.state);
      const [lo, hi] = ["min", "max"].map((k) => parseFloat(info.moisture?.[k]));
      const cls = [lost ? "lost" : "on", bad.moisture === "low" && "dry", !lost && now - watered < FRESH && "fresh", !lost && this._value("illuminance") >= parseFloat(info.illuminance?.min) && "bright"].filter(Boolean).join(" ");
      const text = lost ? t("offline") : kinds.length ? kinds.slice(0, 2).map((k) => t(`plant_${k}_${bad[k]}`)).join(" · ") + (kinds.length > 2 ? ` +${kinds.length - 2}` : "") : st.state === "problem" ? t("plant_check") : t("plant_ok");
      this._paint({
        picture: this._config.picture ?? (this._config.shape ? "" : st?.attributes.entity_picture ?? this._shown?.picture ?? ""),
        cls,
        text,
        color: lost ? LOST : bad.moisture ? RED2 : kinds.length || st.state === "problem" ? AMBER2 : GREEN2,
        name: this._config.name ?? st?.attributes.friendly_name ?? t("plant"),
        num: Number.isNaN(soil) ? "–" : nf(soil, 0),
        level: Math.min(100, Math.max(0, soil || 0)),
        history: lost ? "" : this._history(lo, hi, soil, now),
        cells: lost ? "" : this._light(bad) + this._food(bad) + this._water(watered, now)
      });
    }
    _history(lo, hi, soil, now) {
      const hours = [...this._hours || [], { start: now, mean: Number.isNaN(soil) ? null : soil }], from = now - DAYS * DAY, values = hours.map((x) => x.mean).filter((x) => typeof x === "number");
      if (values.length < 2)
        return "";
      const known = !Number.isNaN(lo) && !Number.isNaN(hi), top = Math.min(100, Math.max(...values, known ? hi : 0) * 1.08) || 1, y = (v) => 46 - Math.min(v, top) / top * 46;
      let ticks = "";
      for (const n of [12, 8, 4]) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - n);
        ticks += `<span style="left:${(d - from) / (now - from) * 100}%">${this.i.date(d)}</span>`;
      }
      return `<div data-e="${esc(this._info.moisture.sensor)}"><div class="top"><span>${this.i.t("last_days", { n: DAYS })}</span><span>${known ? this.i.t("ideal", { min: lo, max: hi }) : ""}</span></div><svg class="chart" viewBox="0 0 300 46" preserveAspectRatio="none">${known ? `<rect x="0" width="300" y="${y(hi)}" height="${y(lo) - y(hi)}"/>` : ""}<path d="${soilPath(hours, from, now, top, 300, 46)}"/></svg><div class="ticks">${ticks}</div></div>`;
    }
    _cell(id, title, value, note, bad) {
      return `<div data-e="${esc(id)}"${bad ? ' class="bad"' : ""}><span>${title}</span><b>${value}</b><span>${note}</span></div>`;
    }
    _reading(title, kind, status, digits, unit) {
      const x = this._info?.[kind], v = this._value(kind), { t, nf } = this.i;
      if (!x)
        return "";
      const limit = parseFloat(status === "low" ? x.min : x.max);
      if (Number.isNaN(v))
        return this._cell(x.sensor, title, "–", t("no_data"));
      if (status && limit > 0)
        return this._cell(x.sensor, title, `${nf(v / limit * 100, 0)} %`, t(status === "low" ? "of_minimum" : "of_maximum"), true);
      return this._cell(x.sensor, title, t("m_fine"), `${nf(v, digits)} ${esc(unit)}`);
    }
    _light(bad) {
      return this._info?.dli_24h ? this._reading(this.i.t("light"), "dli_24h", bad.light, 1, "mol/m²") : this._reading(this.i.t("light"), "illuminance", bad.light, 0, "lx");
    }
    _food(bad) {
      return this._reading(this.i.t("fertilizer"), "conductivity", bad.food, 0, "µS/cm");
    }
    _water(watered, now) {
      const { t, day, date } = this.i, { events, next_watering: id } = this._info?.care || {}, next = this._hass.states[id], due = Date.parse(next?.state);
      if (!events?.water)
        return "";
      if (Number.isNaN(watered))
        return this._cell(events.water, t("watering"), "–", t("no_data"));
      const n = daysAgo(watered, now), when = n < 1 ? t("today") : n === 1 ? t("yesterday") : t("days_ago", { n });
      const sure = next?.attributes.confident && !Number.isNaN(due) && due - now < 6 * DAY;
      return this._cell(events.water, t("watering"), when, sure ? t("next_time", { day: day(new Date(Math.max(due, now)).toISOString(), now).toLowerCase() }) : date(watered));
    }
    _paint(v) {
      const root = this.shadowRoot, card = root.querySelector("ha-card"), old = this._shown || {};
      if (old.cls !== v.cls)
        card.className = v.cls;
      if (old.color !== v.color)
        card.style.setProperty("--c", v.color);
      if (old.level !== v.level) {
        card.style.setProperty("--level", `${v.level}%`);
        card.style.setProperty("--dash", v.level);
      }
      if ((old.picture ?? "") !== v.picture) {
        root.querySelector(".orb").classList.toggle("photo", !!v.picture);
        if (v.picture)
          root.querySelector("img").src = v.picture;
        else
          root.querySelector("img").removeAttribute("src");
      }
      for (const [key, selector] of [["text", ".pill"], ["name", ".name"], ["num", ".num"]])
        if (old[key] !== v[key])
          root.querySelector(selector).textContent = v[key];
      for (const key of ["history", "cells"])
        if (old[key] !== v[key])
          root.querySelector(`.${key}`).innerHTML = v[key];
      this._shown = v;
    }
  }

  // src/cards/presence.js
  var PRESENCE_STYLE = `
  .bar i{background:rgb(171,71,188)!important} .hum{font-size:12px;opacity:.75;margin-top:2px} .state{font-size:1.7em;font-weight:700;line-height:1.3} .off .state{opacity:.45}
  .orb{overflow:visible!important} .orb::after{content:'';position:absolute;inset:0;border-radius:50%;border:2px solid rgb(var(--c));opacity:0;pointer-events:none} .on .orb::after{animation:ring 2.4s ease-out infinite} @keyframes ring{0%{transform:scale(.75);opacity:.8}100%{transform:scale(1.25);opacity:0}}
  @media (prefers-reduced-motion:reduce){.orb::after{animation:none!important}}`;

  class PresenceCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.values(hass.states).find((s) => ["occupancy", "motion", "presence"].includes(s.attributes.device_class))?.entity_id || "" };
    }
    parse(config) {
      return super.parse({ icon: "mdi:motion-sensor", ...config });
    }
    watched() {
      return [this._config.entity, this._config.lux_entity];
    }
    reload(old) {
      const e = this._config.entity;
      return old && old[e]?.state !== this._hass.states[e]?.state;
    }
    getCardSize() {
      return 3;
    }
    forget() {
      this._periods = undefined;
    }
    build() {
      const c = this._config, root = this.shadowRoot;
      this._strip = null;
      root.innerHTML = `<style>${STYLE}${ORB_STYLE}${PRESENCE_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? this.i.t("presence"))}</div><div class="state"></div><div class="hum"></div></div>${orbHtml(esc(c.icon))}</div><div class="strip"></div></ha-card>`;
      root.querySelector("ha-card").onclick = () => this.more(c.entity);
    }
    load() {
      return dayPeriods(this._hass, this._config.entity, "on");
    }
    loaded(periods) {
      this._periods = periods ?? this._periods;
    }
    render() {
      const t = this.i.t, S = this._hass.states, st = S[this._config.entity], now = Date.now(), lost = !st || !["on", "off"].includes(st.state), on = st?.state === "on", lux = parseFloat(S[this._config.lux_entity]?.state), $ = (q) => this.shadowRoot.querySelector(q);
      const since = lost ? 0 : Date.parse(st.last_changed), strip = this.i.strip(clip(this._periods, now), now, this._periods ? t("occupied_for") : null);
      const cls = lost ? "lost" : on ? "on" : "off";
      if ($("ha-card").className !== cls)
        $("ha-card").className = cls;
      $("ha-card").style.setProperty("--c", lost ? COLORS.lost : on ? "171,71,188" : COLORS.off);
      $(".pill").textContent = lost ? t("offline") : `${t("since_when", { time: this.i.when(since, now, true) })} (${this.i.dur(now - since)})`;
      $(".state").textContent = lost ? "–" : on ? t("occupied") : t("empty");
      $(".hum").textContent = Number.isNaN(lux) ? "" : `${t("light")}: ${this.i.nf(lux, 0)} lx`;
      if (this._strip !== strip) {
        this._strip = strip;
        $(".strip").innerHTML = strip;
      }
    }
  }

  // src/cards/printer.js
  var COLOR5 = { printing: "126,87,194", preparing: "255,152,0", paused: "214,140,0", done: "67,160,71", failed: "229,57,53", idle: "158,158,158", lost: "219,68,55" };
  function printerPhase(status) {
    const s = String(status ?? "").toLowerCase();
    if (!s || /^(unavailable|offline|disconnected)$/.test(s))
      return "lost";
    if (/pause|pausing/.test(s))
      return "paused";
    if (/error|fail|stopp|cancel/.test(s))
      return "failed";
    if (/^(print_)?completed?$|finish|success|^done/.test(s))
      return "done";
    if (/^(printing|running|exposing|print_started|printing_recovery|resuming|lifting|dropping)$/.test(s))
      return "printing";
    if (/heat|level|homing|prepar|slicing|load|feeding|check|init|completed|testing|transfer/.test(s))
      return "preparing";
    return "idle";
  }
  var BOAT = '<path d="M11 47c2 9 5 16 9 20h34c5-4 9-12 11-22l-13 3H13Z"/><path d="M27 31h20v18H27Zm5 5v7h10v-7Z" fill-rule="evenodd"/><path d="M24 26h26v5H24Z"/><path d="M38 17h7v9h-7Z"/>';
  var PRINTER_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .hum:empty{display:none} .main>div:first-child{min-width:0} .state{font-size:1.7em;font-weight:700;line-height:1.3} .idle .state{opacity:.45} .bar i{background:rgb(${COLOR5.printing})!important}
  .orb svg{position:absolute;inset:0;width:100%;height:100%} .ghost{fill:rgba(127,127,127,.18)} .solid{fill:rgb(var(--c));clip-path:inset(var(--cut) 0 0 0);transition:clip-path 1.5s} .bed{stroke:rgba(127,127,127,.7);stroke-width:2.5;stroke-linecap:round}
  .head{transform:translateY(var(--at));transition:transform 1.5s} .nozzle{fill:#78808f} .tip{fill:#ffb74d;opacity:0} .printing .tip{opacity:1} .printing .nozzle-x{animation:pass 2.2s ease-in-out infinite} .preparing .nozzle-x{animation:pass 6s ease-in-out infinite} @keyframes pass{0%,100%{transform:translateX(-17px)}50%{transform:translateX(17px)}}
  .orb.empty .solid,.orb.empty .ghost{opacity:.6}
  .cam{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:14px;margin-bottom:12px;background:rgba(127,127,127,.12)} .cam:not([src]){display:none}
  @media (prefers-reduced-motion:reduce){.nozzle-x{animation:none!important}}`;

  class PrinterCard extends LivingCard {
    static getStubConfig(hass) {
      const id = Object.keys(hass.states).find((e) => /^sensor\..*(print_status|print_stage|current_stage)$/.test(e)) || "";
      return { status_entity: id };
    }
    parse(config) {
      if (config.status_entity === undefined)
        throw new Error("status_entity is required");
      return { ...config };
    }
    watched() {
      const c = this._config;
      return [c.status_entity, c.progress_entity, c.remaining_entity, c.nozzle_entity, c.bed_entity, c.layer_entity, c.layers_entity, c.file_entity, c.camera_entity].filter(Boolean);
    }
    reload(old) {
      const e = this._config.status_entity;
      return old && old[e]?.state !== this._hass.states[e]?.state;
    }
    getCardSize() {
      return 4;
    }
    forget() {
      this._periods = undefined;
    }
    build() {
      const c = this._config, root = this.shadowRoot;
      root.innerHTML = `<style>${STYLE}${ORB_STYLE}${PRINTER_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? this.i.t("printer"))}</div><div class="state"></div><div class="hum"></div></div>
      <div class="orb"><svg class="ghost" viewBox="0 0 76 76">${BOAT}</svg><svg class="solid" viewBox="0 0 76 76">${BOAT}</svg><svg viewBox="0 0 76 76"><path class="bed" d="M14 69h48"/><g class="head"><g class="nozzle-x"><path class="nozzle" d="M33-12h10v6l-3 4h-4l-3-4Z"/><circle class="tip" cx="38" cy="-1" r="1.8"/></g></g></svg></div></div>
      <img class="cam" alt=""><div class="strip"></div><div class="cells"></div></ha-card>`;
      root.querySelector("ha-card").onclick = (e) => this.more(e.target.closest("[data-e]")?.dataset.e || (e.target.closest(".cam") ? c.camera_entity : c.status_entity));
      root.querySelector(".cam").onerror = (e) => e.target.removeAttribute("src");
    }
    load() {
      return dayPeriods(this._hass, this._config.status_entity, (s) => ["printing", "preparing", "paused"].includes(printerPhase(s)));
    }
    loaded(periods) {
      this._periods = periods ?? this._periods;
    }
    render() {
      const { t, nf, dur, when, strip } = this.i, c = this._config, S = this._hass.states, now = Date.now(), num = (id) => parseFloat(S[id]?.state), known = (id) => {
        const s = S[id]?.state;
        return s && !["unknown", "unavailable", "none", ""].includes(s) ? s : "";
      };
      const phase = printerPhase(S[c.status_entity]?.state), busy = ["printing", "preparing", "paused"].includes(phase), progress = num(c.progress_entity), p = phase === "done" ? 100 : busy && !Number.isNaN(progress) ? Math.min(100, Math.max(0, progress)) : 0;
      const left = num(c.remaining_entity) * ({ s: 1 / 60, h: 60, d: 1440 }[S[c.remaining_entity]?.attributes.unit_of_measurement] ?? 1), periods = livePeriods(this._periods, busy, Date.parse(S[c.status_entity]?.last_changed), now), last = periods[periods.length - 1];
      const temp = (key, id) => {
        const v = num(id);
        return id && S[id] ? `<div data-e="${esc(id)}"><span>${t(key)}</span><b>${Number.isNaN(v) ? "–" : `${nf(v, 0)} ${esc(S[id].attributes.unit_of_measurement ?? "°C")}`}</b></div>` : "";
      };
      const layer = num(c.layer_entity), layers = num(c.layers_entity);
      const v = {
        phase,
        text: phase === "idle" && last ? `${t("last_used")} ${when(last.b, now)}` : `${t(phase === "lost" ? "offline" : `printer_${phase}`)}${phase === "printing" && left > 0 ? ` · ${t("time_left", { time: dur(left * 60000) })}` : ""}`,
        state: phase === "lost" ? "–" : busy && !Number.isNaN(progress) ? `${nf(p, 0)} %` : t(phase === "idle" ? "printer_ready" : `printer_${phase}`),
        hum: busy || phase === "done" ? known(c.file_entity) : "",
        cut: `${(67 - 50 * (p / 100)) / 76 * 100}%`,
        at: `${phase === "printing" || phase === "paused" ? 67 - 50 * (p / 100) : phase === "preparing" ? 60 : 14}px`,
        cam: busy && S[c.camera_entity]?.attributes.entity_picture ? `${S[c.camera_entity].attributes.entity_picture}&t=${Math.floor(now / 1e4)}` : "",
        strip: strip(periods, now, this._periods ? t("printing_for") : null),
        cells: phase === "lost" ? "" : temp("nozzle", c.nozzle_entity) + temp("bed", c.bed_entity) + (busy && layers > 0 ? `<div data-e="${esc(c.layer_entity)}"><span>${t("layer")}</span><b>${nf(layer || 0, 0)}/${nf(layers, 0)}</b></div>` : "")
      };
      const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q), card = $("ha-card");
      if (old.phase !== phase) {
        card.className = `${phase} ${phase === "lost" ? "lost" : phase === "idle" ? "off" : "on"}`;
        card.style.setProperty("--c", COLOR5[phase]);
      }
      if (old.cut !== v.cut)
        card.style.setProperty("--cut", v.cut);
      if (old.at !== v.at)
        card.style.setProperty("--at", v.at);
      for (const [k, q] of [["text", ".pill"], ["state", ".state"], ["hum", ".hum"]])
        if (old[k] !== v[k])
          $(q).textContent = v[k];
      if (old.cam !== v.cam) {
        if (v.cam)
          $(".cam").src = v.cam;
        else
          $(".cam").removeAttribute("src");
      }
      for (const k of ["strip", "cells"])
        if (old[k] !== v[k])
          $(`.${k}`).innerHTML = v[k];
      this._shown = v;
    }
  }

  // src/cards/purifier.js
  var spinOf = (rpm) => Math.round(Math.min(4, Math.max(0.5, 1200 / Math.max(rpm, 1))) * 100) / 100;
  function activeChip(on, preset, percentage, speeds) {
    if (!on)
      return null;
    if (preset)
      return preset;
    return percentage > 0 ? speeds.reduce((a, b) => Math.abs(b - percentage) < Math.abs(a - percentage) ? b : a) : null;
  }
  var SPEEDS = [25, 50, 75, 100];
  var PURIFIER_STYLE = `
  .orb ha-icon{transition:color .5s} .on .orb ha-icon{animation:turn var(--spin) linear infinite} @keyframes turn{to{transform:rotate(360deg)}}
  .chips{display:grid;grid-template-columns:repeat(6,1fr);gap:6px} button{all:unset;cursor:pointer;min-width:0;height:44px;display:flex;align-items:center;justify-content:center;border-radius:13px;font-size:12.5px;font-weight:600;background:rgba(127,127,127,.12);-webkit-tap-highlight-color:transparent;--mdc-icon-size:21px} button:focus-visible{outline:2px solid rgb(var(--c))} button:active{background:rgba(var(--c),.35)} button.sel{background:rgba(var(--c),.85);color:#fff} button[disabled]{opacity:.35;pointer-events:none}
  .right{display:flex;align-items:center;gap:12px} .pow{width:48px;height:48px;border-radius:50%} .on .pow{background:rgba(var(--c),.85);color:#fff}
  .hum{font-size:12px;opacity:.75;margin-top:2px} .bar i{background:rgb(38,166,154)!important}
  .life{margin-top:12px} .filter{display:flex;justify-content:space-between;font-size:12px;opacity:.85} .fbar{height:6px;border-radius:4px;background:rgba(127,127,127,.18);margin-top:5px;overflow:hidden} .fbar i{display:block;height:100%;border-radius:4px;background:rgb(var(--f))}
  @media (prefers-reduced-motion:reduce){.orb ha-icon{animation:none!important}}`;

  class PurifierCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((e) => e.startsWith("fan.")) || "" };
    }
    parse(config) {
      return super.parse({ auto_preset: "Auto", silent_preset: "Silent", ...config });
    }
    watched() {
      const c = this._config;
      return [c.entity, c.pm_entity, c.rpm_entity, c.filter_entity];
    }
    reload(old) {
      const e = this._config.entity;
      return old && old[e]?.state !== this._hass.states[e]?.state;
    }
    getCardSize() {
      return 5;
    }
    forget() {
      this._periods = undefined;
    }
    build() {
      const t = this.i.t, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
      const chip = (key, label, inner) => `<button data-k="${key}" aria-label="${label}" title="${label}">${inner}</button>`;
      root.innerHTML = `<style>${STYLE}${ORB_STYLE}${PURIFIER_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div>
      <div class="main"><div><div class="name">${esc(c.name ?? t("purifier"))}</div><div class="w"><span class="num"></span><small>µg/m³</small></div><div class="hum"></div></div><div class="right"><button class="pow" aria-label="${t("toggle")}"><ha-icon icon="mdi:power"></ha-icon></button>${orbHtml("mdi:fan")}</div></div>
      <div class="strip"></div><div class="chips">${chip(esc(c.auto_preset), t("auto"), "Auto")}${chip(esc(c.silent_preset), t("silent"), '<ha-icon icon="mdi:weather-night"></ha-icon>')}${SPEEDS.map((n) => chip(n, `${n} %`, `${n}%`)).join("")}</div>
      <div class="life"><div class="filter"><span>${t("filter")}</span><span class="ft"></span></div><div class="fbar"><i></i></div></div></ha-card>`;
      $("ha-card").onclick = () => this.more(c.entity);
      $(".chips").onclick = (e) => {
        e.stopPropagation();
        const k = e.target.closest("button")?.dataset.k;
        if (k)
          this._call("turn_on", Number.isNaN(Number(k)) ? { preset_mode: k } : { percentage: Number(k) });
      };
      $(".pow").onclick = (e) => {
        e.stopPropagation();
        this._call(this._hass.states[c.entity].state === "on" ? "turn_off" : "turn_on");
      };
      $(".life").onclick = (e) => {
        if (c.filter_entity) {
          e.stopPropagation();
          this.more(c.filter_entity);
        }
      };
    }
    _call(service, data) {
      this.call("fan", service, data);
    }
    load() {
      return dayPeriods(this._hass, this._config.entity, "on");
    }
    loaded(periods) {
      this._periods = periods ?? this._periods;
    }
    render() {
      const t = this.i.t, c = this._config, S = this._hass.states, st = S[c.entity], at = st?.attributes || {}, now = Date.now(), val = (e) => parseFloat(S[e]?.state);
      const lost = !st || st.state === "unavailable" || st.state === "unknown", on = !lost && st.state === "on";
      const pm = val(c.pm_entity), rpm = val(c.rpm_entity) || 0, filter = val(c.filter_entity), [label, color] = airQuality(lost ? NaN : pm);
      const mode = t(at.preset_mode === c.auto_preset ? "auto" : at.preset_mode === c.silent_preset ? "silent" : "manual").toLowerCase();
      const v = { cls: lost ? "lost" : on ? "on" : "off", text: lost ? t("offline") : on ? `${t("on")} · ${mode}` : t("off"), num: lost || Number.isNaN(pm) ? "–" : this.i.nf(pm, 0), hum: `${t("air")}: ${t(label).toLowerCase()}${on && rpm ? ` · ${this.i.nf(rpm, 0)} rpm` : ""}`, color: lost ? COLORS.lost : on ? color : COLORS.off, spin: `${spinOf(rpm || 300)}s`, sel: String(activeChip(on, [c.auto_preset, c.silent_preset].includes(at.preset_mode) ? at.preset_mode : null, at.percentage, SPEEDS)), filter: Number.isNaN(filter) ? null : Math.round(filter), strip: this.i.strip(clip(this._periods, now), now, this._periods ? t("on_for") : null) };
      const root = this.shadowRoot, o = this._shown, $ = (q) => root.querySelector(q);
      if (o.cls !== v.cls) {
        $("ha-card").className = v.cls;
        root.querySelectorAll("button").forEach((x) => {
          x.disabled = lost;
        });
      }
      if (o.color !== v.color)
        $("ha-card").style.setProperty("--c", v.color);
      if (o.spin !== v.spin)
        $("ha-card").style.setProperty("--spin", v.spin);
      if (o.text !== v.text)
        $(".pill").textContent = v.text;
      if (o.num !== v.num)
        $(".num").textContent = v.num;
      if (o.hum !== v.hum)
        $(".hum").textContent = v.hum;
      if (o.strip !== v.strip)
        $(".strip").innerHTML = v.strip;
      if (o.sel !== v.sel)
        root.querySelectorAll(".chips button").forEach((x) => x.classList.toggle("sel", x.dataset.k === v.sel));
      if (o.filter !== v.filter) {
        $(".life").style.display = v.filter === null ? "none" : "";
        $(".ft").textContent = v.filter <= 10 ? t("filter_replace", { n: v.filter }) : t("filter_left", { n: v.filter });
        $(".fbar i").style.cssText = `width:${v.filter}%;--f:${v.filter <= 10 ? "229,57,53" : v.filter <= 25 ? "251,140,0" : "67,160,71"}`;
      }
      this._shown = v;
    }
  }

  // src/cards/standing-desk.js
  function deskPosition(cm, min, max) {
    return Math.round((Math.min(max, Math.max(min, cm)) - min) / (max - min) * 100);
  }
  var DESK_STYLE = `
  .pic{position:relative;flex:none;width:126px;height:98px;overflow:hidden} .floor{position:absolute;left:4px;right:4px;bottom:2px;height:3px;border-radius:2px;background:rgba(127,127,127,.4)}
  .leg{position:absolute;bottom:5px;width:7px;height:var(--h);border-radius:2px;transition:height .35s linear;background:linear-gradient(90deg,#8e99a8,#c4ccd6)} .leg::after{content:'';position:absolute;left:-9px;bottom:0;width:25px;height:4px;border-radius:2px;background:#7b8694}
  .table{position:absolute;left:8px;right:8px;bottom:calc(var(--h) + 5px);height:6px;border-radius:3px;background:rgb(var(--c));transition:bottom .35s linear}
  .screen{position:absolute;left:50%;bottom:calc(var(--h) + 17px);width:46px;height:27px;margin-left:-23px;border-radius:4px;box-sizing:border-box;border:3px solid #4a5563;background:linear-gradient(135deg,#7fd3ff,#5a7bff);transition:bottom .35s linear} .stand{position:absolute;left:50%;bottom:calc(var(--h) + 11px);width:16px;height:6px;margin-left:-8px;background:#4a5563;transition:bottom .35s linear}
  .btns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px} .pre{grid-template-columns:1fr 1fr;margin-bottom:12px}
  button{all:unset;cursor:pointer;height:46px;display:flex;align-items:center;justify-content:center;gap:6px;border-radius:14px;font-size:13px;font-weight:600;background:rgba(127,127,127,.12);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:pan-y;-webkit-tap-highlight-color:transparent} button:focus-visible{outline:2px solid rgb(var(--c))} button.sel,button.held{background:rgba(var(--c),.85);color:#fff} button small{font-weight:400;opacity:.8} button[disabled]{opacity:.35;pointer-events:none}
  .lost .pic{filter:grayscale(1);opacity:.45}`;

  class StandingDeskCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((e) => e.startsWith("cover.")) || "", height_entity: "", min_height: 62, max_height: 127 };
    }
    parse(config) {
      if (config.entity === undefined || config.height_entity === undefined || !(config.max_height > config.min_height))
        throw new Error("entity, height_entity, min_height and max_height are required");
      return { presets: [], standing_from: 95, ...config };
    }
    watched() {
      const c = this._config;
      return [c.entity, c.height_entity, c.sitting_entity, c.standing_entity];
    }
    getCardSize() {
      return 5;
    }
    forget() {
      this._release();
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      this._release();
      clearTimeout(this._still);
    }
    build() {
      const t = this.i.t, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
      this._cells = null;
      root.innerHTML = `<style>${STYLE}${DESK_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t("desk"))}</div><div class="w"><span class="num"></span><small>cm</small></div></div><div class="pic"><div class="floor"></div><div class="leg" style="left:28px"></div><div class="leg" style="right:28px"></div><div class="stand"></div><div class="screen"></div><div class="table"></div></div></div>
      <div class="btns"><button data-h="close_cover" aria-label="${t("hold_lower")}"><ha-icon icon="mdi:arrow-down"></ha-icon></button><button class="stop" aria-label="${t("stop")}"><ha-icon icon="mdi:stop"></ha-icon></button><button data-h="open_cover" aria-label="${t("hold_raise")}"><ha-icon icon="mdi:arrow-up"></ha-icon></button></div>
      <div class="btns pre">${c.presets.map((p, i) => `<button data-p="${i}">${esc(p.name)} <small>${this.i.nf(p.height, p.height % 1 ? 1 : 0)}</small></button>`).join("")}</div><div class="cells"></div></ha-card>`;
      $("ha-card").onclick = () => this.more(c.entity);
      root.querySelectorAll(".btns").forEach((x) => {
        x.onclick = (e) => e.stopPropagation();
      });
      $(".stop").onclick = () => this._call("stop_cover");
      root.querySelectorAll("[data-p]").forEach((b) => {
        b.onclick = () => this._call("set_cover_position", { position: deskPosition(c.presets[b.dataset.p].height, c.min_height, c.max_height) });
      });
      root.querySelectorAll("[data-h]").forEach((b) => {
        b.onpointerdown = (e) => {
          if (e.button)
            return;
          this._release();
          b.setPointerCapture(e.pointerId);
          this._hold = setTimeout(() => {
            this._moving = b;
            b.classList.add("held");
            this._call(b.dataset.h);
          }, 250);
        };
        b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => this._release();
        b.oncontextmenu = (e) => e.preventDefault();
      });
    }
    _release() {
      clearTimeout(this._hold);
      if (!this._moving)
        return;
      this._moving.classList.remove("held");
      this._moving = null;
      this._call("stop_cover");
    }
    _call(service, data) {
      this.call("cover", service, data);
    }
    changed(old) {
      const id = this._config.height_entity, from = parseFloat(old[id]?.state), to = parseFloat(this._hass.states[id]?.state);
      if (Number.isNaN(from) || Number.isNaN(to) || from === to)
        return;
      this._dir = to > from ? "going_up" : "going_down";
      clearTimeout(this._still);
      this._still = setTimeout(() => {
        this._dir = null;
        this.render();
      }, 1500);
    }
    render() {
      const t = this.i.t, c = this._config, S = this._hass.states, st = S[c.entity], cm = parseFloat(S[c.height_entity]?.state), lost = !st || st.state === "unavailable" || st.state === "unknown" || Number.isNaN(cm), $ = (q) => this.shadowRoot.querySelector(q);
      const near = c.presets.findIndex((p) => Math.abs(p.height - cm) <= 2), up = cm >= c.standing_from;
      $("ha-card").className = lost ? "lost" : "on";
      $("ha-card").style.setProperty("--c", lost ? COLORS.lost : up ? "0,150,136" : "92,107,192");
      $("ha-card").style.setProperty("--h", `${Math.round(18 + (Math.min(c.max_height, Math.max(c.min_height, cm || c.min_height)) - c.min_height) / (c.max_height - c.min_height) * 34)}px`);
      $(".pill").textContent = lost ? t("offline") : this._dir && t(this._dir) || (up ? t("standing") : t("sitting"));
      $(".num").textContent = Number.isNaN(cm) ? "–" : this.i.nf(cm, 1);
      this.shadowRoot.querySelectorAll("[data-p]").forEach((b, i) => b.classList.toggle("sel", !lost && i === near));
      this.shadowRoot.querySelectorAll("button").forEach((b) => {
        b.disabled = lost;
      });
      const cell = (k, e) => {
        const v = parseFloat(S[e]?.state);
        return e ? `<div><span>${k}</span><b>${Number.isNaN(v) ? "–" : v * 60 < 1 ? "0 min" : this.i.dur(v * 3600000)}</b></div>` : "";
      };
      const cells = cell(t("sitting_today"), c.sitting_entity) + cell(t("standing_today"), c.standing_entity);
      if (this._cells !== cells) {
        this._cells = cells;
        $(".cells").innerHTML = cells;
      }
    }
  }

  // src/cards/vacuum.js
  var COLOR6 = { cleaning: "33,150,243", returning: "0,172,193", paused: "214,140,0", error: "229,57,53", docked: "67,160,71", idle: "158,158,158", lost: "219,68,55" };
  var FINE = new Set(["none", "ok", "off", "unknown", "unavailable", "", "no_error"]);
  var cleanOrder = (segments) => segments.length ? ["send_command", { command: "app_segment_clean", params: [{ segments, repeat: 1 }] }] : ["start", {}];
  var pretty = (s) => {
    const x = String(s).replaceAll("_", " ");
    return x[0].toUpperCase() + x.slice(1);
  };
  var lifeOf = (hours, max) => Math.round(Math.min(100, Math.max(0, hours / max * 100)));
  var ROBOT = '<svg viewBox="0 0 76 76"><g class="robot"><circle class="shell" cx="38" cy="38" r="26"/><path class="bumper" d="M14.5 28A25.5 25.5 0 0 1 61.5 28"/><circle class="turret" cx="38" cy="34" r="8.5"/><circle class="eye" cx="38" cy="34" r="3.5"/><rect class="led" x="35" y="50" width="6" height="3" rx="1.5"/><g class="brush"><path d="M58 20l7-6M58 20l8 3M58 20l1-9"/></g></g></svg>';
  var VACUUM_STYLE = `
  .hum{font-size:12px;opacity:.75;margin-top:2px} .w small{font-weight:600}
  .bot{position:relative;flex:none;width:92px;height:84px} .bot svg{position:absolute;right:0;top:4px;width:80px;height:80px;overflow:visible} .bot::before{content:'';position:absolute;right:20px;top:-2px;width:40px;height:9px;border-radius:4px;background:#78808f;opacity:0;transition:opacity .6s} .docked .bot::before,.returning .bot::before{opacity:1}
  .shell{fill:#f4f5f7;stroke:#aeb4bf;stroke-width:2} .bumper{fill:none;stroke:#8d95a3;stroke-width:3;stroke-linecap:round} .turret{fill:#dfe2e8;stroke:#aeb4bf;stroke-width:1.5} .eye{fill:#59606e} .led{fill:rgb(var(--c))} .brush{stroke:#59606e;stroke-width:1.6;stroke-linecap:round;transform-origin:58px 20px} .robot{transform-origin:38px 38px}
  .cleaning .robot{animation:roam 7s ease-in-out infinite} .cleaning .eye,.cleaning .turret{animation:scan 1.4s ease-in-out infinite alternate} .cleaning .brush{animation:turn .5s linear infinite} .returning .robot{animation:home 2.4s ease-in-out infinite} .error .robot{animation:stuck .5s ease-in-out infinite} .error .led,.charging .led{animation:blink 1.4s ease-in-out infinite} .lost .bot{filter:grayscale(1);opacity:.5}
  @keyframes roam{0%,100%{transform:translate(0,0) rotate(0)}20%{transform:translate(-14px,3px) rotate(-80deg)}45%{transform:translate(-10px,-5px) rotate(-190deg)}70%{transform:translate(4px,-3px) rotate(-300deg)}90%{transform:translate(3px,2px) rotate(-360deg)}100%{transform:translate(0,0) rotate(-360deg)}} @keyframes turn{to{transform:rotate(360deg)}} @keyframes scan{to{opacity:.55}} @keyframes home{0%{transform:translateY(9px)}70%,100%{transform:translateY(0)}} @keyframes stuck{25%{transform:translateX(-2px)}75%{transform:translateX(2px)}} @keyframes blink{50%{opacity:.3}}
  .warn{display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:9px 12px;border-radius:14px;font-size:12.5px;font-weight:600;background:rgba(230,140,0,.16);--mdc-icon-size:19px} .warn ha-icon{color:rgb(230,140,0);flex:none} .warn:empty,.map:not([src]),.rooms:empty,.sets:empty,.parts:empty{display:none}
  .map{display:block;width:100%;max-height:300px;object-fit:contain;border-radius:14px;margin-bottom:10px;background:rgba(127,127,127,.09)}
  .rooms{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px} .rooms button{flex:1 1 auto;min-width:88px;padding:0 8px;height:40px;font-size:12px;gap:5px;--mdc-icon-size:18px} .rooms span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .btns{display:grid;grid-template-columns:1fr 52px 52px;gap:8px} .go{background:rgba(var(--c),.85)!important;color:#fff} .idle .go,.docked .go{background:rgb(33,150,243)!important}
  .sets{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px;margin-top:8px} .sets label{position:relative;display:block;padding:7px 9px;border-radius:12px;background:rgba(127,127,127,.09);cursor:pointer;min-width:0} .sets span{display:block;font-size:11px;opacity:.7} .sets select{display:block;width:100%;height:19px;line-height:19px;border-radius:4px;background:none;font-size:12.5px;text-overflow:ellipsis;white-space:nowrap;overflow:hidden} .sets option{color:#111;background:#fff}
  .parts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;margin-top:12px} .parts div{min-width:0} .parts p{display:flex;justify-content:space-between;gap:6px;margin:0;font-size:12px;white-space:nowrap} .parts p span{overflow:hidden;text-overflow:ellipsis;opacity:.85} .parts .late b{color:rgb(225,110,0)} .life{height:6px;border-radius:4px;background:rgba(127,127,127,.18);margin-top:4px;overflow:hidden} .life i{display:block;height:100%;border-radius:4px}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important}}`;

  class VacuumCard extends LivingCard {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((e) => e.startsWith("vacuum.")) || "" };
    }
    parse(config) {
      for (const key of ["rooms", "parts", "settings", "problems"])
        if (config[key] !== undefined && !Array.isArray(config[key]))
          throw new Error(`${key} must be a list`);
      if ((config.rooms || []).some((r) => !Number.isInteger(r.segment)))
        throw new Error("every room needs a segment number");
      return super.parse({ rooms: [], parts: [], settings: [], problems: [], ...config });
    }
    watched() {
      const c = this._config;
      return [c.entity, c.battery_entity, c.map_entity, c.room_entity, c.area_entity, c.time_entity, c.finished_entity, ...c.problems, ...c.settings.map((x) => x.entity), ...c.parts.map((x) => x.entity)].filter(Boolean);
    }
    getCardSize() {
      return 8;
    }
    forget() {
      this._picked = new Set;
    }
    build() {
      const { t } = this.i, c = this._config, root = this.shadowRoot, $ = (q) => root.querySelector(q);
      root.innerHTML = `<style>${STYLE}${BUTTON_STYLE}${VACUUM_STYLE}</style><ha-card><div class="glow"></div><div class="pill"></div><div class="main"><div><div class="name">${esc(c.name ?? t("vacuum"))}</div><div class="w"><span class="num"></span><small>% ${t("battery")}</small></div><div class="hum"></div></div><div class="bot">${ROBOT}</div></div>
      <div class="warn"></div><img class="map" alt="${t("map")}"><div class="rooms">${c.rooms.map((r) => `<button data-r="${r.segment}" aria-pressed="false">${r.icon ? `<ha-icon icon="${esc(r.icon)}"></ha-icon>` : ""}<span>${esc(r.name)}</span></button>`).join("")}</div>
      <div class="btns"><button class="go"><ha-icon></ha-icon><span></span></button><button data-s="return_to_base" aria-label="${t("go_home")}" title="${t("go_home")}"><ha-icon icon="mdi:home-import-outline"></ha-icon></button><button data-s="locate" aria-label="${t("locate")}" title="${t("locate")}"><ha-icon icon="mdi:map-marker-radius"></ha-icon></button></div>
      <div class="sets"></div><div class="parts"></div></ha-card>`;
      $("ha-card").onclick = (e) => this.more(e.target.closest("[data-e]")?.dataset.e || (e.target.closest(".map") ? c.map_entity : c.entity));
      $(".map").onerror = (e) => e.target.removeAttribute("src");
      $(".rooms").onclick = (e) => {
        e.stopPropagation();
        const r = Number(e.target.closest("button")?.dataset.r);
        if (Number.isNaN(r))
          return;
        if (!this._picked.delete(r))
          this._picked.add(r);
        this.render();
      };
      $(".btns").onclick = (e) => {
        e.stopPropagation();
        const b = e.target.closest("button"), state = this._hass.states[c.entity]?.state;
        if (!b)
          return;
        if (b.dataset.s)
          this.call("vacuum", b.dataset.s);
        else if (["cleaning", "returning"].includes(state))
          this.call("vacuum", "pause");
        else {
          this.call("vacuum", ...cleanOrder(["paused", "error"].includes(state) ? [] : [...this._picked]));
          this._picked.clear();
          this.render();
        }
      };
      $(".sets").onclick = (e) => e.stopPropagation();
      $(".sets").onchange = (e) => {
        const id = e.target.dataset.id, value = e.target.value;
        const sent = id ? this._hass.callService("select", "select_option", { option: value }, { entity_id: id }) : this.call("vacuum", "set_fan_speed", { fan_speed: value });
        sent?.catch?.(() => {
          this._shown.sets = null;
          this.render();
        });
      };
    }
    _option(x) {
      const id = `opt_${x}`, s = this.i.t(id);
      return s === id ? pretty(x) : s;
    }
    _problem(id) {
      const st = this._hass.states[id];
      if (!st || FINE.has(st.state))
        return "";
      if (id.startsWith("binary_sensor."))
        return st.attributes.friendly_name || id;
      const key = `err_${st.state}`, s = this.i.t(key);
      return s === key ? this._hass.formatEntityState?.(st) ?? pretty(st.state) : s;
    }
    render() {
      const { t, nf, when } = this.i, c = this._config, S = this._hass.states, st = S[c.entity], now = Date.now(), num = (id) => parseFloat(S[id]?.state);
      const phase = !st || ["unavailable", "unknown"].includes(st.state) ? "lost" : COLOR6[st.state] ? st.state : "idle", busy = phase === "cleaning" || phase === "returning", ready = phase === "docked" || phase === "idle";
      const battery = c.battery_entity ? num(c.battery_entity) : parseFloat(st?.attributes.battery_level), area = num(c.area_entity), time = num(c.time_entity), ended = Date.parse(S[c.finished_entity]?.state), room = S[c.room_entity]?.state;
      const inside = c.rooms.find((r) => r.room === room)?.name ?? room, work = [area > 0 && `${nf(area, area < 10 ? 1 : 0)} m²`, time > 0 && `${nf(time, 0)} min`].filter(Boolean), charging = phase === "docked" && battery < 100;
      const picked = ready ? c.rooms.filter((r) => this._picked.has(r.segment)) : [], life = (x) => num(x.entity);
      const [icon, label] = busy ? ["mdi:pause", t("pause")] : phase === "paused" || phase === "error" ? ["mdi:play", t("resume")] : ["mdi:play", picked.length === 1 ? t("clean_one", { room: picked[0].name }) : picked.length ? t("clean_rooms", { n: picked.length }) : t("clean_all")];
      const set = (id, name, list, value) => `<label><span>${esc(name)}</span><select data-id="${esc(id)}"${phase === "lost" ? " disabled" : ""}>${list.includes(value) ? "" : '<option value="" selected disabled>–</option>'}${list.map((x) => `<option value="${esc(x)}"${x === value ? " selected" : ""}>${esc(this._option(x))}</option>`).join("")}</select></label>`;
      const speeds = st?.attributes.fan_speed_list || [];
      const v = {
        cls: `${phase} ${phase === "lost" ? "lost" : phase === "idle" ? "off" : "on"}${charging ? " charging" : ""}`,
        text: phase === "cleaning" && inside && !["unknown", "unavailable"].includes(room) ? `${t("vac_cleaning")} · ${inside}` : t(phase === "lost" ? "offline" : charging ? "vac_charging" : `vac_${phase}`),
        num: Number.isNaN(battery) || phase === "lost" ? "–" : nf(battery, 0),
        hum: busy ? work.join(" · ") : [Number.isNaN(ended) ? "" : t("last_clean", { time: when(ended, now) }), ...work].filter(Boolean).join(" · "),
        warn: phase === "lost" ? "" : c.problems.map((id) => [id, this._problem(id)]).filter(([, x]) => x).slice(0, 1).map(([id, x]) => `<ha-icon icon="mdi:alert"></ha-icon><span data-e="${esc(id)}">${esc(x)}</span>`).join(""),
        map: S[c.map_entity]?.attributes.entity_picture ? `${S[c.map_entity].attributes.entity_picture}&state=${encodeURIComponent(S[c.map_entity].state)}` : "",
        icon,
        label,
        picked: picked.map((r) => r.segment).join(),
        sets: (speeds.length ? set("", t("suction"), speeds, st.attributes.fan_speed) : "") + c.settings.filter((x) => S[x.entity]?.attributes.options).map((x) => set(x.entity, x.name ?? S[x.entity].attributes.friendly_name ?? x.entity, S[x.entity].attributes.options, S[x.entity].state)).join(""),
        parts: c.parts.filter((x) => !Number.isNaN(life(x))).map((x) => {
          const h = life(x), p = lifeOf(h, x.max ?? 200);
          return `<div data-e="${esc(x.entity)}"${h <= 0 ? ' class="late"' : ""}><p><span>${esc(x.name)}</span><b>${h > 0 ? `${nf(h, 0)} h` : t(x.clean ? "part_clean" : "part_replace")}</b></p><div class="life"><i style="width:${p}%;background:rgb(${p <= 10 ? "229,57,53" : p <= 25 ? "251,140,0" : "67,160,71"})"></i></div></div>`;
        }).join("")
      };
      const root = this.shadowRoot, old = this._shown, $ = (q) => root.querySelector(q);
      if (old.cls !== v.cls) {
        $("ha-card").className = v.cls;
        $("ha-card").style.setProperty("--c", COLOR6[phase]);
        root.querySelectorAll(".btns button").forEach((b) => {
          b.disabled = phase === "lost";
        });
        root.querySelectorAll(".rooms button").forEach((b) => {
          b.disabled = !ready;
        });
      }
      for (const [k, q] of [["text", ".pill"], ["num", ".num"], ["hum", ".hum"], ["label", ".go span"]])
        if (old[k] !== v[k])
          $(q).textContent = v[k];
      if (old.icon !== v.icon)
        $(".go ha-icon").setAttribute("icon", v.icon);
      if (old.map !== v.map) {
        if (v.map)
          $(".map").src = v.map;
        else
          $(".map").removeAttribute("src");
      }
      if (old.picked !== v.picked)
        root.querySelectorAll(".rooms button").forEach((b) => {
          const on = picked.some((r) => String(r.segment) === b.dataset.r);
          b.classList.toggle("sel", on);
          b.setAttribute("aria-pressed", on);
        });
      for (const k of ["warn", "sets", "parts"])
        if (old[k] !== v[k])
          $(`.${k}`).innerHTML = v[k];
      this._shown = v;
    }
  }

  // src/index.js
  var CARDS = [
    ["living-appliance-card", ApplianceCard, "Living Appliance", "Washer, oven, air fryer or anything behind a smart plug"],
    ["living-heating-card", HeatingCard, "Living Heating", "Thermostat with a 24 h strip of when it was heating"],
    ["living-blind-card", BlindCard, "Living Blind", "A window whose blind follows the real position"],
    ["living-purifier-card", PurifierCard, "Living Air Purifier", "Air quality, fan speed and filter life"],
    ["living-metric-card", MetricCard, "Living Metric", "Temperature, humidity, CO₂ or PM2.5 with a verdict"],
    ["living-presence-card", PresenceCard, "Living Presence", "Whether a room is occupied, and for how long"],
    ["living-battery-card", BatteryCard, "Living Batteries", "Batteries sorted by how soon they need changing"],
    ["living-forecast-card", ForecastCard, "Living Forecast", "Next hours and days with animated icons"],
    ["living-nanoleaf-card", NanoleafCard, "Living Nanoleaf", "Light panels drawn in the shape of your wall"],
    ["living-plant-card", PlantCard, "Living Plant", "What a plant needs: water, light or fertilizer"],
    ["living-car-card", CarCard, "Living Car", "An electric car with its battery, range and week"],
    ["living-car-body-card", CarBodyCard, "Living Car Body", "Doors, windows, tyres and locks of the car"],
    ["living-car-charge-card", CarChargeCard, "Living Car Charge", "Charging, limits and what it costs"],
    ["living-car-climate-card", CarClimateCard, "Living Car Climate", "Temperature and heated seats of the car"],
    ["living-vacuum-card", VacuumCard, "Living Vacuum", "Robot vacuum with its map, rooms and spare parts"],
    ["living-media-card", MediaCard, "Living Media", "Projector, TV or music, with what is playing"],
    ["living-printer-card", PrinterCard, "Living 3D Printer", "The print grows layer by layer"],
    ["living-door-card", DoorCard, "Living Door", "A door or window that opens like the real one"],
    ["living-standing-desk-card", StandingDeskCard, "Living Standing Desk", "Desk that goes up and down with the real one"],
    ["living-dehumidifier-orb", DehumidifierOrb, "Living Dehumidifier Orb", "Animated circle to add to another card"]
  ];
  window.customCards = window.customCards || [];
  for (const [type, element, name, description] of CARDS) {
    if (customElements.get(type))
      continue;
    customElements.define(type, element);
    window.customCards.push({ type, name, description, documentationURL: "https://github.com/crstian19/ha-living-cards" });
  }
})();
