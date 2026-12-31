import { expect, type Page, test } from '@playwright/test';
import { worlds } from '../../src/data/worlds';
import { gates } from '../../src/gates';
import { GAME_VERSION } from '../../src/progress';
import { expectRoomForPlaces } from './helpers/map';

/** Opens the game or the beta as a player who has won every level, with these stars. */
async function openMap(page: Page, version: 'game' | 'beta', stars: number): Promise<void> {
  const [url, prefix] = version === 'beta' ? ['/beta/', 'dino-td.beta'] : ['/', 'dino-td'];
  const ids = worlds.flatMap(({ places }) => places.map(({ level }) => level.id));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(
    ([levels, all, played, prefix]) => {
      localStorage.setItem(`${prefix}.game-version`, played ?? '');
      localStorage.setItem(`${prefix}.finished-levels`, levels ?? '');
      localStorage.setItem(`${prefix}.stars`, all ?? '');
    },
    [
      JSON.stringify(ids),
      JSON.stringify(Object.fromEntries(ids.map((id) => [id, stars]))),
      String(GAME_VERSION),
      prefix,
    ],
  );
  await page.goto(url);
}

test('the stars have room on every map in a small window', async ({ page }) => {
  // It paints the maps of all worlds.
  test.slow();
  await page.setViewportSize({ width: 800, height: 600 });
  await openMap(page, 'beta', 2);
  const first = page.locator('.place').first();
  // The beta begins with the last world.
  for (const { id, places } of [...worlds].reverse()) {
    const { length } = places;
    // Winning the Roost reveals one more place that this save has never played.
    const visible = id === 'hollow' ? length + 1 : length;
    await expect(first).toContainText(places[0]?.level.name ?? '');
    await expect(first).toHaveAccessibleName(/, won, 2 of 3 stars$/);
    await expect(page.locator('.place .star.earned')).toHaveCount(2 * length);
    await expect(page.locator('#star-count')).toHaveText(`${2 * length} / ${3 * visible}`);
    await expect(page.locator('#loading')).not.toHaveAttribute('data-open');
    await expectRoomForPlaces(page, visible);
    if (places !== worlds[0]?.places) await page.locator('#world-before').click();
  }
});

test('the game shows no stars before they are released', async ({ page }) => {
  test.skip(gates.stars === 'released');
  await openMap(page, 'game', 3);
  await expect(page.locator('.place').first()).toHaveAccessibleName(/, won$/);
  await expect(page.locator('#world-stars')).toBeHidden();
  await expect(page.locator('.stars')).toHaveCount(0);
});
