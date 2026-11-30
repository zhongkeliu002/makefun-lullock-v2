// Starwheel: a lullaby constellation puzzle.
//
// Boot and the one loop: input is read every frame, the sky advances in fixed
// 1/60 s steps, and the renderer paints what is there. The session moves
// between four screens: title, play, breathing and done. There is no score,
// no timer, no fail state and nothing to win: tracing the three constellations
// only dims the sky and quiets the song, and the session closes on slow breaths.
//
// ?seed=N fixes the sky. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot. ?debug=1 also exposes the sky on window.__starwheel, so a
// test can read the stars' screen positions and play the game for real.
import { CONSTELLATIONS, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BREATHING,
  EVENT_CONSTELLATION,
  EVENT_DONE,
  EVENT_TRACED,
  brightness,
  createSky,
  nextStar,
  quiet,
  resetSky,
  starScreen,
  stepSky,
  touchStar,
} from './sky.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createRenderer, SCREEN_BREATHING, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const debug = params.get('debug') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sky = createSky(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

if (debug) {
  window.__starwheel = { sky, nextStar, touchStar, stepSky, brightness, quiet, starScreen, CONSTELLATIONS };
}

function runShot(name) {
  const scene = stageShot(name, sky);
  let painted = 0;
  function paint() {
    renderer.draw(sky.state, scene.screen, 0, { x: -1, y: -1 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let lastLit = 0;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    sound.unlock();
    resetSky(sky);
    input.cursor = 0;
    lastLit = 0;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. Trace ${CONSTELLATIONS[0].name}.`);
  }

  function followSky(events) {
    if (events & EVENT_TRACED) sound.playNote();
    if (events & EVENT_CONSTELLATION) {
      sound.playConstellation();
      sound.nextChord(sky.state.constellation);
      sound.setLevel(quiet(sky.state));
    }
    if (events & EVENT_BREATHING) {
      sound.fadePad();
      screen = SCREEN_BREATHING;
      announce('All three constellations are lit. Breathe with the circle.');
    }
    if (events & EVENT_DONE) {
      screen = SCREEN_DONE;
      announce('Sleep well.');
    }
  }

  function handleActions() {
    const actions = input.takeActions(screen === SCREEN_TITLE || screen === SCREEN_DONE);
    if (actions & ACTION_MUTE) {
      sound.setMuted(!sound.muted);
      announce(sound.muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_DONE) startGame();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      stepSky(sky, STEP);
      return;
    }
    if (screen === SCREEN_PLAY) {
      const events = stepSky(sky, STEP);
      const count = CONSTELLATIONS[sky.state.constellation].stars.length;
      const picked = input.takeStar(sky.state, count);
      if (picked >= 0) {
        const expected = nextStar(sky.state);
        if (picked === expected) followSky(touchStar(sky, picked) | events);
        else sound.playMurmur();
      } else {
        followSky(events);
      }
      if (sky.state.breathing) screen = SCREEN_BREATHING;
      return;
    }
    if (screen === SCREEN_BREATHING || screen === SCREEN_DONE) {
      const events = stepSky(sky, STEP);
      if (events & EVENT_DONE) {
        screen = SCREEN_DONE;
        announce('Sleep well.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(sky.state, screen, input.cursor, input.pointer);
  }

  // Leaving the tab does nothing to a game with no timer: the wheel simply waits.
  announce('Starwheel. A lullaby constellation puzzle. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
