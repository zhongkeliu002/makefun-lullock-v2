// Play Starwheel end to end in Chromium, for real: start, trace all three
// constellations by clicking the next star, touch one wrong star on the way,
// and wait for the breathing to finish. Fails on any console error.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const CHROME = join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const root = dirname(fileURLToPath(import.meta.url));
const port = 8133;
const VIEW = { width: 1280, height: 800 };

const server = spawn('node', ['serve.ts', '--port', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise((resolve) => setTimeout(resolve, 1200));

const failures = [];
try {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: VIEW });
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('favicon')) failures.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => failures.push(`pageerror: ${String(error)}`));
  page.on('requestfailed', (request) => failures.push(`request failed: ${request.url()}`));

  await page.goto(`http://localhost:${port}/?debug=1&seed=1`);
  await page.waitForFunction(() => window.__starwheel !== undefined, null, { timeout: 10000 });
  await page.waitForTimeout(600);

  // Start the game with a click in the middle of the title screen.
  await page.mouse.click(VIEW.width / 2, VIEW.height / 2);
  await page.waitForTimeout(300);
  let state = await page.evaluate(() => window.__starwheel.sky.state);
  if (state.constellation !== 0 || state.breathing) failures.push('game did not start on click');

  // Trace all three constellations, one wrong touch per constellation first.
  for (let constellation = 0; constellation < 3; constellation += 1) {
    const total = await page.evaluate(() => window.__starwheel.sky.state.constellation);
    if (total !== constellation) failures.push(`expected constellation ${constellation}, got ${total}`);
    // Wrong star first: click the last star of this constellation, which is never next yet.
    const wrong = await page.evaluate(() => {
      const w = window.__starwheel;
      const s = w.sky.state;
      const lastIndex = w.CONSTELLATIONS[s.constellation].stars.length - 1;
      const at = w.starScreen(s, lastIndex);
      return { x: at.x, y: at.y };
    });
    const before = await page.evaluate(() => window.__starwheel.sky.state.traced);
    await page.mouse.click((wrong.x / 1280) * VIEW.width, (wrong.y / 720) * VIEW.height);
    await page.waitForTimeout(150);
    const afterWrong = await page.evaluate(() => window.__starwheel.sky.state.traced);
    if (afterWrong !== before) failures.push('wrong star advanced the trace');
    // Now trace the constellation in order.
    for (let guard = 0; guard < 40; guard += 1) {
      const info = await page.evaluate(() => {
        const w = window.__starwheel;
        const s = w.sky.state;
        if (s.breathing || s.done) return null;
        const next = w.nextStar(s);
        const at = w.starScreen(s, next);
        return { x: at.x, y: at.y, constellation: s.constellation, traced: s.traced };
      });
      if (info === null) break;
      if (info.constellation !== constellation) break;
      await page.mouse.click((info.x / 1280) * VIEW.width, (info.y / 720) * VIEW.height);
      await page.waitForTimeout(120);
    }
  }

  state = await page.evaluate(() => window.__starwheel.sky.state);
  if (!state.breathing) failures.push('breathing did not start after the third constellation');
  const dim = await page.evaluate(() => window.__starwheel.brightness(window.__starwheel.sky.state));
  if (dim > 0.45) failures.push(`sky did not dim enough by breathing (brightness ${dim})`);

  // Let the four breaths run out (4 x 8 s) and check the session ends.
  let done = false;
  for (let waited = 0; waited < 45000 && !done; waited += 2000) {
    await page.waitForTimeout(2000);
    const progress = await page.evaluate(() => {
      const s = window.__starwheel.sky.state;
      return { breathsDone: s.breathsDone, breathTime: s.breathTime.toFixed(1), done: s.done, breathing: s.breathing };
    });
    console.log(`breathing progress: ${JSON.stringify(progress)}`);
    done = progress.done;
  }
  if (!done) failures.push('breathing did not finish within 45 s');
  state = await page.evaluate(() => window.__starwheel.sky.state);
  console.log(`done: breaths ${state.breathsDone}/4, message "${state.message}"`);

  // Begin again from the done screen.
  await page.mouse.click(VIEW.width / 2, VIEW.height / 2);
  await page.waitForTimeout(300);
  state = await page.evaluate(() => window.__starwheel.sky.state);
  if (state.constellation !== 0 || state.traced !== 0 || state.breathing) failures.push('restart did not reset the session');

  // Keyboard path: arrows move the cursor, Space traces the star it rests on.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Space');
  await page.waitForTimeout(150);
  state = await page.evaluate(() => window.__starwheel.sky.state);
  if (state.traced < 1) failures.push('keyboard trace did not work');

  await browser.close();
} finally {
  server.kill();
}

if (failures.length === 0) console.log('PLAYTHROUGH OK: no console errors, full session played end to end');
else {
  console.log('FAILURES:');
  for (const failure of failures) console.log(`  - ${failure}`);
  process.exitCode = 1;
}
