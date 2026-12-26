import { expect, type Page, test } from '@playwright/test';
import { waitForGame } from './helpers/game';
import { expectSound, listen, tunesStarted, volumesOf } from './helpers/sound';

/**
 * Starts a level with these lives and numbers of compys in its waves. Nothing stops them. The break between
 * two waves is long, as a slow computer would miss a short one. Returns the position of its tune among those started.
 */
async function startShortLevel(page: Page, lives: number, compys: number[]): Promise<number> {
  await listen(page);
  await page.route('**/src/data/levels.ts', async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const waves = compys.map((count) => `[{ ...compys(${count}) }]`).join();
    const body = source.replace(
      /export const levels\b[^;]*;/,
      `export const levels = [{ ...valleyLevel, startingLives: ${lives}, waveBreakSeconds: 45,
        waves: [${waves}] }];`,
    );
    expect(body).not.toBe(source);
    await route.fulfill({ response, body });
  });
  await page.goto('/');
  await page.getByRole('button', { name: /1\. Valley/ }).click();
  await waitForGame(page);
  await page.getByRole('button', { name: 'x3' }).click();
  // The music of the map comes first, unless the level was opened before that was ready.
  await expect.poll(async () => (await tunesStarted(page)).at(-1)?.seconds.length).toBe(3);
  const tunes = await tunesStarted(page);
  // The layers have the same length, so they stay together.
  expect(new Set(tunes.at(-1)?.seconds).size).toBe(1);
  return tunes.length - 1;
}

/** Waits for the tune that ends a game, which comes after the one of the level. */
async function expectEnding(page: Page, level: number): Promise<void> {
  await expect.poll(() => tunesStarted(page)).toHaveLength(level + 2);
  expect((await tunesStarted(page)).at(-1)?.loop).toBe(false);
}

test('drums join for a wave and the horn when few lives are left, until the game is lost', async ({
  page,
}) => {
  const level = await startShortLevel(page, 4, [3, 1]);
  const expectLayers = (...volumes: number[]) =>
    expect.poll(() => volumesOf(page, level), { timeout: 40_000 }).toEqual(volumes);
  await expectLayers(1, 0, 0);
  await page.keyboard.press('Enter');
  await expectLayers(1, 1, 0);
  // The wave took three lives and is over.
  await expectLayers(1, 0, 0);
  await expect(page.locator('#lives')).toHaveText('1');
  // The next wave starts by itself.
  await expectLayers(1, 1, 1);

  await expect(page.locator('#result')).toContainText('The dinos got through.');
  await expectEnding(page, level);
  await expectLayers(1, 0, 0);
  await expectSound(page);

  // The music of the level went on silently, and is not started again.
  await page.getByRole('button', { name: 'Play again' }).click();
  await expectLayers(1, 0, 0);
  await expectSound(page);
  expect(await tunesStarted(page)).toHaveLength(level + 2);
});

test('winning has a tune of its own', async ({ page }) => {
  const level = await startShortLevel(page, 20, [1]);
  await page.keyboard.press('Enter');
  await expect(page.locator('#result')).toContainText('You held the valley!');
  await expectEnding(page, level);
  await expectSound(page);
});
