// Renders every picture of the README from the demo page into assets/.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const PORT = '4174', URL = `http://127.0.0.1:${PORT}`, NOW = new Date(Date.UTC(2026, 5, 17, 15, 40));
const HOME = 'washer,heating,temperature.humidity,panels,desk,air_fryer,blind,presence,co2.pm25,purifier,forecast,plant,batteries,vacuum,printer,projector,music,door,car,car_body,car_charge,car_climate';
// [file, scenes, width, columns]
const SHOTS = [
  ['appliance', 'washer,air_fryer,washer_done', 1130, 3], ['heating', 'heating', 390, 1], ['blind', 'blind,blind_low', 760, 2],
  ['purifier', 'purifier', 390, 1], ['metric', 'temperature.humidity,co2.pm25', 760, 2], ['presence', 'presence', 390, 1],
  ['battery', 'batteries', 390, 1], ['forecast', 'forecast', 390, 1], ['plant', 'plant,plant_dry,plant_watered', 1130, 3], ['nanoleaf', 'panels,panels_sundown,panels_off', 1130, 3],
  ['vacuum', 'vacuum,vacuum_cleaning', 760, 2], ['media', 'projector,music,projector_off', 1130, 3], ['printer', 'printer,printer_idle', 760, 2], ['door', 'door,window_open', 760, 2],
  ['car', 'car,car_charging,car_away', 1130, 3], ['car-details', 'car_body,car_charge,car_climate', 1130, 3],
  ['standing-desk', 'desk,desk_sitting', 760, 2], ['dehumidifier-orb', 'orb_dry.orb_clothes.orb_idle.orb_full', 460, 1],
];
const tmp = mkdtempSync(join(tmpdir(), 'living-cards-'));
const FPS = 15, SECONDS = 6;

const server = Bun.spawn(['bun', 'scripts/serve.js'], { env: { ...process.env, PORT }, stdout: 'ignore' });
for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await Bun.sleep(100); } }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function open(theme, query, width, scale = 2) {
  const page = await browser.newPage({ viewport: { width, height: 700 }, deviceScaleFactor: scale, timezoneId: 'Europe/London' });
  await page.clock.setFixedTime(NOW);
  await page.goto(`${URL}/?theme=${theme}&${query}`);
  await page.locator('[data-scene]').first().waitFor();
  await page.waitForTimeout(1500);
  return page;
}
// Freezes every endless animation at the same moment, so pictures are repeatable.
const seek = (page, ms) => page.evaluate((t) => { for (const a of document.getAnimations()) if (a.effect.getTiming().iterations === Infinity) { a.pause(); a.currentTime = t; } }, ms);
const picture = (page, path) => page.locator('#home').screenshot({ path });
function ffmpeg(...args) {
  const run = Bun.spawnSync(['ffmpeg', '-y', '-loglevel', 'error', ...args]);
  if (run.exitCode) throw new Error(run.stderr.toString());
}
async function shoot(page, path) {
  const png = join(tmp, path.replace(/\W/g, '_'));
  await picture(page, `${png}.png`);
  ffmpeg('-i', `${png}.png`, '-c:v', 'libwebp', '-quality', '88', path);
}

try {
  await Promise.all(['light', 'dark'].map(async (theme) => {
    const home = await open(theme, `only=${HOME}`, 1130);
    await seek(home, 2600);
    await shoot(home, `assets/home-${theme}.webp`);
    await home.close();
    for (const [name, scenes, width, cols] of SHOTS) {
      const page = await open(theme, `only=${scenes}&cols=${cols}`, width);
      await seek(page, 2600);
      await shoot(page, `assets/${name}-${theme}.webp`);
      await page.close();
    }
  }));
  const page = await open('dark', 'only=washer,panels,air_fryer&cols=3', 1130, 1);
  for (let i = 0; i < FPS * SECONDS; i++) {
    await seek(page, 2000 + (i * 1000) / FPS);
    await picture(page, join(tmp, `${String(i).padStart(3, '0')}.png`));
  }
  ffmpeg('-framerate', String(FPS), '-i', join(tmp, '%03d.png'), '-c:v', 'libwebp_anim', '-loop', '0', '-quality', '90', 'assets/animation.webp');
} finally {
  await browser.close();
  server.kill();
  rmSync(tmp, { recursive: true });
}
