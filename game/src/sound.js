// The lullaby: soft sine notes and a low pad, all synthesized in the browser,
// nothing fetched. Volume follows the sky: as the session dims, the music
// quiets with it. Audio starts only after the player's first gesture.
import { LULLABY, PAD_CHORDS } from './config.js';

/** Create the sound board. Call `unlock()` from a user gesture. */
export function createSound() {
  let context = null;
  let master = null;
  let padGain = null;
  let padOscillators = [];
  let noteIndex = 0;
  let muted = false;
  let level = 1;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      padGain = context.createGain();
      padGain.gain.value = 0.05;
      padGain.connect(master);
    } catch {
      context = null;
    }
    return context !== null;
  }

  function startPad(chord) {
    if (!context) return;
    stopPad();
    padOscillators = chord.map((frequency) => {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.connect(padGain);
      oscillator.start();
      return oscillator;
    });
  }

  function stopPad() {
    for (const oscillator of padOscillators) {
      try {
        oscillator.stop();
      } catch {
        // Already stopped.
      }
    }
    padOscillators = [];
  }

  return {
    /** True once the audio context exists. */
    get ready() {
      return context !== null;
    },
    get muted() {
      return muted;
    },
    /** Start audio after a gesture, and begin the first chord. */
    unlock() {
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume();
      if (padOscillators.length === 0) startPad(PAD_CHORDS[0]);
    },
    /** Follow the sky's quieting: 1 at the start, lower as the night deepens. */
    setLevel(value) {
      level = value;
      if (master && context) master.gain.setTargetAtTime(muted ? 0 : 0.5 * value, context.currentTime, 0.8);
    },
    /** Silence everything, or bring it back at the current level. */
    setMuted(value) {
      muted = value;
      if (master && context) master.gain.setTargetAtTime(value ? 0 : 0.5 * level, context.currentTime, 0.2);
    },
    /** The next note of the lullaby, for a star just traced. */
    playNote() {
      if (!ensure() || muted) return;
      const frequency = LULLABY[noteIndex % LULLABY.length];
      noteIndex += 1;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, context.currentTime);
      gain.gain.linearRampToValueAtTime(0.22, context.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 2.2);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start();
      oscillator.stop(context.currentTime + 2.4);
    },
    /** A low, soft hum for a star touched out of order: no scolding, just a murmur. */
    playMurmur() {
      if (!ensure() || muted) return;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = 196;
      gain.gain.setValueAtTime(0, context.currentTime);
      gain.gain.linearRampToValueAtTime(0.08, context.currentTime + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 1.2);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start();
      oscillator.stop(context.currentTime + 1.3);
    },
    /** A warm little arpeggio when a constellation lights. */
    playConstellation() {
      if (!ensure() || muted) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => {
        const at = context.currentTime + index * 0.35;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(0.16, at + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, at + 2.0);
        oscillator.connect(gain);
        gain.connect(master);
        oscillator.start(at);
        oscillator.stop(at + 2.2);
      });
    },
    /** Move the pad to the next constellation's chord. */
    nextChord(index) {
      if (!context) return;
      startPad(PAD_CHORDS[index % PAD_CHORDS.length]);
    },
    /** Let the pad fade away as the session ends. */
    fadePad() {
      if (padGain && context) padGain.gain.setTargetAtTime(0.012, context.currentTime, 2.0);
    },
  };
}
