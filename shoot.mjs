// Take the three screenshots for Starwheel: start, play and end, each a real
// render of the game in Chromium, driven by the game's own ?shot= scenes.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const CHROME = join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');

const root = dirname(fileURLToPath(import.meta.url));
const port = 8131;
const shots = [
  { name: '1-start.jpg', query: '?shot=start&seed=1' },
  { name: '2-play.jpg', query: '?shot=play&seed=1' },
  { name: '3-end.jpg', query: '?shot=end&seed=1' },
];

const server = spawn('node', ['serve.ts', '--port', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise((resolve) => setTimeout(resolve, 1200));

try {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  for (const shot of shots) {
    await page.goto('about:blank');
    await page.goto(`http://localhost:${port}/${shot.query}`);
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
    await page.screenshot({ path: join(root, 'screenshots', shot.name), type: 'jpeg', quality: 82 });
    console.log(`shot ${shot.name} taken`);
  }
  console.log(errors.length === 0 ? 'no console errors' : `CONSOLE ERRORS: ${errors.join(' | ')}`);
  await browser.close();
} finally {
  server.kill();
}
