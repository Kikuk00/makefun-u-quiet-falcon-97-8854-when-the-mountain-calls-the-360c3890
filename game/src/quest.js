// The seed's one quest: which of the three it is, where its target waits, and the true
// clue that points at it. The clue never lies: the target is always in the region and
// at the landmark the clue names.

import { QUESTS } from './config.js';

/** Pick the quest for a seed: seed % 3, so every seed has exactly one quest. */
export function questForSeed(seed) {
  const quest = QUESTS[((seed % 3) + 3) % 3];
  return {
    id: quest.id,
    name: quest.name,
    verb: quest.verb,
    target: quest.target,
    targetGlyph: quest.targetGlyph,
    targetName: quest.targetName,
    landmark: quest.landmark,
    clue: quest.clue,
    done: quest.done,
  };
}

/** The target's region number, 1-based, for the HUD. */
export function questRegion(quest) {
  return quest.target + 1;
}

/** A short line for the title screen: what the mountain asks of you. */
export function questBrief(quest) {
  return `${quest.verb} ${quest.targetName} — ${quest.landmark}, REGION ${questRegion(quest)}.`;
}

/** How many quests exist in total (shown on the title screen). */
export function questCount() {
  return QUESTS.length;
}
