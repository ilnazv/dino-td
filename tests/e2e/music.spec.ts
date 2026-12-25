import { expect, type Page, test } from '@playwright/test';
import { startGame, waitForGame } from './helpers/game';
import { expectSilence, expectSound, listen, tunesStarted } from './helpers/sound';

const state = (page: Page) => page.evaluate(() => window.heard[0]?.context.state);

test('music starts with the first click, and changes between the map and a level', async ({
  page,
}) => {
  await listen(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /1\. Valley/ })).toBeVisible();
  expect(await page.evaluate(() => window.heard.length)).toBe(0);

  await page.getByRole('heading', { name: 'Dino TD' }).click({ force: true });
  await expectSound(page);
  expect((await tunesStarted(page)).length).toBe(1);

  await page.getByRole('button', { name: /1\. Valley/ }).click();
  await waitForGame(page);
  await expect.poll(() => tunesStarted(page)).toHaveLength(2);
  // Starting the level again does not start its music again.
  await page.getByRole('button', { name: 'Restart' }).click();
  await page.getByRole('button', { name: 'Level map' }).click();
  await expect.poll(() => tunesStarted(page)).toHaveLength(3);
  const [map, level, mapAgain] = await tunesStarted(page);
  expect(mapAgain).toEqual(map);
  expect(level).not.toEqual(map);
  await expectSound(page);
});

test('the player can mute the music and set its volume, also for the next visit', async ({
  page,
}) => {
  await listen(page);
  await startGame(page);
  await expectSound(page);
  await page.getByRole('button', { name: 'Mute' }).click();
  await expectSilence(page);

  await page.reload();
  const slider = page.getByRole('slider', { name: 'Volume' });
  await expect(slider).toHaveValue('0');
  await page.getByRole('button', { name: 'Sound on' }).click();
  await expect(slider).toHaveValue('70');
  await expectSound(page);

  await slider.fill('40');
  await page.reload();
  await expect(slider).toHaveValue('40');
  await expect(page.getByRole('button', { name: 'Mute' })).toBeVisible();
});

test('music stops while the page is hidden', async ({ page }) => {
  await listen(page);
  await startGame(page);
  await expect.poll(() => state(page)).toBe('running');
  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  await expect.poll(() => state(page)).toBe('suspended');
  await hide(false);
  await expect.poll(() => state(page)).toBe('running');
});
