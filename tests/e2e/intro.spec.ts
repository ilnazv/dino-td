import { expect, type Page, test } from '@playwright/test';
import { levels } from '../../src/data/levels';
import { pretendCard } from './helpers/card';
import { waitForGame } from './helpers/game';
import { expectSilence, expectSound, listen } from './helpers/sound';

// These tests start like a first visit, where nothing is stored yet.
test.use({ storageState: { cookies: [], origins: [] }, viewport: { width: 480, height: 360 } });
// They draw whole films, which takes nearly two minutes without a graphics card.
test.describe.configure({ timeout: 360_000 });

const intro = (page: Page) => page.getByRole('region', { name: 'Intro' });
const valley = (page: Page) => page.getByRole('button', { name: /1\. Valley/ });

/** Lets each picture take this many milliseconds, however long it really takes. The test lets the time run. */
async function setPace(page: Page, wait: number): Promise<void> {
  await page.clock.install({ time: 0 });
  // Otherwise it also runs by itself, and the intro notices how slow the computer of the test really is.
  await page.clock.pauseAt(1000);
  await page.addInitScript((ms) => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), ms);
    // The sound is worked out in real time, which this clock cannot hurry. So here it is never ready.
    window.Worker = class extends EventTarget {
      postMessage() {}
      terminate() {}
    } as unknown as typeof Worker;
  }, wait);
}

async function expectMap(page: Page): Promise<void> {
  await expect(valley(page)).toBeVisible();
  await expect(intro(page)).toBeHidden();
}

/** Lets the time run until the map is there. A slow computer may still be loading the page when it starts to run. */
async function runToMap(page: Page): Promise<void> {
  await expect(async () => {
    await page.clock.runFor(500);
    await expect(valley(page)).toBeVisible({ timeout: 100 });
  }).toPass();
  await expectMap(page);
}

const button = (page: Page, name: string) => intro(page).getByRole('button', { name, exact: true });

/** The same for the start of the intro. */
async function runToPlay(page: Page): Promise<void> {
  await expect(async () => {
    await page.clock.runFor(500);
    await expect(button(page, 'Play')).toBeFocused({ timeout: 100 });
  }).toPass();
  // Until it has finished coming into view.
  await page.clock.runFor(1500);
}

/** Opens the page as a new visitor whose computer needs this many milliseconds for each picture. */
async function visit(page: Page, wait: number): Promise<void> {
  await pretendCard(page, 'Some graphics card');
  await setPace(page, wait);
  await page.goto('/');
  await runToPlay(page);
}

/** The film waits for its sound for eight seconds, and then starts without it. */
const startFilm = (page: Page) => page.clock.runFor(9000);

test('the intro waits for Play as long as it takes, on a reload too', async ({ page }) => {
  await visit(page, 50);
  await expect(page.locator('#menu')).toBeHidden();
  await page.clock.runFor(8000);
  await expect(intro(page).getByRole('status')).toHaveText('Dino TD');
  await page.reload();
  await runToPlay(page);
  await expect(button(page, 'Skip')).toBeHidden();
});

test('the intro leads to Valley, also when skipped', async ({ page }) => {
  await visit(page, 50);
  await page.keyboard.press('Enter');
  await startFilm(page);
  await expect(intro(page).getByRole('status')).toHaveText('We used to ride them.');
  await button(page, 'Skip').click();
  await page.clock.runFor(3000);
  await waitForGame(page);
  await expect(intro(page)).toBeHidden();
  // Its canvas is gone, so that the game has the graphics card for itself.
  await expect(page.locator('#intro canvas')).toHaveCount(0);

  await page.reload();
  await runToMap(page);
});

test('the map can be opened instead of the intro, which then does not come back', async ({
  page,
}) => {
  await visit(page, 50);
  await page.keyboard.press('Escape');
  await expectMap(page);
  await page.reload();
  await runToMap(page);
});

test('a computer that is too slow for the intro goes on to Valley', async ({ page }) => {
  await visit(page, 200);
  await button(page, 'Play').click();
  await expect(async () => {
    await page.clock.runFor(1000);
    await expect(page.locator('#hud')).toBeVisible({ timeout: 100 });
  }).toPass();
  await page.clock.runFor(2000);
  await waitForGame(page);
  await expect(intro(page)).toBeHidden();
});

test('at its end the intro becomes the first level', async ({ page }) => {
  // It draws the whole film, with as few pictures as a computer may that is not too slow for it.
  await visit(page, 70);
  await button(page, 'Play').click();
  for (let i = 0; i < 12; i++) await page.clock.runFor(3000);
  await waitForGame(page);
  await expect(intro(page)).toBeHidden();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#wave')).toHaveText('0 / 10');
});

