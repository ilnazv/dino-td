import { expect, type Page, test } from '@playwright/test';
import { waitForGame } from './helpers/game';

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
        { ...valleyLevel, id: 'second', name: 'Second', theme: 'plain', waves: [[{ ...compys(1)}]],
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

  await expect(first).toHaveAccessibleName('1. Valley, play next');
  await expect(second).toHaveAccessibleName('2. Second, locked');
  await page.keyboard.press('Enter');
  await waitForGame(page);
  await expect(towers).toHaveCount(3);
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await expect(page.locator('#result')).toContainText('You held the valley!');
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
  await expect(towers).toHaveAccessibleName('1: Catapult (100)');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'plain');
  await expect(page.locator('#game canvas')).toHaveCount(1);
  await page.getByRole('button', { name: 'Level map' }).click();

  await first.click();
  await waitForGame(page);
  await expect(towers).toHaveCount(3);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'jungle');
  await expect(page.locator('#game canvas')).toHaveCount(1);

  // Winning it again opens nothing, so the map is ready at once.
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await goOn.click();
  await expect(second).toBeFocused();

  // After the last level, a key skips to the end.
  await page.keyboard.press('Enter');
  await waitForGame(page);
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await expect(page.locator('#result')).toContainText('You held the second!');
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
