import { expect, type Page, test } from '@playwright/test';
import { waitForGame } from './helpers/game';
import { expectSound, listen, tunesStarted, volumesOf } from './helpers/sound';

/**
 * Starts a level with these lives and numbers of compys in its waves. Nothing stops them. The break between
 * two waves is long, as a slow computer would miss a short one. Returns the position of its tune among those started.
 */
async function startShortLevel(
  page: Page,
  lives: number,
  compys: number[],
  beta = false,
): Promise<number> {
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
  if (beta) {
    // Put the short Valley at a direct beta address instead of visiting all six maps.
    await page.route('**/src/data/tryouts.ts', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: "export {levels as tryouts} from '/src/data/levels.ts';",
      }),
    );
    await page.goto('/beta/?level=valley');
  } else {
    await page.goto('/');
    await page.getByRole('button', { name: /1\. Valley/ }).click();
  }
  await waitForGame(page);
  await page.getByRole('button', { name: 'x3' }).click();
  // The music of the map comes first, unless the level was opened before that was ready.
  await expect
    .poll(async () => (await tunesStarted(page)).at(-1)?.seconds.length, { timeout: 60_000 })
    .toBe(3);
  const tunes = await tunesStarted(page);
  // The layers have the same length, so they stay together.
  expect(new Set(tunes.at(-1)?.seconds).size).toBe(1);
  return tunes.length - 1;
}

/** Waits for the tune that ends a game, which comes after the one of the level. */
async function expectEnding(page: Page, level: number, tempo: number): Promise<void> {
  await expect.poll(() => tunesStarted(page)).toHaveLength(level + 2);
  await expectResult(page, tempo, 1);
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
  await expectEnding(page, level, 104);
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
  await expectEnding(page, level, 126);
  await expectSound(page);
});

async function expectResult(page: Page, tempo: number, channels: number) {
  const results = await page.evaluate(() =>
    window.layers.filter((l) => !l.loop).map(({ seconds, channels }) => ({ seconds, channels })),
  );
  expect(results).toHaveLength(1);
  expect(results[0]?.channels).toBe(channels);
  expect(results[0]?.seconds).toBeCloseTo((3 * 4 * 60) / tempo, 4);
}

for (const [id, lives, tempo, message] of [
  ['victory', 20, 126, 'You held the valley!'],
  ['defeat', 1, 104, 'The dinos got through.'],
] as const) {
  test(`the beta plays ${id} once in stereo, then returns to calm music`, async ({ page }) => {
    // One unopposed compy can end the game before the worker finishes on a slow machine.
    await page.addInitScript((wanted) => {
      window.Worker = class extends Worker {
        constructor(url: string | URL, options?: WorkerOptions) {
          super(url, options);
          this.addEventListener('message', ({ data }) => {
            if (data?.id === wanted) performance.mark('ending-ready');
          });
        }
      };
    }, id);
    await startShortLevel(page, lives, [1], true);
    await page.waitForFunction(
      () => performance.getEntriesByName('ending-ready').length > 0,
      undefined,
      { timeout: 60_000 },
    );
    await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toContainText(message);
    await page.waitForFunction(() => {
      const ending = window.layers.find((layer) => !layer.loop);
      return (
        ending && (window.heard[0]?.context.currentTime ?? 0) > ending.start + ending.seconds + 1.2
      );
    });
    await expectResult(page, tempo, 2);
    // The full level tune may have taken over from the opening during the game.
    await expect
      .poll(() =>
        page.evaluate(() =>
          window.layers
            .filter((l) => l.loop)
            .slice(-3)
            .map((l) => l.volume.value),
        ),
      )
      .toEqual([1, 0, 0]);
    await expectSound(page);
  });
}
