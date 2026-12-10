// The screenshot scenes behind ?shot=start|play|return|end. Each one plays the real
// rules forward from a fresh seeded world, steered by a simple autopilot that walks
// the carved trail with breadth-first steps and answers every menu the way a real
// player would, so each frame is what a short real game looks like and the same seed
// always gives the same frame. No scene is staged by hand: the autopilot moves the
// climber, the world opens the menus, and the shot is taken where the rules leave it.

import { PHASE_PLAY } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Walk one breadth-first step toward (tx, ty) in the current region. Returns 'moved',
 * 'menu' when a choice opened under the climber's feet, 'blocked' when no path
 * exists, or 'arrived' when already standing on the target.
 */
function stepToward(world, tx, ty) {
  const state = world.state;
  if (state.x === tx && state.y === ty) return 'arrived';
  const path = world.findPath(state.x, state.y, tx, ty);
  if (!path || path.length === 0) return 'blocked';
  const next = path[0];
  const before = state.phase;
  world.move(next.x - state.x, next.y - state.y);
  if (state.phase !== before) return 'menu';
  return 'moved';
}

/** Walk to the region's east exit and step through it. */
function crossRegion(world) {
  const state = world.state;
  const region = world.currentRegion();
  if (region.index === 8) return 'blocked'; // The summit: nothing beyond but sky.
  for (let step = 0; step < 400; step += 1) {
    if (state.phase !== PHASE_PLAY) return state.phase;
    if (state.regionIndex !== region.index) return 'crossed';
    const exit = { x: 39, y: region.exitY };
    const result = stepToward(world, exit.x, exit.y);
    if (result === 'arrived') {
      world.move(1, 0);
      return state.regionIndex !== region.index ? 'crossed' : 'menu';
    }
    if (result === 'menu') return 'menu';
    if (result === 'blocked') return 'blocked';
  }
  return 'stuck';
}

/**
 * Answer the open menu. `mode` is 'careful' (take the cheapest safe option the pack
 * allows) or 'reckless' (always take the fight, the leap, the bare-handed climb).
 * Returns true when an option was chosen.
 */
function answerMenu(world, mode) {
  const state = world.state;
  const menu = state.encounter || state.gate;
  if (!menu) return false;
  let pick = -1;
  if (mode === 'reckless') {
    // The riskiest option: the fight, the leap, the bare-handed climb. Option 0
    // is the gear option and option 1 the raw risk, so the reckless climber takes
    // the fight or the risk wherever the menu offers one.
    pick = menu.options.findIndex((opt) => opt.key === 'fight' || opt.key === 'risk');
    if (pick === -1) pick = menu.options.length > 1 ? 1 : 0;
  } else {
    // The gear option when held, else the slow safe way round — never the raw
    // risk while the pack holds a cheaper answer. Turns are cheap; HP is not.
    const affordable = menu.options.map((opt, i) => ({ opt, i })).filter(({ opt }) => opt.need === null || (state.pack[opt.need] || 0) > 0);
    pick = (affordable.find(({ opt }) => opt.key === 'gear') || affordable.find(({ opt }) => opt.key === 'detour') || affordable[0] || { i: 0 }).i;
  }
  return world.choose(pick);
}

/** Walk the trail, answering every menu, until the climber leaves the region. */
function walkRegion(world, mode) {
  for (let step = 0; step < 1200; step += 1) {
    const state = world.state;
    if (state.phase === 'over') return 'over';
    if (state.encounter || state.gate) {
      if (!answerMenu(world, mode)) return 'stuck';
      continue;
    }
    const before = state.regionIndex;
    const result = crossRegion(world);
    if (result === 'crossed') return 'crossed';
    if (result === 'menu') continue;
    if (result === 'over') return 'over';
    if (state.regionIndex !== before) return 'crossed';
    if (result === 'blocked' || result === 'stuck') return result;
  }
  return 'stuck';
}

/** The nearest gear tile in this region, or null when the region holds none. */
function nearestGear(world) {
  const state = world.state;
  let best = null;
  let bestDist = Infinity;
  for (const glyph of ['R', 'L', 'C', 'W', 'B', 'F']) {
    const tile = world.nearestTile(glyph);
    if (!tile) continue;
    const dist = Math.abs(tile.x - state.x) + Math.abs(tile.y - state.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = tile;
    }
  }
  return best;
}

/**
 * Walk to the quest target in this region and step onto it, answering whatever
 * menu it opens. The trail to the exit rarely crosses the target, so the
 * autopilot must go to the target on purpose — as a real player would.
 */
function visitQuestTarget(world, mode) {
  const state = world.state;
  if (state.regionIndex !== state.quest.target || state.questDone) return;
  const target = world.nearestTile(state.quest.targetGlyph);
  if (!target) return;
  for (let step = 0; step < 400 && !state.questDone; step += 1) {
    if (state.phase === 'over') return;
    if (state.encounter || state.gate) {
      answerMenu(world, mode);
      continue;
    }
    const result = stepToward(world, target.x, target.y);
    if (result === 'arrived' || result === 'blocked' || result === 'menu') {
      if (result === 'menu') continue;
      return;
    }
  }
}

/**
 * Pick up the nearest gear in this region first, then walk on. The careful
 * autopilot gathers what the pass offers before it faces what the pass hides.
 */
function gatherThenCross(world, mode) {
  visitQuestTarget(world, mode);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const gear = nearestGear(world);
    if (!gear) break;
    for (let step = 0; step < 200; step += 1) {
      const state = world.state;
      if (state.phase === 'over') return 'over';
      if (state.encounter || state.gate) {
        answerMenu(world, mode);
        continue;
      }
      const result = stepToward(world, gear.x, gear.y);
      if (result === 'arrived' || result === 'blocked' || result === 'menu') break;
    }
  }
  return walkRegion(world, mode);
}

