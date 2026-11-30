// Input: the mouse (or a touch) and the keyboard, both read the same way.
// Clicking a star traces it; the arrow keys move a soft cursor between the
// stars and Space or Enter traces the one it rests on. Nothing here hurries.
import { FIELD, STAR_HIT } from './config.js';
import { starScreen } from './sky.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

/** The cursor the keyboard moves between the current constellation's stars. */
export function createInput(canvas) {
  const pointer = { x: -1, y: -1, clicked: false };
  const keys = { left: false, right: false, confirm: false, mute: false };
  let cursor = 0;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toField(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.clicked = true;
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = toField(event);
    pointer.x = point.x;
    pointer.y = point.y;
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') keys.left = true;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') keys.right = true;
    else if (event.key === ' ' || event.key === 'Enter') {
      keys.confirm = true;
      event.preventDefault();
    } else if (event.key === 'm' || event.key === 'M') keys.mute = true;
  });

  return {
    /** The keyboard cursor's star index. */
    get cursor() {
      return cursor;
    },
    set cursor(value) {
      cursor = value;
    },
    /** Where the pointer last rested, in field coordinates. */
    get pointer() {
      return pointer;
    },
    /**
     * The star the player just chose, or -1. A click picks the nearest star
     * within reach; the keyboard cursor picks the star it rests on. Consumes
     * the gesture either way.
     */
    takeStar(state, count) {
      if (count <= 0) return -1;
      if (keys.left) {
        keys.left = false;
        cursor = (cursor + count - 1) % count;
        return -1;
      }
      if (keys.right) {
        keys.right = false;
        cursor = (cursor + 1) % count;
        return -1;
      }
      if (keys.confirm) {
        keys.confirm = false;
        return cursor;
      }
      if (pointer.clicked) {
        pointer.clicked = false;
        let best = -1;
        let bestDistance = STAR_HIT;
        for (let index = 0; index < count; index += 1) {
          const at = starScreen(state, index);
          const distance = Math.hypot(at.x - pointer.x, at.y - pointer.y);
          if (distance < bestDistance) {
            bestDistance = distance;
            best = index;
          }
        }
        if (best >= 0) cursor = best;
        return best;
      }
      return -1;
    },
    /** One-shot actions: confirm (start / again) and mute. Confirm, by key or
     * click, only counts on screens where it starts something (`allowConfirm`);
     * during play the same keys belong to tracing a star, so they are left alone. */
    takeActions(allowConfirm) {
      let actions = 0;
      if (allowConfirm && keys.confirm) {
        keys.confirm = false;
        actions |= ACTION_CONFIRM;
      }
      if (keys.mute) {
        keys.mute = false;
        actions |= ACTION_MUTE;
      }
      if (allowConfirm && pointer.clicked) {
        pointer.clicked = false;
        actions |= ACTION_CONFIRM;
      }
      return actions;
    },
  };
}
