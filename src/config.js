// Non-secret site settings live in site.config.json (committed). No secrets anywhere in this repo.
import { readFileSync } from 'node:fs';
export const config = JSON.parse(readFileSync(new URL('../site.config.json', import.meta.url), 'utf8'));
if (process.env.BASE_PATH !== undefined) config.basePath = process.env.BASE_PATH; // tests
if (process.env.APPS_SCRIPT_URL) config.appsScriptUrl = process.env.APPS_SCRIPT_URL; // local testing only

export const PARTS = [
  { id: 'defence', title: 'Defence', time: '13:00 (doors 12:30)', short: '13:00', where: 'Agnietenkapel, Oudezijds Voorburgwal 229–231' },
  { id: 'reception', title: 'Reception', time: '14:00', short: '14:00', where: 'Borrel right after the ceremony, in the Agnietenkapel' },
  { id: 'dinner', title: 'Dinner', time: '17:00', short: '17:00', where: 'Café Schiller, Rembrandtplein' },
  { id: 'drinks', title: 'Drinks & party', time: '19:00', short: '19:00', where: 'Café Kapitein Zeppos, Gebed Zonder End 5' },
];
