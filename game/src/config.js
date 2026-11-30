// Starwheel: the numbers every other file agrees on.
// The sky is a great wheel that turns, very slowly, around the North Star at
// the hub. Three small constellations sleep on the wheel; tracing each one
// lights it, dims the sky a little and quiets the lullaby a little.

/** Logical size of the play field; the canvas scales to the window. */
export const FIELD = { width: 1280, height: 720 };
/** The hub the wheel turns around. */
export const HUB = { x: 640, y: 370 };
/** How fast the wheel turns, radians per second: one full turn in ten minutes. */
export const TURN_RATE = (Math.PI * 2) / 600;
/** Fixed step the world advances in, seconds. */
export const STEP = 1 / 60;
/** How far, in screen pixels, a click may land from a star and still count. */
export const STAR_HIT = 30;
/** How many constellations make one session. */
export const CONSTELLATION_COUNT = 3;
/** Brightness left after each constellation is lit (1 = full night sky). */
export const DIM_AFTER = [1, 0.78, 0.58, 0.4];
/** Music volume left after each constellation is lit. */
export const QUIET_AFTER = [1, 0.75, 0.5, 0.3];
/** Seconds one slow breath takes to draw in, and to let out. */
export const BREATH_IN = 4;
export const BREATH_OUT = 4;
/** How many slow breaths close the session. */
export const BREATHS = 4;

/**
 * The constellations, each a list of stars in the wheel's own frame (x and y
 * from the hub, before the wheel's turn is applied). The order is the order
 * the player traces them in. Each one is an original shape, named for what a
 * sleepy eye sees in it.
 */
export const CONSTELLATIONS = [
  {
    name: 'The Little Boat',
    line: 'a small boat, adrift on the dark',
    stars: [
      { x: -210, y: 70 },
      { x: -130, y: -30 },
      { x: -50, y: 55 },
      { x: 40, y: -55 },
      { x: 130, y: 35 },
    ],
  },
  {
    name: 'The Sleeping Cat',
    line: 'a cat, curled up tight against the cold',
    stars: [
      { x: -160, y: -70 },
      { x: -90, y: -110 },
      { x: -10, y: -95 },
      { x: 70, y: -50 },
      { x: 120, y: 20 },
      { x: 60, y: 80 },
    ],
  },
  {
    name: 'The Lantern',
    line: 'a paper lantern, still warm from the evening',
    stars: [
      { x: -40, y: -120 },
      { x: 50, y: -70 },
      { x: 70, y: 10 },
      { x: 0, y: 70 },
      { x: -70, y: 10 },
      { x: -50, y: -70 },
    ],
  },
];

/** The soft notes of the lullaby, one per star traced, in order. */
export const LULLABY = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 783.99, 659.25];
/** The low pad chord under each constellation, in hertz. */
export const PAD_CHORDS = [
  [130.81, 196.0, 261.63],
  [116.54, 174.61, 233.08],
  [98.0, 146.83, 196.0],
];
