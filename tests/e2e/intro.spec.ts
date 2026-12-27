import { expect, type Page, test } from '@playwright/test';
import { waitForGame } from './helpers/game';
import { expectSilence, expectSound, listen } from './helpers/sound';

// These tests start like a first visit, where nothing is stored yet.
test.use({ storageState: { cookies: [], origins: [] }, viewport: { width: 480, height: 360 } });

const intro = (page: Page) => page.getByRole('region', { name: 'Intro' });
const valley = (page: Page) => page.getByRole('button', { name: /1\. Valley/ });

/** Tells the page which graphics card it has, as CI has none. */
async function pretendCard(page: Page, card: string): Promise<void> {
  await page.addInitScript((name) => {
    const { prototype } = WebGL2RenderingContext;
    const original = prototype.getParameter;
    const UNMASKED_RENDERER = 0x9246;
    prototype.getParameter = function (key) {
      return key === UNMASKED_RENDERER ? name : original.call(this, key);
    };
  }, card);
}

/** Lets each picture take this many milliseconds, however long it really takes. The test lets the time run. */
async function setPace(page: Page, wait: number): Promise<void> {
  await page.clock.install({ time: 0 });
  // Otherwise it also runs by itself, and the intro notices how slow the computer of the test really is.
  await page.clock.pauseAt(1000);
  await page.addInitScript((ms) => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), ms);
  }, wait);
}

async function expectMap(page: Page): Promise<void> {
  await expect(valley(page)).toBeVisible();
  await expect(intro(page)).toBeHidden();
}

test('the intro greets a new visitor once, and Skip ends it', async ({ page }) => {
  await pretendCard(page, 'Some graphics card');
  await setPace(page, 50);
  await page.goto('/');
  await page.clock.runFor(1500);
  await expect(intro(page)).toBeVisible();
  await expect(page.locator('#menu')).toBeHidden();
  await intro(page).getByRole('button', { name: 'Skip' }).click();
  await expectMap(page);
  // Its canvas is gone, so that the map and the game have the graphics card for themselves.
  await expect(page.locator('#intro canvas')).toHaveCount(0);

  await page.reload();
  await page.clock.runFor(1500);
  await expectMap(page);
});

test('a computer that is too slow for the intro goes on to the map', async ({ page }) => {
  await pretendCard(page, 'Some graphics card');
  await setPace(page, 200);
  await page.goto('/');
  await expect(async () => {
    await page.clock.runFor(1000);
    await expect(valley(page)).toBeVisible({ timeout: 100 });
  }).toPass();
  await expectMap(page);
});

test('the intro does not start by itself for some players', async ({ page, browser }) => {
  // One without a graphics card.
  await pretendCard(page, 'Google SwiftShader');
  await page.goto('/');
  await expectMap(page);

  // One who wants less motion, and one who has won a level before there was an intro.
  for (const player of ['calm', 'winner']) {
    const context = await browser.newContext({
      reducedMotion: player === 'calm' ? 'reduce' : 'no-preference',
    });
    const other = await context.newPage();
    await pretendCard(other, 'Some graphics card');
    if (player === 'winner') {
      await other.addInitScript(() =>
        localStorage.setItem('dino-td.finished-levels', '["valley"]'),
      );
    }
    await other.goto(page.url());
    await expectMap(other);
    await context.close();
  }
});

test('the map plays the intro again, up to a Play button that starts Valley', async ({ page }) => {
  await pretendCard(page, 'Google SwiftShader');
  await setPace(page, 250);
  await page.goto('/');
  await page.clock.runFor(1000);
  const watch = page.getByRole('button', { name: 'Watch the intro' });
  await watch.click();
  await page.clock.runFor(2000);
  await expect(intro(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expectMap(page);

  await watch.click();
  // However slow it is, it goes on to its end for a player who asked for it.
  for (let i = 0; i < 14; i++) await page.clock.runFor(2000);
  await expect(intro(page).getByRole('button', { name: 'Skip' })).toBeHidden();
  await expect(intro(page).getByRole('button', { name: 'Level map' })).toBeVisible();
  await expect(intro(page).getByRole('button', { name: 'Play' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.clock.runFor(3000);
  await waitForGame(page);
  await expect(intro(page)).toBeHidden();
  await expect(page.locator('#menu')).toBeHidden();
  // The key that pressed Play started no wave.
  await expect(page.locator('#wave')).toHaveText('0 / 10');
});

test('the first click turns the sound on in the middle of the intro, at the right place', async ({
  page,
}) => {
  await pretendCard(page, 'Google SwiftShader');
  await listen(page);
  await page.goto('/');
  // Opens it without a click, as on a first visit, so that no sound is allowed yet.
  await page.locator('#watch-intro').evaluate((button: HTMLElement) => button.click());
  await expect(intro(page)).toBeVisible();
  await expect(intro(page).getByRole('status')).toHaveText('We used to ride them.');
  expect(await page.evaluate(() => window.heard.length)).toBe(0);

  await page.mouse.click(200, 150);
  await expect(intro(page)).toBeVisible();
  // The music and the effects, from where the film is.
  const played = () => page.evaluate(() => window.layers.map(({ offset }) => offset));
  await expect.poll(played).not.toEqual([]);
  const [music = 0, effects] = await played();
  expect(music).toBeGreaterThan(1);
  expect(effects).toBe(music);

  await intro(page).getByRole('button', { name: 'Sound', exact: true }).click();
  await page.getByRole('button', { name: 'Mute' }).click();
  await expectSilence(page);
  await page.getByRole('button', { name: 'Sound on' }).click();
  await page.keyboard.press('Escape');
  await expectMap(page);
  // The music of the map takes over.
  await expectSound(page);
});
