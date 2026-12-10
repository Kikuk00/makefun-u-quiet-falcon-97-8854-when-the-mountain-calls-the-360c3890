// Keyboard and pointer input. Held keys are read as a steering direction each turn;
// one-shot presses (confirm, pause, reroll, eat, and the 1-4 choice keys) are queued
// as bit flags and taken once by the loop, so a press between two frames is never
// lost and never counted twice. Arrows, HJKL and WASD all move the climber.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_REROLL = 4;
export const ACTION_EAT = 8;

const UP = new Set(['ArrowUp', 'KeyW', 'KeyK']);
const DOWN = new Set(['ArrowDown', 'KeyS', 'KeyJ']);
const LEFT = new Set(['ArrowLeft', 'KeyA', 'KeyH']);
const RIGHT = new Set(['ArrowRight', 'KeyD', 'KeyL']);
const CONFIRM = new Set(['Space', 'Enter', 'NumpadEnter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const REROLL = new Set(['KeyR']);
const EAT = new Set(['KeyE']);
const CHOICES = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let choice = -1;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (REROLL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_REROLL;
    } else if (EAT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_EAT;
    } else if (CHOICES.has(event.code)) {
      if (!event.repeat) choice = Number(event.code.replace('Digit', '').replace('Numpad', '')) - 1;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The held steering direction: { dx, dy }, each -1, 0 or 1. */
    direction() {
      return { dx: (right ? 1 : 0) - (left ? 1 : 0), dy: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The choice key (0-3) pressed since the last call, or -1. */
    takeChoice() {
      const taken = choice;
      choice = -1;
      return taken;
    },
  };
}
