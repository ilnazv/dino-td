import { expect, type Page, test } from '@playwright/test';
import { redHighlands } from '../../src/data/highlands';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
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

test('the road leads on to the highlands once the river is won, and their first level opens', async ({
  page,
}) => {
  await openMap(page, [...all, ...riverLevels.map(({ id }) => id)]);
  const places = page.locator('#places button');
  await expect(places.first()).toHaveAccessibleName('1. Where the Grass Dries, play next');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'highlands');
  // This world has no intro yet.
  await expect(page.getByRole('button', { name: 'Watch the intro' })).toBeHidden();
  await page.getByRole('button', { name: '← The Great River' }).click();
  await expect(places).toHaveCount(riverLevels.length);
  await expect(page.getByRole('button', { name: 'Watch the intro' })).toBeVisible();
  await page.getByRole('button', { name: 'The Red Highlands' }).click();
  await expect(places).toHaveCount(redHighlands.places.length);
  await expect(page.locator('#loading')).not.toHaveAttribute('data-open');
  await places.first().click();
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'golden-edge');
});

test('there is no way to the highlands before every level of the river is won', async ({
  page,
}) => {
  await openMap(page, [...all, ...riverLevels.slice(0, -1).map(({ id }) => id)]);
  await expect(page.locator('#places button')).toHaveCount(riverLevels.length);
  await expect(page.getByRole('button', { name: 'The Red Highlands' })).toBeHidden();
});

test('every place of the highlands fits in a small window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await openMap(page, [...all, ...riverLevels.map(({ id }) => id)]);
  await expectRoomForPlaces(page, redHighlands.places.length);
});
