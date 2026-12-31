# Living Cards

Home Assistant dashboard cards that show what your home is doing. The drum fills with water while the washer runs, the blind on screen follows the real one, and the desk goes up when you do.

![Washing machine, light panels and air fryer cards, animated](assets/animation.webp)

- **One file, no dependencies.** No card-mod, no templates.
- **Animations carry meaning.** A card moves when the device does. Everything stops with *reduce motion*.
- **Made for phones.** Scrolling the page over a slider never moves your blinds.
- **Light and dark**, in **English and Spanish**, following your Home Assistant settings.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/home-dark.webp">
  <img alt="A dashboard made with every card" src="assets/home-light.webp">
</picture>

## Cards

| Card | Type | For |
|---|---|---|
| [Appliance](#appliance) | `custom:living-appliance-card` | Washer, oven, air fryer or anything behind a smart plug |
| [Heating](#heating) | `custom:living-heating-card` | Thermostats |
| [Blind](#blind) | `custom:living-blind-card` | Blinds and shutters with a position |
| [Air purifier](#air-purifier) | `custom:living-purifier-card` | Fans with presets, PM2.5 and filter life |
| [Metric](#metric) | `custom:living-metric-card` | Temperature, humidity, CO₂, PM2.5 and people streaming |
| [Presence](#presence) | `custom:living-presence-card` | Occupancy and motion sensors |
| [Batteries](#batteries) | `custom:living-battery-card` | Every battery at home |
| [Forecast](#forecast) | `custom:living-forecast-card` | Weather entities |
| [Plant](#plant) | `custom:living-plant-card` | Houseplants and bonsais with a soil sensor |
| [Robot vacuum](#robot-vacuum) | `custom:living-vacuum-card` | Map, rooms, settings and spare parts |
| [Media](#media) | `custom:living-media-card` | Projectors, TVs and music |
| [3D printer](#3d-printer) | `custom:living-printer-card` | Progress, temperatures and layers |
| [Door](#door) | `custom:living-door-card` | Door and window sensors |
| [Car](#car) | `custom:living-car-card` | Battery, range and last week of an electric car |
| [Car body](#car-body) | `custom:living-car-body-card` | Doors, windows, tyres and locks |
| [Car charge](#car-charge) | `custom:living-car-charge-card` | Charging, limits and what it costs |
| [Car climate](#car-climate) | `custom:living-car-climate-card` | Temperature and heated seats |
| [Nanoleaf](#nanoleaf) | `custom:living-nanoleaf-card` | Triangle light panels |
| [Standing desk](#standing-desk) | `custom:living-standing-desk-card` | Motorised desks |
| [Dehumidifier orb](#dehumidifier-orb) | `custom:living-dehumidifier-orb` | An animated circle for your own card |

## Installation

Needs Home Assistant 2026.5 or newer.

### With your AI agent

This repository has a skill: instructions and tools that teach a coding agent to install the cards for you and adapt them to your home. It works with any agent that supports skills.

**You need**

- [Bun](https://bun.sh) and Git on your computer, and Chrome or Chromium for the previews.
- A [long-lived access token](https://www.home-assistant.io/docs/authentication/#your-account-profile) of an administrator: in Home Assistant, your profile → **Security** → **Long-lived access tokens**.

**1. Install the skill**

```bash
npx skills add crstian19/ha-living-cards -g
```

`-g` installs it for all your projects. Without Node.js, use `bunx` instead of `npx`. If your agent was already open, start a new session.

You can also skip this step and give your agent this link: `https://github.com/crstian19/ha-living-cards/blob/main/skills/living-cards/SKILL.md`

**2. Save the address and the token**

Write them yourself in `~/.living-cards/env`, not in the chat:

```bash
mkdir -p ~/.living-cards && touch ~/.living-cards/env && chmod 600 ~/.living-cards/env
```

```ini
HASS_SERVER=http://homeassistant.local:8123
HASS_TOKEN=your-token
```

**3. Ask for what you want**

- *Install the living cards in my Home Assistant.*
- *Make a card like the washing machine one for my dryer.*
- *Here is a photo of my Nanoleaf panels, draw them like that.*
- *Translate the cards to German.*
- *Undo the last change.*

The agent looks at your devices, proposes the cards that fit and shows you pictures of your own dashboard with them. It should ask you before it saves anything. The preview tool blocks orders to your devices, and every dashboard that gets replaced has a backup first.

**Update or remove the skill**

```bash
npx skills update living-cards -g
npx skills remove living-cards -g
```

This changes the skill only. To update or remove the cards, ask your agent before you remove the skill.

### With the Marketplace

Home Assistant 2026.11 and later:

1. In **Settings → Marketplace**, select **Add from link**.
2. Paste `https://github.com/crstian19/ha-living-cards` and select **Add**. The first time, it asks you to connect a GitHub account.
3. Search for *Living Cards*, install it and reload the browser.

If the cards show *Configuration error* on a new Home Assistant, restart it once. It only serves the folder of the cards if it was there at startup.

### With HACS

Home Assistant 2026.10 and older:

1. In HACS, open **⋮ → Custom repositories**.
2. Add `https://github.com/crstian19/ha-living-cards` with the type **Dashboard**.
3. Search for *Living Cards*, download it and reload the browser.

### By hand

1. Copy [`dist/ha-living-cards.js`](dist/ha-living-cards.js) to `config/www/`.
2. In **Settings → Dashboards → ⋮ → Resources**, add `/local/ha-living-cards.js?v=1` as a **JavaScript module**.
3. Reload the browser. The cards appear in the card picker as *Living …*.

After an update, raise the number after `?v=` so phones do not keep the old file.

The browser console shows the version that is running, such as `Living Cards 0.1.0`. What changed in each one is in the [releases](https://github.com/crstian19/ha-living-cards/releases).

## Options for every card

| Option | Default | Description |
|---|---|---|
| `name` | Depends on the card | Title of the card |
| `language` | Language of the user | `en` or `es` |

`name` does not apply to the forecast, to the orb or to the battery card, which uses `title`.

## Appliance

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/appliance-dark.webp"><img alt="Appliance card: washing, cooking and finished" src="assets/appliance-light.webp"></picture>

Works out cycles from the power history, so any smart plug with power and energy sensors will do. Both need a `state_class` so that Home Assistant keeps their statistics.

```yaml
type: custom:living-appliance-card
name: Washing machine
icon: mdi:washing-machine
power_entity: sensor.washer_power
energy_entity: sensor.washer_energy
effect: wash
running: Washing
finished: Finished
use: wash
uses: washes
tariff:
  price: 0.21
  cheap_price: 0.11
  cheap_from: 0
  cheap_to: 8
```

| Option | Default | Description |
|---|---|---|
| `power_entity` | **Required** | Power sensor, in W |
| `energy_entity` | **Required** | Total energy sensor |
| `effect` | | `wash` (water level, spin and heat), `cook`, `water`, or empty for a gentle shake |
| `threshold` | `5` | Watts from which the appliance counts as running |
| `always_on` | `false` | For devices that never stop: hides the strip and the cycle count |
| `icon` | `mdi:power-plug` | Icon inside the circle |
| `running`, `finished` | *Running*, *Last used* | Texts of the status pill |
| `use`, `uses` | *use*, *uses* | What a cycle is called |
| `tariff` | | `price` per kWh, and optionally `cheap_price` between the hours `cheap_from` and `cheap_to`, which may cross midnight. Without it, costs are hidden |
| `currency` | Currency of the home | ISO code, such as `EUR` |

The `wash` effect heats above 1000 W, spins from 150 W and fills the drum according to how long your cycles usually last.

## Heating

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/heating-dark.webp"><img alt="Heating card" src="assets/heating-light.webp" width="390"></picture>

```yaml
type: custom:living-heating-card
entity: climate.home
action_entity: sensor.boiler
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Climate entity |
| `action_entity` | | Sensor whose state is `heating` while it heats. Adds the 24 h strip |
| `icon` | `mdi:radiator` | Icon inside the circle |

Quick taps on − and + are sent as a single order.

## Blind

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/blind-dark.webp"><img alt="Blind cards at 65 % and 25 %" src="assets/blind-light.webp"></picture>

```yaml
type: custom:living-blind-card
entity: cover.bedroom
name: Bedroom blind
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Cover entity with a position |

The window turns to night with `sun.sun`.

## Air purifier

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/purifier-dark.webp"><img alt="Air purifier card" src="assets/purifier-light.webp" width="390"></picture>

```yaml
type: custom:living-purifier-card
entity: fan.purifier
pm_entity: sensor.purifier_pm25
rpm_entity: sensor.purifier_motor_speed
filter_entity: sensor.purifier_filter_life
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Fan entity |
| `pm_entity` | | PM2.5 sensor. Sets the reading and the colour |
| `rpm_entity` | | Motor speed. The icon turns faster with it |
| `filter_entity` | | Filter life left, in % |
| `auto_preset`, `silent_preset` | `Auto`, `Silent` | Names of those presets in your fan |

## Metric

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/metric-dark.webp"><img alt="Temperature, humidity, CO₂ and particle cards" src="assets/metric-light.webp"></picture>

```yaml
type: custom:living-metric-card
entity: sensor.office_co2
kind: co2
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Sensor with a `state_class`; any sensor for `viewers` |
| `kind` | **Required** | `temperature` (°C or °F), `humidity`, `co2`, `pm25` or `viewers` |
| `icon` | Depends on `kind` | Icon next to the name |

Temperatures in °F are converted before the verdict:

| `kind` | Verdicts |
|---|---|
| `temperature` | Cold < 18 ≤ Cool < 20 ≤ Comfortable < 25 ≤ Warm < 27 ≤ Hot |
| `humidity` | Dry < 30 ≤ Fine ≤ 60 < Humid < 70 ≤ Very humid |
| `co2` | Fresh air < 800 ≤ A bit stuffy < 1200 ≤ Open a window |
| `pm25` | Very good ≤ 5 < Good ≤ 15 < Medium ≤ 50 < Poor ≤ 90 < Very poor ≤ 140 < Extremely poor |
| `viewers` | Nobody watching = 0 < Watching. For Jellyfin or Plex sessions |

## Presence

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/presence-dark.webp"><img alt="Presence card" src="assets/presence-light.webp" width="390"></picture>

```yaml
type: custom:living-presence-card
entity: binary_sensor.office_presence
lux_entity: sensor.office_illuminance
name: Office
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Binary sensor |
| `lux_entity` | | Illuminance sensor |
| `icon` | `mdi:motion-sensor` | Icon inside the circle |

## Batteries

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/battery-dark.webp"><img alt="Battery card" src="assets/battery-light.webp" width="390"></picture>

```yaml
type: custom:living-battery-card
title: Batteries to change
only_below: 30
entities:
  - entity: sensor.door_battery
    name: Front door
    type: CR2032
  - entity: sensor.motion_battery
    name: Hall motion
    type: AAA
```

| Option | Default | Description |
|---|---|---|
| `entities` | **Required** | List of `entity`, `name` and, if you like, the battery `type` to buy |
| `title` | *Batteries* | Title of the card |
| `only_below` | | Shows only the batteries at or below this level |

## Forecast

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/forecast-dark.webp"><img alt="Forecast card" src="assets/forecast-light.webp" width="390"></picture>

```yaml
type: custom:living-forecast-card
entity: weather.home
days: 5
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Weather entity with daily or hourly forecasts |
| `days` | `5` | Days to show |

## Plant

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/plant-dark.webp"><img alt="Plant cards: healthy, thirsty and just watered" src="assets/plant-light.webp"></picture>

Needs the [Plant Monitor](https://github.com/Olen/homeassistant-plant) integration, which knows the ideal range of each species.

```yaml
type: custom:living-plant-card
entity: plant.juniper
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Plant of the integration |
| `picture` | Photo of the plant | Another photo for the circle, such as `/local/juniper.jpg` |
| `shape` | | A drawing instead of the photo: `leafy` or `bonsai` |

- The blue ring is the moisture of the soil; in the drawings it is water. The plant fades when it is thirsty, the sun comes out when it gets enough light, and it rains for two hours after a watering.
- The line shows the last 14 days of moisture over the ideal range, so waterings are the jumps.
- Light is the sum of the last 24 hours. A reading outside its range is shown as a share of the limit: *38 % of the minimum*.
- The next watering appears only when the integration trusts its own forecast.

## Robot vacuum

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/vacuum-dark.webp"><img alt="Robot vacuum cards: at its dock and cleaning" src="assets/vacuum-light.webp"></picture>

```yaml
type: custom:living-vacuum-card
entity: vacuum.robot
battery_entity: sensor.robot_battery
map_entity: image.robot_map
rooms:
  - name: Kitchen
    icon: mdi:fridge
    segment: 5
settings:
  - entity: select.robot_cleaning_mode
    name: Mode
problems:
  - sensor.robot_error
  - sensor.robot_dock_error
parts:
  - entity: sensor.robot_filter_time_left
    name: Filter
    max: 150
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Vacuum entity |
| `battery_entity` | | Battery level, in % |
| `map_entity` | | Image or camera with the map |
| `room_entity` | | Room it is in. Add `room` to an entry of `rooms` to translate its name |
| `area_entity`, `time_entity` | | Area and minutes of the last cleaning |
| `finished_entity` | | When the last cleaning ended |
| `rooms` | | `name`, `segment` and `icon` of each room |
| `settings` | | Select entities, such as the mode or the water |
| `problems` | | Error entities. The first one with a problem is shown |
| `parts` | | Hours left of each part, with its whole life in `max` (`200`). `clean: true` for parts that are cleaned, not replaced |

- Pick one or more rooms and then press the blue button. A single tap never sends the robot away.
- `rooms` uses the `app_segment_clean` command of Roborock and Xiaomi robots. Leave it out with other brands.

## Media

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/media-dark.webp"><img alt="Media cards: a projector playing, music and a projector that is off" src="assets/media-light.webp"></picture>

```yaml
type: custom:living-media-card
entity: media_player.projector
kind: projector
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Media player |
| `kind` | `tv` for TVs, `music` for the rest | `projector`, `tv` or `music` |

- Only the buttons that the player supports at that moment are shown.
- A projector or a TV that leaves the network counts as off, not as a fault.
- The strip shows when it was on; for music, when it was playing.

## 3D printer

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/printer-dark.webp"><img alt="3D printer cards: printing and ready" src="assets/printer-light.webp"></picture>

```yaml
type: custom:living-printer-card
status_entity: sensor.printer_print_status
progress_entity: sensor.printer_progress
remaining_entity: sensor.printer_remaining_time
nozzle_entity: sensor.printer_nozzle_temperature
bed_entity: sensor.printer_bed_temperature
```

| Option | Default | Description |
|---|---|---|
| `status_entity` | **Required** | Print status. Knows the names used by Elegoo, Bambu Lab, OctoPrint and Moonraker |
| `progress_entity` | | Progress, in % |
| `remaining_entity` | | Time left, in seconds, minutes, hours or days |
| `nozzle_entity`, `bed_entity` | | Temperatures |
| `layer_entity`, `layers_entity` | | Current layer and total |
| `file_entity` | | Name of the file |
| `camera_entity` | | Camera, shown only while it prints |

The boat grows with the progress and the nozzle moves only while it prints.

## Door

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/door-dark.webp"><img alt="Door cards: a closed door and an open window" src="assets/door-light.webp"></picture>

```yaml
type: custom:living-door-card
entity: binary_sensor.front_door
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Binary sensor |
| `kind` | From its device class | `door` or `window` |

## Car

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/car-dark.webp"><img alt="Car cards: parked, charging and offline" src="assets/car-light.webp"></picture>

Four cards for an electric car. They work with any integration, because every reading is an option. While the car sleeps or has no network they keep showing the last values, with their date.

```yaml
type: custom:living-car-card
entity: sensor.car_battery_level
name: My car
picture: /local/my-car-side.webp
range_entity: sensor.car_range
status_entity: sensor.car_state
odometer_entity: sensor.car_odometer
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Battery level in % |
| `picture` | | Photo of your car from the side, looking left, better without background |
| `icon` | `mdi:car-electric` | Shown when there is no photo |
| `status_entity` | | `online`, `driving`, `charging`, `asleep`, `offline`... |
| `since_entity` | When the status changed | Time of the last status change, for the date of old data |
| `range_entity`, `odometer_entity`, `speed_entity` | | In any unit |
| `power_entity`, `time_entity` | | Charging power, and time to finish |
| `limit_entity` | | Charge limit in %, a mark on the bar |
| `updated_entity` | | Time of the last reading, for cars without a status |
| `driving_entity` | | Binary sensor that is on while driving, for cars without a status |
| `extra` | | More readings at the bottom, each with `entity` and `name` |
| `location_entity` | | Text under the battery: a sensor or a device tracker |
| `version_entity`, `update_entity` | | Software version, and whether there is a new one |

## Car body

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/car-details-dark.webp"><img alt="Cards for the body, the charge and the climate of a car" src="assets/car-details-light.webp"></picture>

```yaml
type: custom:living-car-body-card
picture: /local/my-car-rear.webp
doors_entity: binary_sensor.car_doors
windows_entity: binary_sensor.car_windows
trunk_entity: binary_sensor.car_trunk
tyres:
  - sensor.car_tyre_front_left
  - sensor.car_tyre_front_right
  - sensor.car_tyre_rear_left
  - sensor.car_tyre_rear_right
lock_entity: lock.car
actions:
  - name: Lock
    icon: mdi:lock
    action: lock.lock
    entity: lock.car
  - name: Open boot
    icon: mdi:car-back
    action: cover.open_cover
    entity: cover.car_trunk
```

| Option | Default | Description |
|---|---|---|
| `doors_entity`, `windows_entity`, `trunk_entity`, `frunk_entity` | | Binary sensors or covers |
| `doors`, `windows` | | Up to four entities, if your car tells them apart |
| `tyres` | | Pressures: front left, front right, rear left, rear right |
| `tyre_range` | 2.5 to 3.3 bar | `[lowest, highest]` good pressure, in the unit of the sensors |
| `lock_entity`, `sentry_entity` | | Lock, and guard mode |
| `picture`, `status_entity`, `since_entity`, `updated_entity` | | As in the car card |
| `actions` | | Buttons, see below |

**Buttons of the car always ask first.** One tap turns the button into a question and only a second tap sends the order. The question goes away after five seconds. The sliders, the temperature and the seats work the same way: moving them proposes a value, and a button sends it.

Each action has `name`, `icon`, `action` (such as `cover.open_cover`), `entity` and, if the service needs it, `data`. The three cards below the photo accept them.

## Car charge

```yaml
type: custom:living-car-charge-card
battery_entity: sensor.car_battery_level
charging_entity: sensor.car_charging
power_entity: sensor.car_charger_power
limit_entity: number.car_charge_limit
currency: EUR
meters:
  - entity: sensor.car_energy_night
    name: Night
    price: 0.09
  - entity: sensor.car_energy_day
    name: Day
    price: 0.17
```

| Option | Default | Description |
|---|---|---|
| `battery_entity` | **Required** | Battery level in % |
| `charging_entity`, `power_entity`, `plugged_entity`, `time_entity` | | What the charge is doing. `charging_entity` can be a text sensor or a binary sensor |
| `limit_entity`, `fast_limit_entity`, `current_entity` | | `number` entities for the charge limits and the current |
| `limit_sensor`, `fast_limit_sensor`, `current_sensor` | | Sensors with the last value, for when the car sleeps |
| `schedule_entity`, `schedule_name`, `schedule_hint` | | A switch or helper for scheduled charging |
| `meters` | | Energy meters that never go back to zero, each with `name` and `price` per kWh |
| `currency` | The one of Home Assistant | Such as `EUR` |
| `status_entity`, `since_entity`, `actions` | | As in the other car cards |

## Car climate

```yaml
type: custom:living-car-climate-card
entity: climate.car
outside_entity: sensor.car_outside_temperature
settings:
  - entity: select.car_seat_left
    name: Left seat
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Climate entity of the car |
| `inside_entity`, `outside_entity` | | Temperature sensors, for when the car sleeps |
| `running_entity` | | Binary sensor that says whether the climate is on |
| `settings` | | `select` entities for heated seats and steering wheel. Any other entity is only shown |
| `status_entity`, `since_entity`, `updated_entity`, `actions` | | As in the other car cards |

## Nanoleaf

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/nanoleaf-dark.webp"><img alt="Nanoleaf cards with two scenes and off" src="assets/nanoleaf-light.webp"></picture>

```yaml
type: custom:living-nanoleaf-card
entity: light.panels
favorites: [Northern Lights, Sundown, Ocean]
layout:
  - [2, 0, true]
  - [2, 1, false]
  - [1, 1, true]
  - [1, 2, false]
  - [4.5, 0.5, false]
  - [3.5, 0.5, true]
  - [3.5, 1.5, false]
  - [2.5, 1.5, true]
  - [2.5, 2.5, false]
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Light entity |
| `layout` | A hexagon | The panels on your wall, see below |
| `favorites` | Some built-in scenes | Scenes to list first |

Each panel in `layout` is `[column, row, points_up]`. One column is half the side of a triangle and one row is its height, so neighbours in a row are one column apart and point in opposite directions. Halves are allowed for strips that are shifted, like the ones in the picture. Without the third value, a panel points up when column + row is even.

The colours of the built-in scenes are close to the real ones, not exact. Other scenes get a palette of their own.

## Standing desk

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/standing-desk-dark.webp"><img alt="Standing desk card, standing and sitting" src="assets/standing-desk-light.webp"></picture>

```yaml
type: custom:living-standing-desk-card
entity: cover.desk
height_entity: sensor.desk_height
min_height: 62
max_height: 127
presets:
  - name: Sit
    height: 72.5
  - name: Stand
    height: 113
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Cover entity with a position |
| `height_entity` | **Required** | Height sensor, in cm |
| `min_height`, `max_height` | **Required** | Heights at 0 % and 100 %. Presets depend on them, so measure your desk |
| `presets` | | Up to two buttons per row, with `name` and `height` |
| `standing_from` | `95` | Height from which it counts as standing |
| `sitting_entity`, `standing_entity` | | Sensors with the hours of today |

The arrows move the desk only while you hold them. A preset moves it with one tap, so check that nothing is in the way.

## Dehumidifier orb

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/dehumidifier-orb-dark.webp"><img alt="Orb while drying, drying clothes, idle and with a full tank" src="assets/dehumidifier-orb-light.webp" width="460"></picture>

Only the circle, to place inside another card. The water level is the humidity of the room.

```yaml
type: custom:living-dehumidifier-orb
entity: humidifier.living_room
power_entity: sensor.dehumidifier_power
tank_entity: binary_sensor.dehumidifier_tank_full
clothes_entity: input_boolean.drying_clothes
```

| Option | Default | Description |
|---|---|---|
| `entity` | **Required** | Humidifier entity |
| `power_entity` | | Power sensor, to tell drying from idling |
| `threshold` | `100` | Watts from which it is drying |
| `tank_entity` | | On when the tank is full |
| `clothes_entity` | | On while drying clothes |
| `icon` | `mdi:air-humidifier` | Icon inside the circle |

## Development

Needs [Bun](https://bun.sh) 1.5 or newer: the linter is `bun lint`.

```bash
bun install
bunx lefthook install
bun run demo          # a made-up home on http://127.0.0.1:4173
bun run check         # lint, unit tests, build and browser tests
bun run screenshots   # renders assets/ again, needs ffmpeg
```

Run `bun run build` before a commit: `dist/` is part of the repository because Home Assistant loads it from there. The demo takes `?theme=dark`, `?lang=es`, `?night` and `?only=washer,blind`.

To add a language, copy the `en` block in [`src/i18n.js`](src/i18n.js). A test checks that nothing is missing.

Versions follow the [commit messages](https://www.conventionalcommits.org): `feat` raises the minor and `fix` the patch. Every push to `main` updates a pull request with the next version and its notes, and merging it publishes the release. Do not edit the version or `CHANGELOG.md` by hand.

## Credits

The look was inspired by [HA Animated Cards](https://github.com/Anashost/HA-Animated-cards) by Anashost. The code here was written from scratch. Icons are from [Material Design Icons](https://pictogrammers.com/library/mdi/).

## License

[MIT](LICENSE)
