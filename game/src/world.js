// The game's rules and state, with no drawing and no browser in it: the seeded pass
// of nine regions, the @ climber, keyboard turns, gear, gates, encounters, the quest,
// the changed pass on the way back, and death. Every turn is one move or one choice;
// every choice is resolved through the encounter or gate tables, so the same seed
// always plays the same way.

import {
  FIELD, GRID, REGION_COUNT, REGION_NAMES, REGION_LINES, PLAYER_MAX_HP,
  GEAR, GEAR_COUNTS, GATES, START_RATIONS, START_BAIT,
} from './config.js';
import { createRandom, rollInt, rollPick, rollShuffle } from './random.js';
import { questForSeed } from './quest.js';
import { emptyPack, addGear, hasGear, spendGear } from './gear.js';
import { pickEncounterType, BEAST_ENCOUNTER } from './encounter.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_ENCOUNTER = 'encounter';
export const PHASE_GATE = 'gate';
export const PHASE_OVER = 'over';

const WALL = '#';
const FLOOR = '.';
const TRAIL = ':';
const ROCK = '^';
const PINE = 'T';
const SNOW = '*';
const STREAM = '~';
const AVALANCHE = 'X';
const TUNNEL = 'O';
const ENTRY = '<';
const EXIT = '>';

const GATE_TYPES = ['chasm', 'cave', 'shrine', 'ice'];

/** The gate menu for each danger: what crossing it without its gear costs. */
function gateOptions(gateId) {
  if (gateId === 'chasm') {
    return [
      { key: 'gear', label: 'CROSS with Rope', cost: 'needs Rope · free', need: 'rope', apply: (w) => { w.spendTurns(1); return 'Rope across, rope back. The chasm is a doorway now.'; } },
      { key: 'risk', label: 'LEAP across', cost: '50% fall: -4 HP', need: null, apply: (w) => {
        if (w.random() < 0.5) { w.hurt(4, 'the chasm'); return 'You leap — and fall short, catching the far lip (-4 HP).'; }
        return 'You leap the gap and land running.';
      } },
      { key: 'detour', label: 'LONG WAY round', cost: '+4 turns', need: null, apply: (w) => { w.spendTurns(4); return 'You pick down the scree and back up the far side. Slow, but sure.'; } },
    ];
  }
  if (gateId === 'cave') {
    return [
      { key: 'gear', label: 'LIGHT your Lantern', cost: 'needs Lantern · free', need: 'lantern', apply: (w) => { w.spendTurns(1); return 'Lantern light. The cave is only a cave.'; } },
      { key: 'risk', label: 'FEEL through the dark', cost: '-2 HP · +2 turns', need: null, apply: (w) => { w.hurt(2, 'the dark cave'); w.spendTurns(2); return 'You crawl by touch, and the rock takes its toll (-2 HP).'; } },
      { key: 'detour', label: 'GO around the hill', cost: '+3 turns', need: null, apply: (w) => { w.spendTurns(3); return 'Around is longer. Around is also standing here in one piece.'; } },
    ];
  }
  if (gateId === 'shrine') {
    return [
      { key: 'gear', label: 'SHOW your Ward', cost: 'needs Ward · free', need: 'ward', apply: (w) => { w.spendTurns(1); return 'The ward hums. The shrine lets you pass.'; } },
      { key: 'risk', label: 'ENDURE the curse', cost: '-4 HP', need: null, apply: (w) => { w.hurt(4, 'the cursed shrine'); return 'Cold fingers in your chest. You walk on, thinner (-4 HP).'; } },
      { key: 'retreat', label: 'TURN BACK', cost: 'return to the last region', need: null, apply: (w) => { w.retreatRegion(); return 'Some doors are not worth opening yet.'; } },
    ];
  }
  return [
    { key: 'gear', label: 'CLIMB with Crampons', cost: 'needs Crampons · free', need: 'crampons', apply: (w) => { w.spendTurns(1); return 'Crampons bite. The wall is a staircase.'; } },
    { key: 'risk', label: 'CLIMB bare-handed', cost: '-4 HP', need: null, apply: (w) => { w.hurt(4, 'the ice wall'); return 'Your fingers go white, then numb. You haul yourself up (-4 HP).'; } },
    { key: 'detour', label: 'DETOUR round the wall', cost: '+4 turns', need: null, apply: (w) => { w.spendTurns(4); return 'A long traverse under the seracs. Slow, cold, safe.'; } },
  ];
}