test('some players come to the map without the intro', async ({ page, browser }) => {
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

test('the map plays the intro again, up to its end, and gets the player back', async ({ page }) => {
  await pretendCard(page, 'Google SwiftShader');
  await setPace(page, 250);
  await page.goto('/');
  await page.clock.runFor(1000);
  const watch = page.getByRole('button', { name: 'Watch the intro' });
  await watch.click();
  await page.clock.runFor(2000);
  await expect(button(page, 'Skip')).toBeVisible();
  await page.keyboard.press('Escape');
  await expectMap(page);

  await watch.click();
  // However slow it is, it goes on for a player who asked for it.
  for (let i = 0; i < 13; i++) await page.clock.runFor(2000);
  await expect(intro(page)).toBeVisible();
  for (let i = 0; i < 6; i++) await page.clock.runFor(2000);
  await expectMap(page);
});

test('the intro is heard from its start, with the volumes of the player', async ({ page }) => {
  // Working out the sound can take long where many tests run at once. The film gives up later here, but still has to wait.
  await page.addInitScript(() => {
    const wait = window.setTimeout;
    window.setTimeout = ((callback: () => void, ms?: number) =>
      wait(callback, ms === 8000 ? 100_000 : ms)) as typeof window.setTimeout;
  });
  await pretendCard(page, 'Google SwiftShader');
  await listen(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Watch the intro' }).click();
  // The music and the effects start together.
  const played = () =>
    page.evaluate(() => window.layers.filter(({ loop }) => !loop).map(({ offset }) => offset));
  await expect
    .poll(async () => (await played()).length, { timeout: 100_000 })
    .toBeGreaterThanOrEqual(2);
  const [music = 9, effects] = await played();
  expect(music).toBeLessThan(1);
  expect(effects).toBe(music);
  await expectSound(page);

  await button(page, 'Sound').click();
  await page.getByRole('button', { name: 'Mute' }).click();
  await expectSilence(page);
  await page.getByRole('button', { name: 'Sound on' }).click();
  await page.keyboard.press('Escape');
  await expectMap(page);
  // The music of the map takes over.
  await expectSound(page);
});

/** Lets the page start for a player who has won every level of the jungle. */
const winJungle = (page: Page) =>
  page.addInitScript(
    (ids) => {
      localStorage.setItem('dino-td.finished-levels', JSON.stringify(ids));
      localStorage.setItem('dino-td.game-version', '1');
    },
    levels.map(({ id }) => id),
  );

test('the first level of the river starts with an intro of its own, but only once', async ({
  page,
}) => {
  await winJungle(page);
  await pretendCard(page, 'Some graphics card');
  await setPace(page, 70);
  await page.goto('/');
  const first = page.getByRole('button', { name: /1\. Last of the Jungle/ });
  const runTo = async (what: () => Promise<void>) =>
    expect(async () => {
      await page.clock.runFor(500);
      await what();
    }).toPass();
  await runTo(() => expect(first).toBeVisible({ timeout: 100 }));

  // The player has clicked on the level, so it does not ask whether to play.
  await first.click();
  await runTo(() => expect(button(page, 'Skip')).toBeVisible({ timeout: 100 }));
  await expect(button(page, 'Play')).toBeHidden();
  await runTo(() =>
    expect(intro(page).getByRole('status')).toHaveText('We took our homes and left.', {
      timeout: 100,
    }),
  );
  for (let i = 0; i < 9; i++) await page.clock.runFor(2000);
  await waitForGame(page);
  await expect(intro(page)).toBeHidden();
  await expect(page.locator('#wave')).toHaveText('0 / 10');

  await page.reload();
  await runTo(() => expect(first).toBeVisible({ timeout: 100 }));
  await first.click();
  await page.clock.runFor(4000);
  await waitForGame(page);
  await expect(intro(page)).toBeHidden();
});

test('the map of the river plays its own intro again', async ({ page }) => {
  await winJungle(page);
  await pretendCard(page, 'Google SwiftShader');
  await page.goto('/');
  await page.getByRole('button', { name: 'Watch the intro' }).click();
  await expect(intro(page).getByRole('status')).toHaveText('We took our homes and left.', {
    timeout: 30_000,
  });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /1\. Last of the Jungle/ })).toBeVisible();
});

for (const { world, level, theme, line } of [
  { world: 'pass', level: 'Snow Line', theme: 'snow-line', line: 'We followed their tracks.' },
  {
    world: 'Hollow',
    level: 'The Way Down',
    theme: 'crater-rim',
    line: 'Somebody had built our home again.',
  },
  {
    world: 'Ashlands',
    level: 'Black Snow',
    theme: 'black-snow',
    line: 'That morning, it was calling them.',
  },
]) {
  test(`the first level of the ${world} starts with an intro of its own, but only once`, async ({
    page,
  }) => {
    await pretendCard(page, 'Some graphics card');
    await setPace(page, 70);
    const runTo = async (what: () => Promise<void>) =>
      expect(async () => {
        await page.clock.runFor(500);
        await what();
      }).toPass();
    const first = page.locator('#places button').first();
    const quick = { timeout: 100 };
    const says = () => expect(intro(page).getByRole('status')).toHaveText(line, quick);
    // The beta begins with its last world, so work backwards to this one.
    const openWorld = async () => {
      await page.goto('/beta/');
      for (const start of ['The Way Down', 'Black Snow', 'Snow Line']) {
        await runTo(() => expect(first).toContainText(start, quick));
        await runTo(() => expect(page.locator('#loading')).not.toHaveAttribute('data-open', quick));
        if (start === level) break;
        await page.locator('#world-before').click();
      }
    };
    await openWorld();
    await first.click();
    await runTo(says);
    await button(page, 'Skip').click();
    await page.clock.runFor(3000);
    await waitForGame(page);
    await expect(intro(page)).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

    await openWorld();
    await page.getByRole('button', { name: 'Watch the intro' }).click();
    await runTo(says);
    await page.keyboard.press('Escape');
    await runTo(() => expect(first).toBeVisible(quick));
    await first.click();
    await page.clock.runFor(4000);
    await waitForGame(page);
    await expect(intro(page)).toBeHidden();
  });
}
