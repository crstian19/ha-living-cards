import { ApplianceCard } from './cards/appliance.js';
import { BatteryCard } from './cards/battery.js';
import { BlindCard } from './cards/blind.js';
import { DehumidifierOrb } from './cards/dehumidifier-orb.js';
import { CarCard } from './cards/car.js';
import { CarBodyCard } from './cards/car-body.js';
import { CarChargeCard } from './cards/car-charge.js';
import { CarClimateCard } from './cards/car-climate.js';
import { DoorCard } from './cards/door.js';
import { ForecastCard } from './cards/forecast.js';
import { HeatingCard } from './cards/heating.js';
import { MediaCard } from './cards/media.js';
import { MetricCard } from './cards/metric.js';
import { NanoleafCard } from './cards/nanoleaf.js';
import { PlantCard } from './cards/plant.js';
import { PresenceCard } from './cards/presence.js';
import { PrinterCard } from './cards/printer.js';
import { PurifierCard } from './cards/purifier.js';
import { StandingDeskCard } from './cards/standing-desk.js';
import { VacuumCard } from './cards/vacuum.js';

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
  ['living-car-card', CarCard, 'Living Car', 'An electric car with its battery, range and week'],
  ['living-car-body-card', CarBodyCard, 'Living Car Body', 'Doors, windows, tyres and locks of the car'],
  ['living-car-charge-card', CarChargeCard, 'Living Car Charge', 'Charging, limits and what it costs'],
  ['living-car-climate-card', CarClimateCard, 'Living Car Climate', 'Temperature and heated seats of the car'],
  ['living-vacuum-card', VacuumCard, 'Living Vacuum', 'Robot vacuum with its map, rooms and spare parts'],
  ['living-media-card', MediaCard, 'Living Media', 'Projector, TV or music, with what is playing'],
  ['living-printer-card', PrinterCard, 'Living 3D Printer', 'The print grows layer by layer'],
  ['living-door-card', DoorCard, 'Living Door', 'A door or window that opens like the real one'],
  ['living-standing-desk-card', StandingDeskCard, 'Living Standing Desk', 'Desk that goes up and down with the real one'],
  ['living-dehumidifier-orb', DehumidifierOrb, 'Living Dehumidifier Orb', 'Animated circle to add to another card'],
];

window.customCards = window.customCards || [];
for (const [type, element, name, description] of CARDS) {
  if (customElements.get(type)) continue;
  customElements.define(type, element);
  window.customCards.push({ type, name, description, documentationURL: 'https://github.com/crstian19/ha-living-cards' });
}
