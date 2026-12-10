// Ordinary encounters: the wolves, the rockfall, the storm, the rival, the goats, the
// frozen stream, the lost hiker and the loose scree. Each one is a real choice, not a
// coin flip with one right answer: every option names its cost in HP, turns or gear,
// and every option changes the state differently. The first-place measure lives here.

import { rollInt } from './random.js';

/**
 * One option of an encounter. `need` names gear the option requires (shown greyed
 * out when the pack lacks it); `cost` is the text the menu shows; `apply` runs the
 * option against the world and returns the line the log shows.
 */
function option(key, label, cost, need, apply) {
  return { key, label, cost, need: need || null, apply };
}

/** The eight ordinary encounter types. `weight` decides how often each appears. */
export const ENCOUNTER_TYPES = [
  {
    id: 'wolves',
    name: 'WOLF PACK',
    glyph: '?',
    weight: 3,
    intro: 'Three grey wolves block the trail, ribs showing, eyes on your pack.',
    options: [
      option('fight', 'FIGHT the pack', 'risk 2-5 HP · win 2 rations', null, (w) => {
        const dmg = 2 + rollInt(w.random, 4);
        w.hurt(dmg, 'the wolves');
        w.addGear('rations', 2);
        return `You drive the wolves off (-${dmg} HP) and take their cached meat (+2 rations).`;
      }),
      option('sneak', 'SNEAK past, low and slow', '+2 turns · 60% seen, then a fight', null, (w) => {
        w.spendTurns(2);
        if (w.random() < 0.6) {
          const dmg = 3 + rollInt(w.random, 2);
          w.hurt(dmg, 'the wolves');
          return `A wolf smells you. It ends in teeth (-${dmg} HP).`;
        }
        return 'You slip past while they squabble over a bone.';
      }),
      option('lure', 'LURE them off with bait', 'spend 1 bait · safe passage', 'bait', (w) => {
        w.spendGear('bait');
        return 'You toss bait down the slope. The pack follows it, grateful.';
      }),
      option('retreat', 'RETREAT to the last region', '+3 turns · the trail waits', null, (w) => {
        w.spendTurns(3);
        w.retreatRegion();
        return 'You back away slowly. The wolves keep the trail — for now.';
      }),
    ],
  },
  {
    id: 'rockfall',
    name: 'ROCKFALL',
    glyph: '?',
    weight: 2,
    intro: 'Stone clatters down the gully ahead. The trail is buried under fresh rubble.',
    options: [
      option('climb', 'CLIMB over with rope', 'needs Rope · 1 turn, safe', 'rope', (w) => {
        w.spendTurns(1);
        return 'Rope anchored, you pick across the rubble like a ladder.';
      }),
      option('scramble', 'SCRAMBLE over bare-handed', 'risk 3 HP · 1 turn', null, (w) => {
        const dmg = 3;
        w.hurt(dmg, 'the rockfall');
        w.spendTurns(1);
        return `Loose stone shifts under you (-${dmg} HP). You make it across.`;
      }),
      option('wait', 'WAIT it out', '+4 turns · safe', null, (w) => {
        w.spendTurns(4);
        return 'You sit with your back to the wind until the gully goes quiet.';
      }),
      option('detour', 'FIND another way round', '+2 turns · opens a side path', null, (w) => {
        w.spendTurns(2);
        w.openDetour();
        return 'A goat track winds around the fall. You mark it on your map.';
      }),
    ],
  },
  {
    id: 'storm',
    name: 'MOUNTAIN STORM',
    glyph: '?',
    weight: 2,
    intro: 'Black cloud boils over the ridge. Hail starts ticking on the rock.',
    options: [
      option('shelter', 'SHELTER under the overhang', '+3 turns · safe', null, (w) => {
        w.spendTurns(3);
        return 'You wait the storm out, counting the thunder between flashes.';
      }),
      option('push', 'PUSH through the storm', 'lose 2 HP · save 2 turns', null, (w) => {
        w.hurt(2, 'the storm');
        return 'Hail hammers your hood. You come out the other side, stinging (-2 HP).';
      }),
      option('ridge', 'CLIMB the ridge above it', 'needs Crampons · 1 turn, safe', 'crampons', (w) => {
        w.spendTurns(1);
        return 'Crampons bite. You walk above the cloud in thin, bright air.';
      }),
      option('camp', 'MAKE CAMP and wait', '+5 turns · heal 3 HP', null, (w) => {
        w.spendTurns(5);
        w.heal(3);
        return 'A small fire, a hot meal, and the storm spends itself (+3 HP).';
      }),
    ],
  },
  {
    id: 'rival',
    name: 'RIVAL CLIMBER',
    glyph: '?',
    weight: 2,
    intro: 'A climber in a red jacket waits by a cairn, grinning. "Race you to the top?"',
    options: [
      option('trade', 'TRADE: 2 rations for his spare bait', 'give 2 rations · gain 1 bait', 'rations', (w) => {
        if (w.pack.rations < 2) return 'You have fewer than 2 rations. He shrugs and walks on.';
        w.pack.rations -= 2;
        w.addGear('bait', 1);
        return '"Fair trade." He tosses you bait and points out a shortcut.';
      }),
      option('race', 'RACE him to the next cairn', 'risk 2 HP · win a shortcut (-3 turns)', null, (w) => {
        w.hurt(2, 'the race');
        w.spendTurns(-3);
        return 'You beat him by a breath, lungs burning (-2 HP). The shortcut is yours (-3 turns).';
      }),
      option('camp', 'SHARE CAMP for the night', '+2 turns · heal 3 HP', null, (w) => {
        w.spendTurns(2);
        w.heal(3);
        return 'He tells bad jokes. You sleep well anyway (+3 HP).';
      }),
      option('ignore', 'WALK ON without a word', 'nothing gained, nothing lost', null, (w) => 'You nod once and keep walking. The mountain is not a race.',
      ),
    ],
  },
  {
    id: 'goats',
    name: 'MOUNTAIN GOATS',
    glyph: '?',
    weight: 1,
    intro: 'A herd of goats owns the narrow ledge, horns lowered, unimpressed.',
    options: [
      option('shoo', 'SHOO them off the ledge', 'risk 1-2 HP · 1 turn', null, (w) => {
        const dmg = 1 + rollInt(w.random, 2);
        w.hurt(dmg, 'the goats');
        return `A billy butts you in the ribs (-${dmg} HP). The herd moves on.`;
      }),
      option('feed', 'FEED them a ration', 'spend 1 ration · safe, they follow you', 'rations', (w) => {
        w.spendGear('rations');
        return 'They crowd round, gentle as dogs, and let you pass.';
      }),
      option('wait', 'WAIT for them to move on', '+2 turns · safe', null, (w) => {
        w.spendTurns(2);
        return 'Goats have their own clock. Eventually, so do you.';
      }),
    ],
  },
  {
    id: 'stream',
    name: 'FROZEN STREAM',
    glyph: '?',
    weight: 1,
    intro: 'The trail crosses a stream frozen to black glass. It creaks under your boot.',
    options: [
      option('crampons', 'CROSS with crampons', 'needs Crampons · safe', 'crampons', (w) => {
        w.spendTurns(1);
        return 'Steel bites the ice. You cross like it was a road.';
      }),
      option('edge', 'EDGE across carefully', '+2 turns · safe', null, (w) => {
        w.spendTurns(2);
        return 'Arms out, small steps. The ice holds its breath.';
      }),
      option('hurry', 'HURRY across', '50% slip: -2 HP and -1 turn', null, (w) => {
        if (w.random() < 0.5) {
          w.hurt(2, 'the ice');
          return 'Your feet go. You land hard on the ice (-2 HP).';
        }
        return 'You skate across, laughing, and do not fall. This time.';
      }),
      option('around', 'WALK around the long way', '+3 turns · safe', null, (w) => {
        w.spendTurns(3);
        return 'The long way is the sure way. The stream stays behind you.';
      }),
    ],
  },
  {
    id: 'hiker',
    name: 'LOST HIKER',
    glyph: '?',
    weight: 1,
    intro: 'A hiker sits on a rock, map upside down, shivering. "Which way is down?"',
    options: [
      option('guide', 'GUIDE him down the trail', '+3 turns · he gives you 1 ration', null, (w) => {
        w.spendTurns(3);
        w.addGear('rations', 1);
        return 'You walk him to the last cairn. He presses a ration into your hand.';
      }),
      option('point', 'POINT the way and move on', 'free · he shares a rumour', null, (w) => {
        w.log('He swears the shrine bell rings when the wind is right.');
        return '"Down, then left at the pines." He thanks you twice.';
      }),
      option('leave', 'LEAVE him to his map', 'nothing gained, nothing lost', null, (w) => 'You walk on. The mountain keeps its own ledger.',
      ),
    ],
  },
  {
    id: 'scree',
    name: 'LOOSE SCREE',
    glyph: '?',
    weight: 1,
    intro: 'The slope ahead is loose scree, every stone waiting to slide.',
    options: [
      option('rope', 'ROPE DOWN the slope', 'needs Rope · 1 turn, safe', 'rope', (w) => {
        w.spendTurns(1);
        return 'You abseil the worst of it, boots barely touching stone.';
      }),
      option('careful', 'TREAD carefully', '+2 turns · safe', null, (w) => {
        w.spendTurns(2);
        return 'Heel first, weight low. The slope stays where it is.';
      }),
      option('hurry', 'HURRY down', '50%: -3 HP, else free', null, (w) => {
        if (w.random() < 0.5) {
          w.hurt(3, 'the scree');
          return 'The slope goes with you. You ride it down on your back (-3 HP).';
        }
        return 'You half-run, half-slide, and the scree holds. Just.';
      }),
    ],
  },
];