/**
 * The reckless climber goes looking for trouble: walk to the nearest encounter
 * tile in this region and answer it, up to three times. This is how a hurried
 * run ends — not by falling off a cliff, but by fighting everything on the way.
 */
function seekEncounters(world, mode) {
  const state = world.state;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (state.phase === 'over') return;
    const tile = world.nearestTile('?');
    if (!tile) return;
    for (let step = 0; step < 200; step += 1) {
      if (state.phase === 'over') return;
      if (state.encounter || state.gate) break;
      const result = stepToward(world, tile.x, tile.y);
      if (result === 'arrived' || result === 'blocked' || result === 'menu') break;
    }
    if (state.encounter || state.gate) answerMenu(world, mode);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title screen over the fresh pass. play: mid-climb with an ordinary
 * encounter's choice menu open. return: the changed pass on the way back, the
 * banner up, the avalanche in view. end: the run's end, death or victory.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  state.phase = PHASE_PLAY;

  if (name !== 'play' && name !== 'return' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }

  if (name === 'play') {
    // Climb until an ordinary encounter opens its menu, then stop: the frame must
    // show the tactical choice itself. The autopilot walks to the nearest
    // encounter tile on purpose — the shortest trail to the exit usually steps
    // around them, and a shot that misses the menu misses the whole point.
    for (let region = 0; region < 9; region += 1) {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (state.phase === 'over') return { screen: SCREEN_OVER };
        if (state.encounter) return { screen: SCREEN_PLAY };
        const tile = world.nearestTile('?');
        if (!tile) break;
        for (let step = 0; step < 300; step += 1) {
          if (state.phase === 'over') return { screen: SCREEN_OVER };
          if (state.encounter) return { screen: SCREEN_PLAY };
          if (state.gate) {
            answerMenu(world, 'careful');
            continue;
          }
          const result = stepToward(world, tile.x, tile.y);
          if (result === 'arrived' || result === 'blocked' || result === 'menu') break;
        }
        if (state.encounter) return { screen: SCREEN_PLAY };
      }
      // No encounter reached in this region: cross to the next and try again.
      const outcome = walkRegion(world, 'careful');
      if (outcome === 'over') return { screen: SCREEN_OVER };
      if (state.encounter) return { screen: SCREEN_PLAY };
    }
    return { screen: SCREEN_PLAY };
  }

  if (name === 'return') {
    // Climb carefully to the quest, settle it, then walk back down until the
    // avalanche region is underfoot: the changed pass, banner and all.
    for (let region = 0; region < 9 && !state.questDone; region += 1) {
      const outcome = gatherThenCross(world, 'careful');
      if (outcome === 'over') return { screen: SCREEN_OVER };
      if (state.questDone) break;
    }
    // Walk back toward the trailhead until region 5 (Avalanche Gulch) is reached.
    for (let step = 0; step < 4000 && state.regionIndex > 4; step += 1) {
      if (state.phase === 'over') return { screen: SCREEN_OVER };
      if (state.encounter || state.gate) {
        answerMenu(world, 'careful');
        continue;
      }
      const region = world.currentRegion();
      const result = stepToward(world, 0, region.entryY);
      if (result === 'arrived') world.move(-1, 0);
      if (result === 'menu') continue;
      if (result === 'blocked') {
        // The avalanche blocks the old trail: walk to the detour instead.
        const detour = world.nearestTile(':');
        if (detour) stepToward(world, detour.x, detour.y);
        else break;
      }
    }
    // Stand where the avalanche is visible: walk to the nearest X tile.
    const avalanche = world.nearestTile('X');
    if (avalanche) {
      for (let step = 0; step < 200; step += 1) {
        if (state.encounter || state.gate) {
          answerMenu(world, 'careful');
          continue;
        }
        const path = world.findPath(state.x, state.y, avalanche.x - 1, avalanche.y);
        if (!path || path.length === 0) break;
        const next = path[0];
        world.move(next.x - state.x, next.y - state.y);
        if (state.phase !== PHASE_PLAY) break;
      }
    }
    return { screen: SCREEN_PLAY };
  }

  // end: the reckless climber. Always the fight, never the ration, never the
  // safe way round — the mountain takes its due and the run reports it.
  for (let step = 0; step < 20000; step += 1) {
    if (state.phase === 'over') return { screen: SCREEN_OVER };
    if (state.encounter || state.gate) {
      answerMenu(world, 'reckless');
      continue;
    }
    if (state.questDone) {
      // Head down, still reckless: the way back is where the careless die.
      seekEncounters(world, 'reckless');
      if (state.phase === 'over') return { screen: SCREEN_OVER };
      const region = world.currentRegion();
      const result = stepToward(world, 0, region.entryY);
      if (result === 'arrived') world.move(-1, 0);
      if (result === 'blocked') break;
      continue;
    }
    if (state.regionIndex === state.quest.target) visitQuestTarget(world, 'reckless');
    if (state.questDone) continue;
    seekEncounters(world, 'reckless');
    if (state.phase === 'over') return { screen: SCREEN_OVER };
    const outcome = walkRegion(world, 'reckless');
    if (outcome === 'over') return { screen: SCREEN_OVER };
    if (outcome === 'stuck' || outcome === 'blocked') {
      // Nowhere to go: the reckless climber pushes on through the storm instead.
      const region = world.currentRegion();
      stepToward(world, 39, region.exitY);
    }
  }
  return { screen: state.phase === 'over' ? SCREEN_OVER : SCREEN_PLAY };
}
