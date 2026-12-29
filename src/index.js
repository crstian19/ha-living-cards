import { ApplianceCard } from './cards/appliance.js';
import { BatteryCard } from './cards/battery.js';
import { BlindCard } from './cards/blind.js';
import { DehumidifierOrb } from './cards/dehumidifier-orb.js';
import { ForecastCard } from './cards/forecast.js';
import { HeatingCard } from './cards/heating.js';
import { MetricCard } from './cards/metric.js';
import { NanoleafCard } from './cards/nanoleaf.js';
import { PlantCard } from './cards/plant.js';
import { PresenceCard } from './cards/presence.js';
import { PurifierCard } from './cards/purifier.js';
import { StandingDeskCard } from './cards/standing-desk.js';

const CARDS = [
  ['living-appliance-card', ApplianceCard, 'Living Appliance', 'Washer, oven, air fryer or anything behind a smart plug'],
  ['living-heating-card', HeatingCard, 'Living Heating', 'Thermostat with a 24 h strip of when it was heating'],
  ['living-blind-card', BlindCard, 'Living Blind', 'A window whose blind follows the real position'],
  ['living-purifier-card', PurifierCard, 'Living Air Purifier', 'Air quality, fan speed and filter life'],
  ['living-metric-card', MetricCard, 'Living Metric', 'Temperature, humidity, CO₂ or PM2.5 with a verdict'],
  ['living-presence-card', PresenceCard, 'Living Presence', 'Whether a room is occupied, and for how long'],
  ['living-battery-card', BatteryCard, 'Living Batteries', 'Batteries sorted by how soon they need changing'],
  ['living-forecast-card', ForecastCard, 'Living Forecast', 'Next hours and days with animated icons'],
  ['living-nanoleaf-card', NanoleafCard, 'Living Nanoleaf', 'Light panels drawn in the shape of your wall'],
  ['living-plant-card', PlantCard, 'Living Plant', 'What a plant needs: water, light or fertilizer'],
  ['living-standing-desk-card', StandingDeskCard, 'Living Standing Desk', 'Desk that goes up and down with the real one'],
  ['living-dehumidifier-orb', DehumidifierOrb, 'Living Dehumidifier Orb', 'Animated circle to add to another card'],
];

window.customCards = window.customCards || [];
for (const [type, element, name, description] of CARDS) {
  if (customElements.get(type)) continue;
  customElements.define(type, element);
  window.customCards.push({ type, name, description, documentationURL: 'https://github.com/crstian19/ha-living-cards' });
}
