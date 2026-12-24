import { expect, test } from '@playwright/test';

test('winning a level unlocks the next one, and Start goes on to the next one', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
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
  const choose = page.getByRole('button', { name: 'Choose level' });
  const first = page.getByRole('button', { name: /1\. Valley/ });
  const second = page.getByRole('button', { name: /2\. Second/ });
  const towers = page.locator('#towers button');
  const nextLevel = page.getByRole('button', { name: 'Next level' });

  await page.goto('/');
  await choose.click();
  await expect(first).toBeEnabled();
  await expect(second).toBeDisabled();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.locator('#start').click();
  await expect(towers).toHaveCount(3);
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await expect(page.locator('#result')).toContainText('You held the valley!');
  await expect(nextLevel).toBeVisible();
  await page.getByRole('button', { name: 'Main menu' }).click();
  await choose.click();
  await expect(second).toBeEnabled();

  // Remembered on the next visit.
  await page.reload();
  await choose.click();
  await expect(first).toBeEnabled();
  await expect(second).toBeEnabled();
  await expect(page.locator('#level-hint')).toBeHidden();
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  await page.locator('#start').click();
  await expect(towers).toHaveCount(1);
  await expect(towers).toHaveAccessibleName('1: Catapult (100)');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'plain');
  await expect(page.locator('#game canvas')).toHaveCount(1);
  await page.getByRole('button', { name: 'Main menu' }).click();

  await choose.click();
  await first.click();
  await expect(towers).toHaveCount(3);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'jungle');
  await expect(page.locator('#game canvas')).toHaveCount(1);

  // The win message leads straight to the next level, but not on from the last one.
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await nextLevel.click();
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('#wave')).toHaveText('0 / 1');
  await expect(towers).toHaveCount(1);
  await expect(towers).toHaveAccessibleName('1: Catapult (100)');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'plain');
  await page.keyboard.press('Enter');
  await page.clock.runFor(20_000);
  await expect(page.locator('#result')).toContainText('You held the second!');
  await expect(nextLevel).toBeHidden();
  await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();
  expect(errors).toEqual([]);
});
