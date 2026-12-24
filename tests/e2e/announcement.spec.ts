import { expect, test } from '@playwright/test';
import { startGame } from './helpers/game';

test('each wave is announced until it starts', async ({ page }) => {
  // Run time forward instead of watching the wave, drawing only five times per game second.
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 200);
  });
  await startGame(page);
  const announcement = page.locator('#announcement');
  const row = announcement.locator('tbody tr');

  await expect(announcement).toContainText('Next: wave 1');
  await expect(row).toHaveCount(1);
  await expect(row.locator('th, td')).toHaveText(['× 6', '20', '2.2', '0', '1', '2']);
  await expect(row.getByRole('img', { name: 'Compy' })).toBeVisible();

  // Pointing at an icon says what it means.
  const armor = announcement.getByRole('columnheader', { name: /Armor/ });
  await expect(armor).toBeVisible();
  await armor.hover();
  const tip = await armor.evaluate((cell) => getComputedStyle(cell, '::after').content);
  expect(tip).toContain('Armor: taken off every hit');

  await page.keyboard.press('Enter');
  await expect(announcement).toBeHidden();
  await page.clock.runFor(20_000);
  await expect(announcement).toContainText('Next: wave 2');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('× 12');
});
