// Every tuning number, name and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. The pass is nine regions in a chain; the player climbs region 1 to 9,
// settles the seed's one quest, then walks back down to the trailhead.

export const FIELD = { width: 1280, height: 720 };

/** The region map: 40 columns by 24 rows, one ASCII cell 20 px square. */
export const GRID = { cols: 40, rows: 24, cell: 20, x: 16, y: 76 };

/** The side panel holding quest, clue, gear and the log. */
export const PANEL = { x: 836, y: 76, width: 428, height: 480 };

export const REGION_COUNT = 9;
export const PLAYER_MAX_HP = 20;
export const START_RATIONS = 2;
export const START_BAIT = 1;

/** The nine regions of the pass, west to east, lowest to highest. */
export const REGION_NAMES = [
  'Trailhead Meadow',
  'Pinewood Steps',
  'The Old Watchtower',
  "Goat's Traverse",
  'Avalanche Gulch',
  'The Storm Shelf',
  'Sunken Bell Shrine',
  'The Ice Wall',
  'The Summit Cairn',
];

/** Short flavour line per region, shown when the player steps in. */
export const REGION_LINES = [
  'Wildflowers underfoot. The mountain waits.',
  'Pines lean away from the wind.',
  'A broken tower watches the trail.',
  'Loose stone. Goats watch from above.',
  'Old snow lies in dirty bands here.',
  'Clouds scrape the shelf. The wind bites.',
  'A bell sleeps under the hill, they say.',
  'Blue ice, sheer as a cut.',
  'The cairn. The wind has the last word.',
];

/** The three quests a seed can set. `target` is the region (0-based) holding it. */
export const QUESTS = [
  {
    id: 'relic',
    name: 'RECOVER THE RELIC',
    verb: 'Recover',
    target: 8,
    targetGlyph: '$',
    targetName: 'the Sunken Bell',
    landmark: 'The Summit Cairn',
    clue: 'The Sunken Bell lies in the cairn at the summit — REGION 9.',
    done: 'The Sunken Bell rings once, clear as spring water.',
  },
  {
    id: 'curse',
    name: 'BREAK THE CURSE',
    verb: 'Break',
    target: 6,
    targetGlyph: '!',
    targetName: 'the Cursed Shrine',
    landmark: 'Sunken Bell Shrine',
    clue: 'The curse is bound to the shrine under the hill — REGION 7.',
    done: 'The shrine sighs. The curse lifts like morning fog.',
  },
  {
    id: 'beast',
    name: 'DRIVE OUT THE BEAST',
    verb: 'Drive out',
    target: 7,
    targetGlyph: '&',
    targetName: 'the Grey Beast',
    landmark: 'The Ice Wall',
    clue: 'The Grey Beast dens behind the ice — REGION 8.',
    done: 'The Grey Beast is gone. The pass is quiet again.',
  },
];

/**
 * Gear. `key` is the inventory key, `glyph` the map tile, `gate` the danger it opens.
 * Rations heal, bait is spent to lure things away.
 */
export const GEAR = {
  rope:     { key: 'rope',     name: 'Rope',     glyph: 'R', gate: 'chasm',  blurb: 'cross the chasm' },
  lantern:  { key: 'lantern',  name: 'Lantern',  glyph: 'L', gate: 'cave',   blurb: 'light the dark cave' },
  crampons: { key: 'crampons', name: 'Crampons', glyph: 'C', gate: 'ice',    blurb: 'climb the ice wall' },
  ward:     { key: 'ward',     name: 'Ward',     glyph: 'W', gate: 'shrine', blurb: 'enter the cursed shrine' },
  bait:     { key: 'bait',     name: 'Bait',     glyph: 'B', gate: null,     blurb: 'lure a beast or a wolf pack' },
  rations:  { key: 'rations',  name: 'Rations',  glyph: 'F', gate: null,     blurb: 'eat to heal 4 HP (press E)' },
};

/** How many of each gear piece the pass holds, seeded across the nine regions. */
export const GEAR_COUNTS = { rope: 3, lantern: 3, crampons: 3, ward: 3, bait: 6, rations: 6 };

/** The four dangers a gate tile can be, and the gear that opens each one. */
export const GATES = {
  chasm:  { glyph: '=', name: 'CHASM',       gear: 'rope',     gearName: 'Rope' },
  cave:   { glyph: 'D', name: 'DARK CAVE',   gear: 'lantern',  gearName: 'Lantern' },
  shrine: { glyph: 'S', name: 'CURSED SHRINE', gear: 'ward',   gearName: 'Ward' },
  ice:    { glyph: 'I', name: 'ICE WALL',    gear: 'Ice Wall', gearName: 'Crampons' },
};

export const PALETTE = {
  backdrop: '#0e1218',
  sky: '#141a24',
  panel: '#1a2230',
  panelEdge: '#3a4a63',
  text: '#ece7d8',
  muted: '#9aa5b5',
  dim: '#6b7686',
  gold: '#f2c94c',
  green: '#7ec98f',
  red: '#e5534b',
  blue: '#6fb3e8',
  orange: '#e8a34c',
  purple: '#b48ce8',
  player: '#ffd94c',
  trail: '#8a94a6',
  rock: '#5a6474',
  pine: '#4e8a5a',
  snow: '#c8d4e0',
  water: '#4f9bb8',
  banner: '#f2c94c',
};

export const FONT = '"IBM Plex Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace';
export const FONT_UI = '"IBM Plex Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace';
