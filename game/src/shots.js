// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh sky for a fixed number of steps, steered by a
// simple autopilot (always trace the next star, then let the breaths run), so
// the frame is what a short session really looks like and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import { nextStar, resetSky, stepSky, touchStar } from './sky.js';
import { SCREEN_BREATHING, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 55;
const END_SECONDS = 200;
const SAMPLE = STEP;

/** Trace the current constellation only, one star per few steps. */
function traceConstellation(sky, steps) {
  const started = sky.state.constellation;
  let waited = 0;
  for (let index = 0; index < steps; index += 1) {
    stepSky(sky, SAMPLE);
    waited += 1;
    const next = nextStar(sky.state);
    if (next >= 0 && waited >= 12) {
      touchStar(sky, next);
      waited = 0;
    }
    if (sky.state.breathing || sky.state.constellation !== started) break;
  }
}

/**
 * Set `sky` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, sky) {
  resetSky(sky);
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) stepSky(sky, SAMPLE);
    return { screen: SCREEN_TITLE };
  }
  // Play: finish the first constellation, then trace three stars of the second.
  traceConstellation(sky, Math.floor(20 / SAMPLE));
  let traced = 0;
  for (let index = 0; index < 35 / SAMPLE && traced < 3; index += 1) {
    stepSky(sky, SAMPLE);
    if (index % 12 === 0) {
      const next = nextStar(sky.state);
      if (next >= 0) {
        touchStar(sky, next);
        traced += 1;
      }
    }
  }
  return { screen: SCREEN_PLAY };
  // End: finish everything, then breathe until the middle of the second breath.
  traceConstellation(sky, Math.floor(60 / SAMPLE));
  traceConstellation(sky, Math.floor(60 / SAMPLE));
  for (let index = 0; index < END_SECONDS / SAMPLE; index += 1) {
    stepSky(sky, SAMPLE);
    if (sky.state.breathsDone >= 1 && sky.state.breathTime > 2) break;
  }
  return { screen: sky.state.done ? SCREEN_DONE : SCREEN_BREATHING };
}
