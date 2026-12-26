import { expect, test } from '@playwright/test';
import { startGame } from './helpers/game';

test('pointing at the button for the next wave shows which dinos come', async ({ page }) => {
  // Run time forward instead of watching the wave, drawing only five times per game second.
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 200);
  });
  await startGame(page);
  const start = page.locator('#start-wave');
  const tip = page.locator('#start-tip');
  const dinos = tip.getByRole('listitem');

  // Only pointing at the button shows it.
  await expect(tip).toBeHidden();
  await start.hover();
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('Next: wave 1');
  await expect(dinos).toHaveText(['5 × Compy']);
  await expect(dinos.locator('img')).toBeVisible();
  await expect(tip).toBeInViewport({ ratio: 1 });

  await page.keyboard.press('Enter');
  await expect(tip).toContainText('Next: wave 2');
  await expect(tip).toContainText(/Start now for \+\d+ money/);
  await expect(dinos).toHaveText(['8 × Compy']);
});
