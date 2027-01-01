import { expect, type Page, test } from '@playwright/test';
import { GRASS, leaveGame, restartGame, startGame, waitForGame } from './helpers/game';
import { expectSilence, expectSound, listen, tunesStarted } from './helpers/sound';

const mapLoops = (page: Page) =>
  page.evaluate(() =>
    window.layers
      .filter(({ loop }) => loop)
      .map(({ channels, seconds }) => ({ channels, seconds: Number(seconds.toFixed(2)) })),
  );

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
  expect(await mapLoops(page)).toEqual([{ channels: 1, seconds: 25.26 }]);

  await page.getByRole('button', { name: /1\. Valley/ }).click();
  await waitForGame(page);
  await expect.poll(() => tunesStarted(page)).toHaveLength(2);
  // Starting the level again does not start its music again.
  await restartGame(page);
  await leaveGame(page);
  await expect.poll(() => tunesStarted(page)).toHaveLength(3);
  const [map, level, mapAgain] = await tunesStarted(page);
  expect(mapAgain).toEqual(map);
  expect(level).not.toEqual(map);
  await expectSound(page);
});

test('the beta map plays the full stereo Little Giants theme', async ({ page }) => {
  await listen(page);
  await page.goto('/beta/');
  await page.getByRole('button', { name: 'Sound', exact: true }).click();
  const theme = { channels: 2, seconds: 84.21 };
  await expect.poll(() => mapLoops(page), { timeout: 60_000 }).toContainEqual(theme);
  // Check that the full loop picks up where the opening left off.
  const opening = { channels: 2, seconds: 4.21 };
  expect(await mapLoops(page)).toEqual([opening, theme]);
  const drift = await page.evaluate(() => {
    const [a, b] = window.layers.filter((layer) => layer.loop);
    return a && b ? b.offset - ((b.start - a.start) % a.seconds) : Infinity;
  });
  expect(Math.abs(drift)).toBeLessThan(0.001);
  await expectSound(page);
});

test('the player can mute the sound and set two volumes, also for the next visit', async ({
  page,
}) => {
  await listen(page);
  await startGame(page);
  await expectSound(page);
  const sound = page.getByRole('button', { name: 'Sound', exact: true });
  const music = page.getByRole('slider', { name: 'Music' });
  const effects = page.getByRole('slider', { name: 'Effects' });
  await expect(music).toBeHidden();
  await sound.click();
  await page.getByRole('button', { name: 'Mute' }).click();
  await expectSilence(page);

  await page.reload();
  await sound.click();
  await expect(music).toHaveValue('0');
  await page.getByRole('button', { name: 'Sound on' }).click();
  await expect(music).toHaveValue('85');
  await expectSound(page);

  await music.fill('0');
  await expectSilence(page);
  await music.fill('40');
  await effects.fill('100');
  await page.reload();
  await sound.click();
  await expect(music).toHaveValue('40');
  await expect(effects).toHaveValue('100');

  // A click anywhere else closes the panel.
  await page.getByRole('heading', { name: 'Dino TD' }).click({ force: true });
  await expect(music).toBeHidden();
});

test('building, upgrading, selling and fighting make sounds', async ({ page }) => {
  // This unlocks the Hunting pair, the only upgrade here.
  await page.addInitScript(() =>
    localStorage.setItem('dino-td.finished-levels', JSON.stringify(['waterhole'])),
  );
  await listen(page);
  await startGame(page);
  const played = () => page.evaluate(() => window.effects.splice(0).map((s) => s.toFixed(2)));
  await expect.poll(() => page.evaluate(() => window.heard[0]?.context.state)).toBe('running');
  // The effects are calculated in the background, and nothing is heard before they are ready.
  await expect.poll(() => page.evaluate(() => window.effectsReady)).toBe(true);

  await page.keyboard.press('1');
  await page.locator('#game').click({ position: GRASS });
  await expect.poll(played).toEqual(['0.45']);
  await page.locator('#game').click({ position: GRASS });
  // The keys choose an upgrade only once the panel shows the tower.
  await expect(page.locator('#tower-panel')).toBeVisible();
  await page.keyboard.press('1');
  await expect(page.locator('#branches [aria-pressed="true"]')).toBeVisible();
  await page.keyboard.press('1');
  await expect.poll(played).toEqual(['0.80']);

  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'x3' }).click();
  // The tower throws and hits, and dinos fall or get through.
  await expect(page.locator('#start-wave')).toBeEnabled();
  await expect
    .poll(async () => page.evaluate(() => [...new Set(window.effects.map((s) => s.toFixed(2)))]), {
      timeout: 40_000,
    })
    .toEqual(expect.arrayContaining(['0.16', '0.10']));
  await page.getByRole('button', { name: /Sell/ }).click();
  await expect
    .poll(() => page.evaluate(() => window.effects.map((s) => s.toFixed(2))))
    .toContain('0.50');
});

test('a tar sprayer is heard while dinos are near it', async ({ page }) => {
  await listen(page);
  await startGame(page);
  const volumes = () =>
    page.evaluate(() => window.loops.map(({ volume }) => Math.round(volume.value * 10) / 10));
  await page.keyboard.press('3');
  await page.locator('#game').click({ position: GRASS });
  await page.keyboard.press('Enter');
  // Pauses in the same moment as it is heard: on a slow computer the wave can be over before a click arrives.
  const pauseOnceHeard = () =>
    page.evaluate(() => {
      const heard = window.loops.some(({ volume }) => volume.value > 0.9);
      if (heard) document.querySelector<HTMLButtonElement>('#pause')?.click();
      return heard;
    });
  await expect.poll(pauseOnceHeard, { timeout: 60_000 }).toBe(true);
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  await expect.poll(volumes).toEqual([0]);
  await page.getByRole('button', { name: 'Resume' }).click();
  await page.getByRole('button', { name: 'x3' }).click();
  // Nobody is left at the end of the wave.
  await expect.poll(volumes, { timeout: 40_000 }).toEqual([0]);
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