/** The shrine where the curse quest is settled: a gate menu of its own. */
function curseOptions() {
  return [
    { key: 'gear', label: 'BREAK it with a Ward', cost: 'needs Ward · the curse ends', need: 'ward', apply: (w) => { w.completeQuest(); return 'The ward flares white. The curse unravels like old rope.'; } },
    { key: 'risk', label: 'BREAK it with your own blood', cost: '-4 HP · the curse ends', need: null, apply: (w) => { w.hurt(4, 'the cursed shrine'); w.completeQuest(); return 'You pay in blood. The shrine accepts it (-4 HP).'; } },
    { key: 'retreat', label: 'TURN BACK', cost: 'return to the last region', need: null, apply: (w) => { w.retreatRegion(); return 'The shrine will wait. The curse will not.'; } },
  ];
}

function inBounds(x, y) {
  return x >= 0 && x < GRID.cols && y >= 0 && y < GRID.rows;
}

export function createWorld(random, seed) {
  const state = {
    seed,
    quest: questForSeed(seed),
    regions: [],
    regionIndex: 0,
    x: 1,
    y: 12,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    turns: 0,
    pack: emptyPack(),
    gearFound: 0,
    regionsVisited: [0],
    phase: PHASE_TITLE,
    encounter: null,
    gate: null,
    lastEncounterTile: null,
    log: [],
    banner: null,
    passChanged: false,
    questDone: false,
    returnTrip: false,
    outcome: null,
    cause: null,
    detourBonus: 0,
    stormed: -1,
    shortcutRegion: -1,
    avalancheRegion: -1,
  };

  /** One line into the log, newest first, kept to six. */
  function log(message) {
    state.log.unshift(message);
    if (state.log.length > 6) state.log.length = 6;
  }

  function tileAt(region, x, y) {
    if (!inBounds(x, y)) return WALL;
    return region.grid[y][x];
  }

  function setTile(region, x, y, glyph) {
    if (inBounds(x, y)) region.grid[y][x] = glyph;
  }

  /** Carve a winding trail from the west entry to the east exit. */
  function carveTrail(region, entryY, exitY) {
    let x = 1;
    let y = entryY;
    setTile(region, 0, entryY, ENTRY);
    setTile(region, GRID.cols - 1, exitY, EXIT);
    while (x < GRID.cols - 1) {
      setTile(region, x, y, TRAIL);
      const roll = random();
      if (roll < 0.62) x += 1;
      else if (roll < 0.81 && y > 1) y -= 1;
      else if (y < GRID.rows - 2) y += 1;
      else x += 1;
    }
    setTile(region, GRID.cols - 2, exitY, TRAIL);
  }

  /** Scatter rocks, pines, snow and streams on the floor that is not trail. */
  function scatter(region, index) {
    for (let y = 1; y < GRID.rows - 1; y += 1) {
      for (let x = 1; x < GRID.cols - 1; x += 1) {
        if (tileAt(region, x, y) !== FLOOR) continue;
        if (random() > 0.09) continue;
        let glyph = ROCK;
        const roll = random();
        if (index < 3) glyph = roll < 0.5 ? PINE : ROCK;
        else if (index < 6) glyph = roll < 0.5 ? ROCK : SNOW;
        else glyph = roll < 0.6 ? SNOW : ROCK;
        if (roll > 0.92) glyph = STREAM;
        setTile(region, x, y, glyph);
      }
    }
  }

  /** All cells holding `glyph`, shuffled by the seeded roll. */
  function cellsWith(region, glyph) {
    const cells = [];
    for (let y = 1; y < GRID.rows - 1; y += 1) {
      for (let x = 1; x < GRID.cols - 1; x += 1) {
        if (region.grid[y][x] === glyph) cells.push({ x, y });
      }
    }
    return rollShuffle(random, cells);
  }

  function buildRegion(index) {
    const grid = [];
    for (let y = 0; y < GRID.rows; y += 1) {
      const row = [];
      for (let x = 0; x < GRID.cols; x += 1) {
        row.push(x === 0 || x === GRID.cols - 1 || y === 0 || y === GRID.rows - 1 ? WALL : FLOOR);
      }
      grid.push(row);
    }
    const region = {
      index,
      name: REGION_NAMES[index],
      line: REGION_LINES[index],
      grid,
      entryY: 2 + rollInt(random, GRID.rows - 4),
      exitY: 2 + rollInt(random, GRID.rows - 4),
      gate: null,
      gatePos: null,
      stormed: false,
      shortcut: null,
    };
    carveTrail(region, region.entryY, region.exitY);
    scatter(region, index);
    return region;
  }

  /** Place one gate on the trail of each region, and the quest target in its region. */
  function placeGates() {
    for (let index = 0; index < REGION_COUNT; index += 1) {
      const region = state.regions[index];
      let gateId = GATE_TYPES[rollInt(random, GATE_TYPES.length)];
      // The quest's own approach is always the gear its story promises.
      if (state.quest.id === 'relic' && index === 7) gateId = 'ice';
      if (state.quest.id === 'curse' && index === 5) gateId = 'shrine';
      if (state.quest.id === 'beast' && index === 6) gateId = 'ice';
      const trail = cellsWith(region, TRAIL).filter((c) => c.x > 10 && c.x < 30);
      const spot = trail[0] || cellsWith(region, TRAIL)[0];
      region.gate = gateId;
      region.gatePos = spot;
      setTile(region, spot.x, spot.y, GATES[gateId].glyph);
    }
    // The quest target waits near the far end of its region.
    const target = state.regions[state.quest.target];
    const trail = cellsWith(target, TRAIL).filter((c) => c.x > 28);
    const spot = trail[0] || cellsWith(target, TRAIL)[0];
    target.targetPos = spot;
    setTile(target, spot.x, spot.y, state.quest.targetGlyph);
  }

  /** Scatter the pass's gear and its twelve ordinary encounters. */
  function placeThings() {
    const gearKeys = [];
    for (const key of Object.keys(GEAR_COUNTS)) {
      for (let n = 0; n < GEAR_COUNTS[key]; n += 1) gearKeys.push(key);
    }
    const shuffledGear = rollShuffle(random, gearKeys);
    let gearIndex = 0;
    for (let index = 0; index < REGION_COUNT; index += 1) {
      const region = state.regions[index];
      const spots = cellsWith(region, TRAIL).concat(cellsWith(region, FLOOR));
      const free = rollShuffle(random, spots);
      let placed = 0;
      while (gearIndex < shuffledGear.length && placed < 3) {
        const cell = free.pop();
        if (!cell) break;
        setTile(region, cell.x, cell.y, GEAR[shuffledGear[gearIndex]].glyph);
        gearIndex += 1;
        placed += 1;
      }
      // One or two ordinary encounters per region: twelve in the whole pass.
      const encounters = index % 3 === 0 ? 2 : 1;
      for (let n = 0; n < encounters; n += 1) {
        const cell = free.pop();
        if (!cell) break;
        setTile(region, cell.x, cell.y, '?');
        region.encounters = region.encounters || [];
        region.encounters.push({ x: cell.x, y: cell.y, type: pickEncounterType(random) });
      }
    }
  }

  function build() {
    state.regions = [];
    for (let index = 0; index < REGION_COUNT; index += 1) state.regions.push(buildRegion(index));
    placeGates();
    placeThings();
    state.regionIndex = 0;
    state.x = 1;
    state.y = state.regions[0].entryY;
    state.hp = PLAYER_MAX_HP;
    state.turns = 0;
    state.pack = emptyPack();
    state.gearFound = 0;
    state.regionsVisited = [0];
    state.phase = PHASE_TITLE;
    state.encounter = null;
    state.gate = null;
    state.lastEncounterTile = null;
    state.log = [`Seed ${seed}. ${state.quest.name}.`, state.quest.clue];
    state.banner = null;
    state.passChanged = false;
    state.questDone = false;
    state.returnTrip = false;
    state.outcome = null;
    state.cause = null;
    state.detourBonus = 0;
    state.stormed = -1;
    state.shortcutRegion = -1;
    state.avalancheRegion = -1;
  }

  function currentRegion() {
    return state.regions[state.regionIndex];
  }

  function hurt(damage, cause) {
    state.hp = Math.max(0, state.hp - damage);
    if (state.hp === 0) {
      state.phase = PHASE_OVER;
      state.outcome = 'death';
      state.cause = cause;
      log(`You fall to ${cause}. The mountain keeps you.`);
    }
  }

  function heal(amount) {
    state.hp = Math.min(state.maxHp, state.hp + amount);
  }

  function spendTurns(amount) {
    state.turns = Math.max(0, state.turns + amount);
  }

  /** Step back into the previous region, at its east exit. */
  function retreatRegion() {
    if (state.regionIndex === 0) {
      log('Nowhere to retreat to — the trailhead is behind you.');
      return;
    }
    state.regionIndex -= 1;
    const region = currentRegion();
    state.x = GRID.cols - 2;
    state.y = region.exitY;
    markVisited();
    log(`You fall back to ${region.name}.`);
  }

  function markVisited() {
    if (!state.regionsVisited.includes(state.regionIndex)) state.regionsVisited.push(state.regionIndex);
  }

  /** A rockfall detour: the next region change is two turns shorter. */
  function openDetour() {
    state.detourBonus = 2;
  }

  /** The pass changes behind the climber: avalanche, storm, shortcut, broken bridge. */
  function changePass() {
    state.passChanged = true;
    state.returnTrip = true;
    // Avalanche blocks the old trail through Avalanche Gulch (region 5) and a detour
    // is cut round it, so the way back is never a dead end.
    const gulch = state.regions[4];
    const trail = [];
    for (let y = 1; y < GRID.rows - 1; y += 1) {
      for (let x = 1; x < GRID.cols - 1; x += 1) {
        if (gulch.grid[y][x] === TRAIL) trail.push({ x, y });
      }
    }
    const middle = trail.filter((c) => c.x > 12 && c.x < 28);
    for (let n = 0; n < 3 && middle.length > 0; n += 1) {
      const cell = middle.splice(rollInt(random, middle.length), 1)[0];
      setTile(gulch, cell.x, cell.y, AVALANCHE);
    }
    // Cut a fresh detour from entry to exit that avoids the avalanche.
    let x = 1;
    let y = gulch.entryY;
    while (x < GRID.cols - 1) {
      if (tileAt(gulch, x, y) !== AVALANCHE) setTile(gulch, x, y, TRAIL);
      const roll = random();
      if (roll < 0.6) x += 1;
      else if (roll < 0.8 && y > 1) y -= 1;
      else if (y < GRID.rows - 2) y += 1;
      else x += 1;
    }
    state.avalancheRegion = 4;
    // The storm closes the shelf: every step there now costs a turn of fighting wind.
    state.regions[6].stormed = true;
    state.stormed = 6;
    // A new shortcut opens in the Pinewood Steps: a tunnel straight to the next region.
    const pines = state.regions[1];
    const pineTrail = cellsWith(pines, TRAIL).filter((c) => c.x > 18 && c.x < 30);
    const tunnel = pineTrail[0];
    if (tunnel) {
      setTile(pines, tunnel.x, tunnel.y, TUNNEL);
      pines.shortcut = tunnel;
    }
    state.shortcutRegion = 1;
    // The old bridge in the Watchtower region is gone: its chasm gate, if it was
    // ever a bridge, is rapids now. It stands off the trail, so the way stays open.
    state.banner = 'THE PASS HAS CHANGED — avalanche in Region 5 · storm in Region 7 · shortcut in Region 2';
    log('The mountain shifts behind you. The way back is not the way up.');
  }

  function completeQuest() {
    if (state.questDone) return;
    state.questDone = true;
    log(state.quest.done);
    log('Now get back down to the trailhead — Region 1.');
    changePass();
  }

  /** The facade the encounter and gate options act through. */
  function facade() {
    return {
      random,
      pack: state.pack,
      hurt,
      heal,
      spendTurns,
      retreatRegion,
      openDetour,
      completeQuest,
      log,
      addGear: (key, n) => { addGear(state.pack, key, n); state.gearFound += n; },
      spendGear: (key) => spendGear(state.pack, key),
    };
  }

  /** Resolve the chosen option of the open encounter or gate menu. */
  function choose(index) {
    const menu = state.encounter || state.gate;
    if (!menu) return false;
    const opt = menu.options[index];
    if (!opt) return false;
    if (opt.need && !hasGear(state.pack, opt.need)) {
      log(`You need ${GEAR[opt.need].name} for that.`);
      return false;
    }
    // Capture the region and the tile before the option runs: a retreat moves the
    // climber to another region, and the tile must be cleared where it stands.
    const region = currentRegion();
    const wasGate = state.gate !== null;
    const gateTile = state.gate ? state.gate.tile : null;
    const encounterTile = state.lastEncounterTile;
    const w = facade();
    const line = opt.apply(w);
    if (line) log(line);
    state.encounter = null;
    state.gate = null;
    if (state.phase === PHASE_OVER) return true;
    state.phase = PHASE_PLAY;
    // Crossing a gate clears it; turning back leaves it standing for the return.
    if (wasGate && gateTile && opt.key !== 'retreat') {
      setTile(region, gateTile.x, gateTile.y, TRAIL);
    }
    // An answered encounter tile becomes open trail — unless the climber retreated,
    // in which case the encounter is still waiting when they come back.
    if (!wasGate && encounterTile && opt.key !== 'retreat') {
      setTile(region, encounterTile.x, encounterTile.y, TRAIL);
      state.lastEncounterTile = null;
    }
    return true;
  }

  function openGate(gateId, tile) {
    state.gate = { id: gateId, name: GATES[gateId].name, options: gateOptions(gateId), tile };
    state.phase = PHASE_GATE;
    log(`${GATES[gateId].name} ahead. Your ${GATES[gateId].gearName} would open it.`);
  }

  function openEncounter(tile) {
    const region = currentRegion();
    const found = (region.encounters || []).find((e) => e.x === tile.x && e.y === tile.y);
    const type = found ? found.type : pickEncounterType(random);
    state.encounter = type;
    state.lastEncounterTile = tile;
    state.phase = PHASE_ENCOUNTER;
    log(`${type.name} — choose how this ends.`);
  }

  function enterRegion(index, atEntry) {
    state.regionIndex = index;
    const region = currentRegion();
    state.x = atEntry ? 1 : GRID.cols - 2;
    state.y = atEntry ? region.entryY : region.exitY;
    markVisited();
    if (state.detourBonus > 0) {
      spendTurns(-state.detourBonus);
      state.detourBonus = 0;
      log('The detour you marked saves you time.');
    }
    log(`${region.name} — ${region.line}`);
    if (region.stormed) log('The storm has this region. Every step fights the wind.');
  }

  /** One keyboard turn: move one cell, or bump into what stands there. */
  function move(dx, dy) {
    if (state.phase !== PHASE_PLAY) return false;
    const region = currentRegion();
    const nx = state.x + dx;
    const ny = state.y + dy;
    if (!inBounds(nx, ny)) return false;
    const glyph = tileAt(region, nx, ny);
    if (glyph === WALL || glyph === ROCK || glyph === PINE || glyph === AVALANCHE) {
      log(glyph === AVALANCHE ? 'Avalanche snow, chest-high. Find another way.' : 'Solid rock. No way through.');
      return false;
    }
    const stepCost = region.stormed ? 2 : 1;
    if (glyph === ENTRY) {
      if (state.regionIndex === 0) {
        if (state.questDone) {
          state.phase = PHASE_OVER;
          state.outcome = 'victory';
          log('You step out onto the trailhead road, alive, the mountain behind you.');
          return true;
        }
        log('The trailhead is behind you. The mountain is ahead.');
        return false;
      }
      spendTurns(stepCost);
      enterRegion(state.regionIndex - 1, false);
      return true;
    }
    if (glyph === EXIT) {
      if (state.regionIndex === REGION_COUNT - 1) {
        log('The summit cairn. Nothing beyond but sky.');
        return false;
      }
      spendTurns(stepCost);
      enterRegion(state.regionIndex + 1, true);
      return true;
    }
    if (glyph === TUNNEL) {
      spendTurns(stepCost);
      state.x = nx;
      state.y = ny;
      log('A fresh tunnel, cut by the quake. It spits you out a region further on.');
      enterRegion(state.regionIndex + 1, true);
      return true;
    }
    if (glyph === '=' || glyph === 'D' || glyph === 'S' || glyph === 'I') {
      const gateId = Object.keys(GATES).find((k) => GATES[k].glyph === glyph);
      const gearKey = GATES[gateId].gear;
      if (hasGear(state.pack, gearKey)) {
        spendTurns(stepCost);
        state.x = nx;
        state.y = ny;
        setTile(region, nx, ny, TRAIL);
        log(`${GATES[gateId].gearName} in hand — the ${GATES[gateId].name.toLowerCase()} opens to you.`);
        return true;
      }
      openGate(gateId, { x: nx, y: ny });
      return true;
    }
    if (glyph === '?') {
      spendTurns(stepCost);
      state.x = nx;
      state.y = ny;
      openEncounter({ x: nx, y: ny });
      return true;
    }
    const gearDef = Object.values(GEAR).find((g) => g.glyph === glyph);
    if (gearDef) {
      spendTurns(stepCost);
      state.x = nx;
      state.y = ny;
      addGear(state.pack, gearDef.key, 1);
      state.gearFound += 1;
      setTile(region, nx, ny, TRAIL);
      log(`Found ${gearDef.name} — ${gearDef.blurb}.`);
      return true;
    }
    if (glyph === state.quest.targetGlyph && state.regionIndex === state.quest.target) {
      spendTurns(stepCost);
      state.x = nx;
      state.y = ny;
      if (state.quest.id === 'relic') {
        setTile(region, nx, ny, TRAIL);
        completeQuest();
        return true;
      }
      if (state.quest.id === 'curse') {
        if (hasGear(state.pack, 'ward')) {
          setTile(region, nx, ny, TRAIL);
          completeQuest();
          return true;
        }
        state.gate = { id: 'curse', name: 'CURSED SHRINE', options: curseOptions(), tile: { x: nx, y: ny } };
        state.phase = PHASE_GATE;
        log('The shrine hums with the curse. A Ward would end it cleanly.');
        return true;
      }
      // Beast: the den itself is the encounter.
      state.encounter = BEAST_ENCOUNTER;
      state.lastEncounterTile = { x: nx, y: ny };
      state.phase = PHASE_ENCOUNTER;
      log('The Grey Beast rises from its den.');
      return true;
    }
    spendTurns(stepCost);
    state.x = nx;
    state.y = ny;
    return true;
  }

  /** Eat a ration: +4 HP for one turn. */
  function eatRation() {
    if (state.phase !== PHASE_PLAY) return false;
    if (!hasGear(state.pack, 'rations')) {
      log('No rations left.');
      return false;
    }
    spendGear(state.pack, 'rations');
    spendTurns(1);
    heal(4);
    log('You eat, leaning on your pack. (+4 HP)');
    return true;
  }

  /** Breadth-first path through passable cells of the current region. */
  function findPath(x0, y0, x1, y1) {
    const blocked = new Set([WALL, ROCK, PINE, AVALANCHE]);
    const key = (x, y) => `${x},${y}`;
    const prev = new Map();
    const queue = [{ x: x0, y: y0 }];
    prev.set(key(x0, y0), null);
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.x === x1 && cur.y === y1) {
        const path = [];
        let node = cur;
        while (node && !(node.x === x0 && node.y === y0)) {
          path.unshift(node);
          node = prev.get(key(node.x, node.y));
        }
        return path;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (!inBounds(nx, ny) || prev.has(key(nx, ny))) continue;
        if (blocked.has(tileAt(currentRegion(), nx, ny))) continue;
        prev.set(key(nx, ny), cur);
        queue.push({ x: nx, y: ny });
      }
    }
    return null;
  }

  /** The nearest cell in this region holding `glyph`, or null. */
  function nearestTile(glyph) {
    const region = currentRegion();
    let best = null;
    let bestDist = Infinity;
    for (let y = 1; y < GRID.rows - 1; y += 1) {
      for (let x = 1; x < GRID.cols - 1; x += 1) {
        if (region.grid[y][x] !== glyph) continue;
        const dist = Math.abs(x - state.x) + Math.abs(y - state.y);
        if (dist < bestDist) {
          bestDist = dist;
          best = { x, y };
        }
      }
    }
    return best;
  }

  function reset() {
    build();
  }

  /** Start a fresh run on a new seed. */
  function reroll(newSeed) {
    random = createRandom(newSeed);
    state.seed = newSeed;
    state.quest = questForSeed(newSeed);
    build();
  }

  build();
  return {
    state,
    reset,
    reroll,
    move,
    choose,
    eatRation,
    findPath,
    nearestTile,
    currentRegion,
    tileAt,
    log,
    FIELD,
  };
}
