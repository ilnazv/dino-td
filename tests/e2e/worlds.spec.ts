import { expect, type Page, test } from '@playwright/test';
import { levels } from '../../src/data/levels';
import { expectRoomForPlaces } from './helpers/map';

/** Opens the map for a player who has won these levels. */
async function openMap(page: Page, won: readonly string[]): Promise<void> {
  await page.addInitScript(
    (ids) => localStorage.setItem('dino-td.finished-levels', JSON.stringify(ids)),
    won,
  );
  await page.goto('/');
}
const all = levels.map(({ id }) => id);

test('the road leads to the river once the jungle is won, and back', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openMap(page, all);
  const places = page.locator('#places button');
  const toJungle = page.getByRole('button', { name: '← The Jungle' });
  const toRiver = page.getByRole('button', { name: 'The Great River' });

  await expect(places.first()).toHaveAccessibleName('1. Last of the Jungle, play next');
  await expect(places.first()).toBeFocused();
  await expect(toRiver).toBeHidden();
  await toJungle.click();
  await expect(places).toHaveCount(levels.length);
  await expect(places.first()).toHaveAccessibleName('1. Valley, won');
  await expect(toJungle).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'jungle');
  // Nothing else is left to do in the jungle, so Enter goes on.
  await expect(toRiver).toBeFocused();
  await expect(page.locator('#loading')).not.toHaveAttribute('data-open');
  await page.keyboard.press('Enter');
  await expect(places.first()).toHaveAccessibleName('1. Last of the Jungle, play next');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'river');
  expect(errors).toEqual([]);
});

test('there is no way to the river before every level of the jungle is won', async ({ page }) => {
  await openMap(page, all.slice(0, -1));
  await expect(page.locator('#places button')).toHaveCount(levels.length);
  await expect(page.getByRole('button', { name: 'The Great River' })).toBeHidden();
});

test('every place of the river fits in a small window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await openMap(page, all);
  await expectRoomForPlaces(page, 10);
});
