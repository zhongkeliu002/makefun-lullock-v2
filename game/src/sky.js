// The sky: the wheel, its stars, the three constellations sleeping on it and
// how far the session has wound down. The world knows nothing of the screen;
// it only turns, listens for a star being traced, and dims as the session goes.
import {
  BREATHS,
  BREATH_IN,
  BREATH_OUT,
  CONSTELLATIONS,
  DIM_AFTER,
  FIELD,
  HUB,
  QUIET_AFTER,
  TURN_RATE,
} from './config.js';

/** How many background stars speckle the sky. */
const BACKGROUND_STARS = 110;
/** The wheel's turn when a fresh session opens. */
const START_ANGLE = -0.35;

export const EVENT_TRACED = 1;
export const EVENT_CONSTELLATION = 2;
export const EVENT_BREATHING = 4;
export const EVENT_DONE = 8;

/** Where a wheel-frame point sits on the screen, after the wheel's turn. */
export function wheelToScreen(point, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: HUB.x + point.x * cos - point.y * sin,
    y: HUB.y + point.x * sin + point.y * cos,
  };
}

/** A fresh sky for one session. */
export function createSky(random) {
  const background = [];
  for (let index = 0; index < BACKGROUND_STARS; index += 1) {
    background.push({
      x: random.range(20, FIELD.width - 20),
      y: random.range(20, FIELD.height - 20),
      radius: random.range(0.6, 1.9),
      twinkle: random.range(0, Math.PI * 2),
      twinkleSpeed: random.range(0.2, 0.7),
    });
  }
  return {
    state: {
      angle: START_ANGLE,
      time: 0,
      /** Index of the constellation being traced. */
      constellation: 0,
      /** How many of its stars are already traced. */
      traced: 0,
      /** The star the player just touched (for its soft glow), or -1. */
      lastTouched: -1,
      /** Seconds since the last touch. */
      sinceTouch: 99,
      /** How many of the closing breaths are done. */
      breathsDone: 0,
      /** Seconds into the current breath. */
      breathTime: 0,
      /** True once the last constellation is lit and breathing has begun. */
      breathing: false,
      /** True once the last breath is out. */
      done: false,
      /** The last line of gentle text to show under the sky. */
      message: 'Trace the stars, one by one. There is no hurry.',
      background,
    },
  };
}

/** Brightness of the sky right now, 1 at the start, dimming as constellations light. */
export function brightness(state) {
  const lit = state.breathing ? CONSTELLATIONS.length : state.constellation;
  return DIM_AFTER[lit];
}

/** Music volume right now, 1 at the start, quieting as constellations light. */
export function quiet(state) {
  const lit = state.breathing ? CONSTELLATIONS.length : state.constellation;
  return QUIET_AFTER[lit];
}

/** Screen position of one of the current constellation's stars. */
export function starScreen(state, index) {
  return wheelToScreen(CONSTELLATIONS[state.constellation].stars[index], state.angle);
}

/** Which star of the current constellation the player should trace next. */
export function nextStar(state) {
  return state.breathing || state.done ? -1 : state.traced;
}

/** The constellation being traced right now. */
export function currentConstellation(state) {
  return CONSTELLATIONS[state.constellation];
}

/**
 * Advance the sky by `dt` seconds. Returns events: a star traced, a
 * constellation lit, breathing begun, the session done.
 */
export function stepSky(sky, dt) {
  const state = sky.state;
  state.time += dt;
  state.sinceTouch += dt;
  state.angle += TURN_RATE * dt;
  if (!state.breathing) return 0;
  state.breathTime += dt;
  const breathLength = BREATH_IN + BREATH_OUT;
  if (state.breathTime >= breathLength) {
    state.breathTime -= breathLength;
    state.breathsDone += 1;
    if (state.breathsDone >= BREATHS) {
      state.done = true;
      state.message = 'Sleep well.';
      return EVENT_DONE;
    }
  }
  return 0;
}

/** How far through the current breath the circle is, 0 to 1, and whether it is drawing in. */
export function breathPhase(state) {
  if (!state.breathing) return { progress: 0, inhaling: true };
  if (state.breathTime < BREATH_IN) return { progress: state.breathTime / BREATH_IN, inhaling: true };
  return { progress: (state.breathTime - BREATH_IN) / BREATH_OUT, inhaling: false };
}

/**
 * The player touched the star at `index` of the current constellation.
 * Tracing the next star in order lights it; any other star only hums softly.
 * Returns the events the touch caused.
 */
export function touchStar(sky, index) {
  const state = sky.state;
  if (state.breathing || state.done) return 0;
  state.sinceTouch = 0;
  if (index !== state.traced) {
    state.lastTouched = -1;
    return 0;
  }
  state.lastTouched = index;
  state.traced += 1;
  const constellation = CONSTELLATIONS[state.constellation];
  if (state.traced < constellation.stars.length) return EVENT_TRACED;
  // The constellation is whole: light it, dim the sky, move on.
  const lit = state.constellation + 1;
  if (lit >= CONSTELLATIONS.length) {
    state.breathing = true;
    state.breathTime = 0;
    state.breathsDone = 0;
    state.message = 'All three are lit. Now, breathe with the circle.';
    return EVENT_CONSTELLATION | EVENT_BREATHING;
  }
  state.constellation = lit;
  state.traced = 0;
  state.message = `${constellation.name} is lit. ${CONSTELLATIONS[lit].name} waits, ${CONSTELLATIONS[lit].line}.`;
  return EVENT_CONSTELLATION;
}

/** Start the session over, the wheel back where it began. */
export function resetSky(sky) {
  const state = sky.state;
  state.angle = START_ANGLE;
  state.time = 0;
  state.constellation = 0;
  state.traced = 0;
  state.lastTouched = -1;
  state.sinceTouch = 99;
  state.breathsDone = 0;
  state.breathTime = 0;
  state.breathing = false;
  state.done = false;
  state.message = 'Trace the stars, one by one. There is no hurry.';
}
