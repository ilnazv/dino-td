import { expect, type Page, test } from '@playwright/test';
import { leaveGame, waitForGame } from './helpers/game';
import { expectRoomForPlaces } from './helpers/map';

/** Opens a game with two short levels, in which time only runs when the test says so. */
async function openTwoLevels(page: Page): Promise<void> {
  // Run time forward instead of watching the dino walk, drawing only five times per game second.
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 200);
  });
  // Two levels, the first of which is won in seconds: its only dino costs one life.
  await page.route('**/src/data/levels.ts', async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const body = source.replace(
      /export const levels\b[^;]*;/,
      `export const levels = [
        { ...valleyLevel, waves: [[{ ...compys(1)}]] },
        { ...valleyLevel, id: 'second', name: 'Second', theme: 'plain', teaches: 'stoneNet', waves: [[{ ...compys(1)}]],
          map: { ...valley, id: 'second', obstacles: [], path: [{ x: 0, y: 4 }, { x: 13, y: 4 }] },
          towers: [catapult] },
      ];`,
    );
    expect(body).not.toBe(source);
    await route.fulfill({ response, body });
  });
  await page.goto('/');
}

/** Wins the first level and goes back to the map. */
async function winFirstOfTwo(page: Page): Promise<void> {
  await openTwoLevels(page);
  await page.keyboard.press('Enter');
  await waitForGame(page);
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await page.getByRole('button', { name: 'Continue' }).click();
}

test('winning a level opens the next one on the map, once', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openTwoLevels(page);
  const first = page.getByRole('button', { name: /1\. Valley/ });
  const second = page.getByRole('button', { name: /2\. Second/ });
  const towers = page.locator('#towers button');
  const goOn = page.getByRole('button', { name: 'Continue' });
  const unlocked = page.locator('#unlocked');
  const lesson = page.locator('#lesson');

  await expect(first).toHaveAccessibleName('1. Valley, play next');
  await expect(second).toHaveAccessibleName('2. Second, locked');
  await page.keyboard.press('Enter');
  await waitForGame(page);
  await expect(towers).toHaveCount(3);
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await expect(page.locator('#result')).toContainText('You held the valley!');
  // The win message shows what it unlocked: both upgrades and the dinos they are good against.
  await expect(unlocked).toContainText('Unlocked: Stone rain');
  await expect(unlocked).toContainText('Upgrades of the catapult');
  await expect(unlocked).toContainText('Net of stones');
  await expect(unlocked).toContainText('Twin rockslide');
  await expect(unlocked.getByRole('img', { name: 'Compy' })).toBeVisible();
  await goOn.click();
  // It stays locked until its clouds part.
  await expect(first).toHaveAccessibleName('1. Valley, won');
  await expect(second).toHaveAccessibleName('2. Second, locked');
  await page.clock.runFor(1_000);
  await expect(second).toHaveAccessibleName('2. Second, locked');
  await page.clock.runFor(10_000);
  await expect(second).toHaveAccessibleName('2. Second, play next');
  await expect(second).toBeFocused();

  // Remembered on the next visit.
  await page.reload();
  await expect(first).toHaveAccessibleName('1. Valley, won');
  await expect(second).toHaveAccessibleName('2. Second, play next');

  await page.keyboard.press('Enter');
  await waitForGame(page);
  await expect(towers).toHaveCount(1);
  await expect(towers).toHaveAttribute('aria-label', '1: Catapult (40)');
  await expect(lesson).toContainText('Try Stone rain');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'plain');
  await expect(page.locator('#game canvas')).toHaveCount(1);
  await leaveGame(page);

  await first.click();
  await waitForGame(page);
  await expect(towers).toHaveCount(3);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'jungle');
  await expect(page.locator('#game canvas')).toHaveCount(1);

  // Winning it again opens nothing, so the map is ready at once.
  await expect(lesson).toBeHidden();
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await expect(page.locator('#result')).toContainText('You held the valley!');
  await expect(unlocked).toBeHidden();
  await goOn.click();
  await expect(second).toBeFocused();

  // After the last level, a key skips to the end.
  await page.keyboard.press('Enter');
  await waitForGame(page);
  await expect(lesson).toBeVisible();
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await expect(lesson).toBeHidden();
  await expect(page.locator('#result')).toContainText('You held the second!');
  await expect(unlocked).toBeHidden();
  await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();
  await goOn.click();
  const hint = page.locator('#place-hint');
  await expect(hint).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(hint).toHaveText('You won every level on this map!');
  await expect(second).toHaveAccessibleName('2. Second, won');
  await expect(page.locator('#hud')).toBeHidden();
  expect(errors).toEqual([]);
});

test('once a game is over, it is restarted without a question', async ({ page }) => {
  await openTwoLevels(page);
  await page.keyboard.press('Enter');
  await waitForGame(page);
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await expect(page.locator('#result')).toContainText('You held the valley!');
  await page.locator('#restart-level').click();
  await page.clock.runFor(400);
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('#wave')).toHaveText(/^0 /);
});

test('with less motion, the next level is open at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await winFirstOfTwo(page);
  await expect(page.getByRole('button', { name: /2\. Second/ })).toBeFocused();
});

test('a click on the opening level skips to its game', async ({ page }) => {
  await winFirstOfTwo(page);
  const second = page.getByRole('button', { name: /2\. Second/ });
  await expect(second).toHaveAccessibleName('2. Second, locked');
  // It counts as disabled, so Playwright would wait for it.
  await second.click({ force: true });
  await expect(page.locator('#towers button')).toHaveCount(1);
});

test('the hint before the first wave shows all of the branch in a low window', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.addInitScript(() =>
    localStorage.setItem('dino-td.finished-levels', JSON.stringify(['valley'])),
  );
  await page.goto('/');
  await page.getByRole('button', { name: /2\. Horseshoe/ }).click();
  await waitForGame(page);
  const lesson = page.locator('#lesson');
  await expect(lesson).toContainText('Try Stone rain');
  const card = await lesson.boundingBox();
  const dino = await lesson.getByRole('img', { name: 'Compy' }).boundingBox();
  if (!card || !dino) throw new Error('Nothing is shown');
  expect(dino.y).toBeGreaterThan(card.y);
  expect(dino.y + dino.height).toBeLessThan(card.y + card.height);
});

/** Adds levels to the game until the map is full. */
async function fillMap(page: Page): Promise<void> {
  await page.route('**/src/data/levels.ts', async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const names = ['Loop'];
    const added = names.map((name) => `{ ...valleyLevel, id: '${name}', name: '${name}' }`);
    const body = source.replace(
      /export const levels\b[^;]*;/,
      `export const levels = [valleyLevel, horseshoeLevel, switchbackLevel, stampedeLevel, waterholeLevel, narrowsLevel, serpentLevel, ${added.join()},
        crossingLevel, spiralLevel];`,
    );
    expect(body).not.toBe(source);
    await route.fulfill({ response, body });
  });
}

for (const [width, height] of [
  [1280, 720],
  [800, 600],
] as const) {
  test(`ten places fit in a window of ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await fillMap(page);
    await page.goto('/');
    await expectRoomForPlaces(page, 10);
  });
}
