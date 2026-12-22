import { expect, test } from '@playwright/test';

test('the map loads and responds to mouse and keyboard', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');
  const canvas = page.locator('#game');
  const selected = page.locator('#selected');
  const pause = page.locator('#pause');

  // The camera starts over the middle of the map.
  await canvas.click();
  await expect(selected).toHaveText(/^\d+, \d+$/);
  const centreTile = await selected.textContent();
  await page.keyboard.press('Escape');
  await expect(selected).toHaveText('none');

  // After panning, the same spot on screen is a different tile.
  await page.keyboard.down('d');
  await page.waitForTimeout(500);
  await page.keyboard.up('d');
  await canvas.click();
  await expect(selected).toHaveText(/^\d+, \d+$/);
  await expect(selected).not.toHaveText(centreTile ?? '');
  await canvas.click({ button: 'right' });
  await expect(selected).toHaveText('none');

  // Shortcuts still work after the button that was clicked becomes disabled.
  await expect(pause).toBeDisabled();
  await page.locator('#start-wave').click();
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await expect(page.locator('#start-wave')).toBeDisabled();
  await page.keyboard.press('Space');
  await expect(pause).toHaveText('Resume');
  await pause.click();
  await expect(pause).toHaveText('Pause');

  expect(errors).toEqual([]);
});

test('a spear thrower can be picked, placed and cancelled', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('#game');
  const money = page.locator('#money');
  const selected = page.locator('#selected');
  const spear = page.getByRole('button', { name: /Spear thrower/ });

  // The middle of the map is grass. The tower stays picked, but the tile is now taken.
  await page.keyboard.press('1');
  await expect(spear).toHaveAttribute('aria-pressed', 'true');
  await canvas.click();
  await expect(money).toHaveText('100');
  await canvas.click();
  await expect(money).toHaveText('100');
  await expect(selected).toHaveText('none');

  // Once cancelled, clicking selects tiles again.
  await canvas.click({ button: 'right' });
  await expect(spear).toHaveAttribute('aria-pressed', 'false');
  await canvas.click();
  await expect(selected).toHaveText(/^\d+, \d+$/);

  // Clicking the button must not stop Enter from starting a wave.
  await spear.click();
  await expect(spear).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await expect(spear).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(spear).toHaveAttribute('aria-pressed', 'false');
});

test('an undefended game is lost and can be played again', async ({ page }) => {
  // Drawing is the slow part of running time forward, above all on CI, which has no graphics card.
  // So draw a small picture, only five times per game second. The simulation still takes every step.
  await page.setViewportSize({ width: 480, height: 360 });
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 200);
  });
  await page.goto('/');
  const result = page.locator('#result');
  const start = page.locator('#start-wave');

  for (let wave = 1; wave <= 3; wave++) {
    await expect(start).toBeEnabled();
    await expect(result).toBeHidden();
    await page.keyboard.press('Enter');
    await expect(page.locator('#wave')).toHaveText(`${wave} / 10`);
    await page.clock.runFor(20_000);
  }

  await expect(result).toContainText('The dinos got through.');
  await expect(page.locator('#lives')).toHaveText('0');
  await page.locator('#restart').click();
  await expect(result).toBeHidden();
  await expect(page.locator('#lives')).toHaveText('20');
  await expect(page.locator('#wave')).toHaveText('0 / 10');
  await expect(start).toBeEnabled();
});
