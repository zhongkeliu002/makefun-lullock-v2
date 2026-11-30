// The painting: a deep blue night, a slow wheel of stars, the constellation
// being traced in soft gold, and the breathing circle at the end. Everything
// is drawn from the sky's state, so the same frame can be staged for a
// screenshot or played live.
import { BREATH_IN, CONSTELLATIONS, FIELD, HUB } from './config.js';
import { breathPhase, brightness, currentConstellation, nextStar, starScreen } from './sky.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_BREATHING = 2;
export const SCREEN_DONE = 3;

/** Soft colours for the night. */
const INK = {
  skyTop: [16, 22, 48],
  skyBottom: [38, 34, 66],
  star: '214, 226, 255',
  gold: '244, 214, 140',
  text: '232, 230, 244',
  faint: '168, 172, 205',
};

function mix(color, target, amount) {
  return color.map((value, index) => Math.round(value + (target[index] - value) * amount));
}

function rgba(color, alpha) {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
}

/** Create the painter for a canvas. */
export function createRenderer(canvas) {
  const context = canvas.getContext('2d');

  function fit() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(canvas.clientWidth * ratio);
    canvas.height = Math.floor(canvas.clientHeight * ratio);
    context.setTransform((canvas.width / FIELD.width) * 1, 0, 0, (canvas.height / FIELD.height) * 1, 0, 0);
  }

  function paintSky(state) {
    const dim = brightness(state);
    const top = mix(INK.skyTop, [6, 7, 16], 1 - dim);
    const bottom = mix(INK.skyBottom, [10, 10, 22], 1 - dim);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, rgba(top, 1));
    gradient.addColorStop(1, rgba(bottom, 1));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // The faint wheel: three rings and the hub, turning with the sky.
    context.save();
    context.translate(HUB.x, HUB.y);
    context.rotate(state.angle);
    context.strokeStyle = `rgba(214, 226, 255, ${0.05 * dim})`;
    context.lineWidth = 1;
    for (const radius of [120, 210, 300]) {
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();

    // The background stars, twinkling gently.
    for (const star of state.background) {
      const glow = 0.35 + 0.3 * Math.sin(state.time * star.twinkleSpeed + star.twinkle);
      context.fillStyle = `rgba(${INK.star}, ${glow * dim})`;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }

    // The North Star at the hub, steady while the wheel turns around it.
    context.fillStyle = `rgba(${INK.star}, ${0.9 * dim})`;
    context.beginPath();
    context.arc(HUB.x, HUB.y, 4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = `rgba(${INK.star}, ${0.35 * dim})`;
    context.lineWidth = 1;
    context.beginPath();
    context.arc(HUB.x, HUB.y, 9, 0, Math.PI * 2);
    context.stroke();
  }

  function paintConstellation(state, cursor, pointer) {
    const dim = brightness(state);
    const constellation = currentConstellation(state);
    const positions = constellation.stars.map((_, index) => starScreen(state, index));
    const next = nextStar(state);

    // The faint guide: dotted lines between the stars not yet traced.
    context.save();
    context.setLineDash([2, 7]);
    context.strokeStyle = `rgba(${INK.gold}, ${0.28 * dim})`;
    context.lineWidth = 1.5;
    context.beginPath();
    for (let index = 0; index < positions.length - 1; index += 1) {
      context.moveTo(positions[index].x, positions[index].y);
      context.lineTo(positions[index + 1].x, positions[index + 1].y);
    }
    context.stroke();
    context.restore();

    // The traced path, in soft gold.
    if (state.traced > 0) {
      context.strokeStyle = `rgba(${INK.gold}, ${0.85 * dim})`;
      context.lineWidth = 2.5;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(positions[0].x, positions[0].y);
      for (let index = 1; index <= state.traced && index < positions.length; index += 1) {
        context.lineTo(positions[index].x, positions[index].y);
      }
      context.stroke();
    }

    // The stars themselves.
    for (let index = 0; index < positions.length; index += 1) {
      const at = positions[index];
      const traced = index < state.traced;
      const isNext = index === next;
      const pulse = isNext ? 0.6 + 0.4 * Math.sin(state.time * 1.6) : 0.55;
      const radius = traced ? 7 : isNext ? 9 : 5;
      if (isNext) {
        context.fillStyle = `rgba(${INK.gold}, ${0.16 * pulse * dim})`;
        context.beginPath();
        context.arc(at.x, at.y, 26, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = traced
        ? `rgba(${INK.gold}, ${0.95 * dim})`
        : `rgba(${INK.star}, ${pulse * dim})`;
      context.beginPath();
      context.arc(at.x, at.y, radius, 0, Math.PI * 2);
      context.fill();
      if (index === cursor && !state.breathing) {
        context.strokeStyle = `rgba(${INK.text}, ${0.5 * dim})`;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(at.x, at.y, radius + 8, 0, Math.PI * 2);
        context.stroke();
      }
    }

    // The pointer's soft halo, so a mouse player sees where they are.
    if (pointer.x >= 0) {
      context.fillStyle = `rgba(${INK.text}, ${0.08 * dim})`;
      context.beginPath();
      context.arc(pointer.x, pointer.y, 14, 0, Math.PI * 2);
      context.fill();
    }

    // The constellation's name and the gentle line under it.
    context.textAlign = 'center';
    context.fillStyle = `rgba(${INK.text}, ${0.92 * dim})`;
    context.font = '32px Georgia, serif';
    context.fillText(constellation.name, FIELD.width / 2, 74);
    context.fillStyle = `rgba(${INK.faint}, ${0.75 * dim})`;
    context.font = 'italic 18px Georgia, serif';
    context.fillText(constellation.line, FIELD.width / 2, 104);

    // The progress: three small moons, one lit per finished constellation.
    for (let index = 0; index < CONSTELLATIONS.length; index += 1) {
      const x = FIELD.width / 2 - 30 + index * 30;
      context.fillStyle = index < state.constellation ? `rgba(${INK.gold}, 0.9)` : `rgba(${INK.text}, ${0.25 * dim})`;
      context.beginPath();
      context.arc(x, 132, 6, 0, Math.PI * 2);
      context.fill();
    }
  }

  function paintBreathing(state) {
    const dim = brightness(state);
    const phase = breathPhase(state);
    const ease = phase.inhaling
      ? 0.5 - 0.5 * Math.cos(Math.PI * phase.progress)
      : 0.5 + 0.5 * Math.cos(Math.PI * phase.progress);
    const radius = 46 + ease * 74;
    const words = state.done ? 'Sleep well.' : phase.inhaling ? 'breathe in…' : 'breathe out…';

    context.textAlign = 'center';
    context.fillStyle = `rgba(${INK.text}, ${0.9 * dim})`;
    context.font = '30px Georgia, serif';
    context.fillText('The sky is dark now. Rest.', FIELD.width / 2, 120);

    context.strokeStyle = `rgba(${INK.gold}, ${0.5 * dim})`;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(FIELD.width / 2, FIELD.height / 2, radius, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = `rgba(${INK.gold}, ${0.12 * dim})`;
    context.beginPath();
    context.arc(FIELD.width / 2, FIELD.height / 2, radius, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = `rgba(${INK.text}, ${0.95 * dim})`;
    context.font = 'italic 26px Georgia, serif';
    context.fillText(words, FIELD.width / 2, FIELD.height / 2 + 9);

    if (!state.done) {
      context.fillStyle = `rgba(${INK.faint}, ${0.7 * dim})`;
      context.font = '17px Georgia, serif';
      context.fillText(`breath ${state.breathsDone + 1} of 4`, FIELD.width / 2, FIELD.height / 2 + 170);
    }
  }

  function paintTitle(state) {
    context.textAlign = 'center';
    context.fillStyle = `rgba(${INK.text}, 0.95)`;
    context.font = '58px Georgia, serif';
    context.fillText('Starwheel', FIELD.width / 2, 250);
    context.fillStyle = `rgba(${INK.faint}, 0.85)`;
    context.font = 'italic 22px Georgia, serif';
    context.fillText('a lullaby constellation puzzle', FIELD.width / 2, 292);
    context.fillStyle = `rgba(${INK.text}, 0.8)`;
    context.font = '19px Georgia, serif';
    context.fillText('Trace the stars of three sleepy constellations.', FIELD.width / 2, 360);
    context.fillText('Each one you light dims the sky and quiets the song,', FIELD.width / 2, 390);
    context.fillText('until only the breathing is left.', FIELD.width / 2, 420);
    context.fillStyle = `rgba(${INK.gold}, ${0.6 + 0.4 * Math.sin(state.time * 1.2)})`;
    context.font = '22px Georgia, serif';
    context.fillText('click, or press Space, to begin', FIELD.width / 2, 500);
    context.fillStyle = `rgba(${INK.faint}, 0.6)`;
    context.font = '15px Georgia, serif';
    context.fillText('arrow keys move between stars · Space traces one · M mutes the song', FIELD.width / 2, 560);
  }

  function paintDone(state) {
    context.textAlign = 'center';
    context.fillStyle = `rgba(${INK.text}, 0.9)`;
    context.font = '40px Georgia, serif';
    context.fillText('Sleep well.', FIELD.width / 2, 300);
    context.fillStyle = `rgba(${INK.faint}, 0.8)`;
    context.font = 'italic 20px Georgia, serif';
    context.fillText('The wheel has stopped. The night is yours.', FIELD.width / 2, 344);
    context.fillStyle = `rgba(${INK.gold}, ${0.6 + 0.4 * Math.sin(state.time * 1.2)})`;
    context.font = '20px Georgia, serif';
    context.fillText('click, or press Space, to begin again', FIELD.width / 2, 430);
  }

  function paintMessage(state, screen) {
    if (screen === SCREEN_TITLE || screen === SCREEN_DONE) return;
    context.textAlign = 'center';
    context.fillStyle = `rgba(${INK.faint}, ${0.75 * brightness(state)})`;
    context.font = 'italic 17px Georgia, serif';
    context.fillText(state.message, FIELD.width / 2, FIELD.height - 34);
    context.fillStyle = `rgba(${INK.faint}, 0.45 * brightness(state)})`;
    context.font = '14px Georgia, serif';
    context.fillText('M mutes the song', FIELD.width - 90, FIELD.height - 34);
  }

  return {
    fit,
    /** Paint one frame of the given screen. */
    draw(state, screen, cursor, pointer) {
      fit();
      paintSky(state);
      if (screen === SCREEN_TITLE) paintTitle(state);
      else if (screen === SCREEN_PLAY) paintConstellation(state, cursor, pointer);
      else if (screen === SCREEN_BREATHING) paintBreathing(state);
      else if (screen === SCREEN_DONE) {
        paintBreathing(state);
        paintDone(state);
      }
      paintMessage(state, screen);
    },
  };
}