/** The beast that dens at the quest target: the one fight the quest itself asks for. */
export const BEAST_ENCOUNTER = {
  id: 'beast',
  name: 'THE GREY BEAST',
  glyph: '&',
  weight: 0,
  intro: 'The Grey Beast rises from its den — grey as the rock, old as the pass.',
  options: [
    option('snare', 'SET A ROPE SNARE first', 'needs Rope · the beast is caught, fight is safe', 'rope', (w) => {
      w.spendGear('rope');
      w.completeQuest();
      return 'The snare holds. You drive the beast from the pass without a scratch.';
    }),
    option('fight', 'FIGHT it with your ice axe', 'risk 4-6 HP · drive it out', null, (w) => {
      const dmg = 4 + rollInt(w.random, 3);
      w.hurt(dmg, 'the Grey Beast');
      w.completeQuest();
      return `Tooth and claw and axe. It breaks and runs (-${dmg} HP). The pass is yours.`;
    }),
    option('lure', 'LURE it away with bait', 'spend 1 bait · safe, but it may return', 'bait', (w) => {
      w.spendGear('bait');
      w.completeQuest();
      return 'It follows the bait over the ridge and does not come back tonight.';
    }),
    option('retreat', 'RETREAT and come back later', '+3 turns · the beast waits', null, (w) => {
      w.spendTurns(3);
      w.retreatRegion();
      return 'You are not ready. The beast watches you go.';
    }),
  ],
};

/** Total weight of the ordinary types, for the seeded pick. */
function totalWeight() {
  let total = 0;
  for (const type of ENCOUNTER_TYPES) total += type.weight;
  return total;
}

/** Pick one ordinary encounter type with the seeded roll. */
export function pickEncounterType(random) {
  let roll = rollInt(random, totalWeight());
  for (const type of ENCOUNTER_TYPES) {
    roll -= type.weight;
    if (roll < 0) return type;
  }
  return ENCOUNTER_TYPES[0];
}

/** The options of an encounter that the pack can actually afford right now. */
export function availableOptions(encounter, pack) {
  return encounter.options.filter((opt) => opt.need === null || (pack[opt.need] || 0) > 0);
}

/** How many ordinary encounter types exist (shown on the title screen). */
export function encounterTypeCount() {
  return ENCOUNTER_TYPES.length;
}
