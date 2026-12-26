import { expect, test } from '@playwright/test';
import { startGame } from './helpers/game';

test('a boss is announced, and its health is shown while it is on the map', async ({ page }) => {
  // Run time forward instead of watching the wave, drawing only five times per game second.
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 200);
  });
  // The first level has only the boss.
  await page.route('**/src/data/levels.ts', async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const body = source.replace(
      /export const levels\b[^;]*;/,
      `export const levels = [
        { ...valleyLevel, waves: [[{ enemy: broodMother, count: 1, start: 0, interval: 0 }]] },
      ];`,
    );
    expect(body).not.toBe(source);
    await route.fulfill({ response, body });
  });
  await startGame(page);

  const announcement = page.locator('#announcement');
  await expect(announcement).toContainText('Boss: Brood Mother');
  await expect(announcement.getByRole('img', { name: 'Brood Mother' })).toBeVisible();

  const boss = page.locator('#boss');
  const health = page.getByRole('meter', { name: 'Brood Mother' });
  await expect(boss).toBeHidden();
  await page.keyboard.press('Enter');
  await page.clock.runFor(1000);
  await expect(boss).toBeHidden();
  await page.clock.runFor(10_000);
  await expect(boss).toContainText('Brood Mother');
  await expect(health).toHaveAttribute('value', '100');

  // Nothing stops her, so she gets through.
  await page.clock.runFor(120_000);
  await expect(boss).toBeHidden();
  await expect(page.locator('#lives')).toHaveText('10');
});
