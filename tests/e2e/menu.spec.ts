import { expect, test } from '@playwright/test';
import { GRASS, startGame } from './helpers/game';

test('the game opens on the main menu, and Start starts it', async ({ page }) => {
  await page.goto('/');
  const start = page.getByRole('button', { name: 'Start', exact: true });
  await expect(start).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();

  // The keys of the game do nothing behind the menu. Enter would press the focused button.
  await start.blur();
  await page.keyboard.press('Enter');
  await page.keyboard.press('1');

  await start.click();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#wave')).toHaveText('0 / 10');
  await expect(page.getByRole('button', { name: /Spear thrower/ })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('Enter alone starts the game, without starting a wave', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#start')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#wave')).toHaveText('0 / 10');
});

test('only the first level can be chosen before any is won', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Choose level' }).click();
  const levels = page.locator('#level-list button');
  await expect(levels).toHaveCount(5);
  await expect(levels.and(page.locator(':enabled'))).toHaveText(['1. Valley']);
  await expect(page.locator('#level-hint')).toBeVisible();

  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.locator('#start')).toBeVisible();
  await page.getByRole('button', { name: 'Choose level' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#start')).toBeVisible();

  await page.getByRole('button', { name: 'Choose level' }).click();
  await levels.first().click();
  await expect(page.locator('#hud')).toBeVisible();
});

test('a running game can be restarted or left for the main menu', async ({ page }) => {
  await startGame(page);
  const money = page.locator('#money');
  const wave = page.locator('#wave');
  const playAWhile = async () => {
    await page.keyboard.press('1');
    await page.locator('#game').click({ position: GRASS });
    await expect(money).toHaveText('100');
    await page.keyboard.press('Enter');
    await expect(wave).toHaveText('1 / 10');
  };

  await playAWhile();
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(money).toHaveText('150');
  await expect(wave).toHaveText('0 / 10');

  // Clicking Restart left the keyboard to the game.
  await playAWhile();
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();

  await page.locator('#start').click();
  await expect(money).toHaveText('150');
  await expect(wave).toHaveText('0 / 10');
});
