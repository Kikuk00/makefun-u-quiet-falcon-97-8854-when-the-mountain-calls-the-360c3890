// Gear: what the pass holds, what each piece opens, and what carrying it costs or
// saves. Gear is the game's memory: a rope found in region 2 is what lets you cross
// the chasm in region 5, and a lantern found late is a lantern found too late.

import { GEAR, GEAR_COUNTS } from './config.js';

/** A fresh, empty pack: what the climber starts with. */
export function emptyPack() {
  return { rope: 0, lantern: 0, crampons: 0, ward: 0, bait: 1, rations: 2 };
}

/** Total pieces scattered across the pass, by the config's counts. */
export function totalGearPieces() {
  let total = 0;
  for (const key of Object.keys(GEAR_COUNTS)) total += GEAR_COUNTS[key];
  return total;
}

/** The gear def for a map glyph (R, L, C, W, B, F), or null for other tiles. */
export function gearForGlyph(glyph) {
  for (const key of Object.keys(GEAR)) {
    if (GEAR[key].glyph === glyph) return GEAR[key];
  }
  return null;
}

/** Does the pack hold at least one of `key`? */
export function hasGear(pack, key) {
  return (pack[key] || 0) > 0;
}

/** Spend one of `key` from the pack; returns false when the pack has none. */
export function spendGear(pack, key) {
  if (!hasGear(pack, key)) return false;
  pack[key] -= 1;
  return true;
}

/** Add `count` of `key` to the pack (one by default). */
export function addGear(pack, key, count) {
  pack[key] = (pack[key] || 0) + (count === undefined ? 1 : count);
}

/** A one-line summary of the pack for the HUD, e.g. "Rope x1 · Lantern x1 · Bait x2". */
export function packSummary(pack) {
  const parts = [];
  for (const key of ['rope', 'lantern', 'crampons', 'ward', 'bait', 'rations']) {
    if (pack[key] > 0) parts.push(`${GEAR[key].name} x${pack[key]}`);
  }
  return parts.length > 0 ? parts.join(' · ') : 'empty hands';
}

/** Which gate a piece of gear opens, if any: rope opens the chasm, and so on. */
export function gateForGear(key) {
  return GEAR[key] ? GEAR[key].gate : null;
}

/** The full gear list, in display order, for the side panel. */
export function gearList() {
  return ['rope', 'lantern', 'crampons', 'ward', 'bait', 'rations'].map((key) => GEAR[key]);
}
