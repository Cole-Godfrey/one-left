// run this after the sale: node open-door.mjs <client reference id from the stripe payment> [2026-12-31]
// it writes what the buyer chose into door.json, which everyone's game reads
import fs from 'node:fs';
import { unpacked } from './src/plan.js';

const chose = unpacked(process.argv[2] || '');
if (!chose) {
  console.error('that isn’t a reference from the game');
  process.exit(1);
}
const { price, fee } = JSON.parse(fs.readFileSync('door.json', 'utf8'));
const on = process.argv[3] || new Date().toLocaleDateString('sv'); // sweden writes dates as 2026-12-31
fs.writeFileSync('door.json', JSON.stringify({ open: true, ...chose, on, price, fee }, null, 2) + '\n');
console.log(`${chose.name} ${chose.how === 'home' ? 'goes home with' : 'was set free by'} ${chose.by || 'somebody'}. now commit and push door.json`);
