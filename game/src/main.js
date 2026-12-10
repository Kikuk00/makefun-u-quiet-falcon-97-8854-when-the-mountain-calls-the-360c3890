// Boot and the one loop: the game is turn-based, so the loop only watches for keys
// and paints. A held direction moves the climber one cell per turn, throttled so a
// held key walks at a readable pace; a choice key answers the open menu at once.
// The game moves between four screens: title, play, paused and run over.
//
// ?seed=N fixes the pass. ?shot=start|play|return|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { createRandom } from './random.js';
import { createWorld, PHASE_PLAY, PHASE_OVER, PHASE_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_REROLL, ACTION_EAT, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** Milliseconds between steps while a movement key is held. */
const HELD_STEP_MS = 170;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), seed);
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let lastStep = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    world.state.phase = PHASE_PLAY;
    screen = SCREEN_PLAY;
    announce(`Playing. ${world.state.quest.name}. ${world.state.quest.clue}`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    const outcome = world.state.outcome === 'victory' ? 'Victory' : 'Death';
    announce(`${outcome}. ${world.state.quest.name}. ${world.state.turns} turns.`);
  }

  function handleActions(now) {
    const actions = input.takeActions();
    const choice = input.takeChoice();
    if (world.state.encounter || world.state.gate) {
      if (choice >= 0) world.choose(choice);
      return;
    }
    if (actions & ACTION_REROLL) {
      const nextSeed = Math.floor(Math.random() * 4294967296);
      world.reroll(nextSeed);
      if (screen === SCREEN_PLAY) {
        world.state.phase = PHASE_PLAY;
        announce(`New mountain. Seed ${nextSeed}. ${world.state.quest.name}.`);
      } else {
        screen = SCREEN_TITLE;
        announce('New mountain. Press Enter to climb.');
      }
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (actions & ACTION_EAT && screen === SCREEN_PLAY) {
      world.eatRation();
      return;
    }
    if (screen === SCREEN_PLAY && world.state.phase === PHASE_PLAY) {
      const { dx, dy } = input.direction();
      if ((dx !== 0 || dy !== 0) && now - lastStep >= HELD_STEP_MS) {
        const moved = world.move(dx, 0) || world.move(0, dy);
        if (moved) lastStep = now;
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handleActions(now);
    if (world.state.phase === PHASE_OVER && screen !== SCREEN_OVER) endGame();
    if (world.state.phase === PHASE_TITLE && screen === SCREEN_PLAY) screen = SCREEN_TITLE;
    renderer.draw(world.state, screen);
  }

  // Leaving the tab pauses a running game rather than letting turns pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('When the Mountain Calls. Press Enter to climb.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
