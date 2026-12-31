import { expect, type Page, test } from '@playwright/test';
import { theAshlands } from '../../src/data/ashlands';
import { redHighlands } from '../../src/data/highlands';
import { theHollow } from '../../src/data/hollow';
import { levels } from '../../src/data/levels';
import { frozenPass } from '../../src/data/pass';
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

// The worlds after the river are not released, so these tests play the beta, where every world is open. It begins with
// the last one.
async function openBetaAt(page: Page, first: string): Promise<void> {
  // Then no intro comes before the first level, with or without a graphics card.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/beta/');
  const start = page.locator('#places button').first();
  for (let i = 0; i < 5 && !(await start.textContent())?.includes(first); i++) {
    const before = await start.textContent();
    await page.locator('#world-before').click();
    await expect(start).not.toHaveText(before ?? '');
    await expect(page.locator('#loading')).not.toHaveAttribute('data-open');
  }
}

test('the road leads from the river to the highlands and back, and their first level opens', async ({
  page,
}) => {
  await openBetaAt(page, 'Where the Grass Dries');
  const places = page.locator('#places button');
  await expect(places.first()).toHaveAccessibleName('1. Where the Grass Dries, play next');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'highlands');
  await expect(page.getByRole('button', { name: 'Watch the intro' })).toBeVisible();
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

test('every place of the highlands fits in a small window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await openBetaAt(page, 'Where the Grass Dries');
  await expectRoomForPlaces(page, redHighlands.places.length);
});

test('the road leads from the highlands to the pass and back, and its first level opens', async ({
  page,
}) => {
  await openBetaAt(page, 'Snow Line');
  const places = page.locator('#places button');
  await expect(places).toHaveCount(frozenPass.places.length);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'pass');
  await page.getByRole('button', { name: '← The Red Highlands' }).click();
  await expect(places).toHaveCount(redHighlands.places.length);
  await page.getByRole('button', { name: 'The Frozen Pass' }).click();
  await expect(places).toHaveCount(frozenPass.places.length);
  await expect(page.locator('#loading')).not.toHaveAttribute('data-open');
  await places.first().click();
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'snow-line');
});

test('every place of the pass fits in a small window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await openBetaAt(page, 'Snow Line');
  await expectRoomForPlaces(page, frozenPass.places.length);
});

test('the road leads from the pass to the Ashlands and back, and their first level opens', async ({
  page,
}) => {
  await openBetaAt(page, 'Black Snow');
  const places = page.locator('#places button');
  await expect(places).toHaveCount(theAshlands.places.length);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'ashlands');
  await page.getByRole('button', { name: '← The Frozen Pass' }).click();
  await expect(places).toHaveCount(frozenPass.places.length);
  await page.getByRole('button', { name: 'The Ashlands' }).click();
  await expect(places).toHaveCount(theAshlands.places.length);
  await expect(page.locator('#loading')).not.toHaveAttribute('data-open');
  await places.first().click();
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'black-snow');
});

test('every place of the Ashlands fits in a small window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await openBetaAt(page, 'Black Snow');
  await expectRoomForPlaces(page, theAshlands.places.length);
  // The ten names must leave the road back to the pass clickable at the intro tests' size too.
  await page.setViewportSize({ width: 480, height: 360 });
  await expectRoomForPlaces(page, theAshlands.places.length);
  await page.locator('#world-before').click();
  await expect(page.locator('#places button').first()).toContainText('Snow Line');
});

test('the road leads from the Ashlands to the Hollow and back, and its first level opens', async ({
  page,
}) => {
  await openBetaAt(page, 'The Way Down');
  const places = page.locator('#places button');
  await expect(places).toHaveCount(theHollow.places.length);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'hollow');
  await page.getByRole('button', { name: '← The Ashlands' }).click();
  await expect(places).toHaveCount(theAshlands.places.length);
  await page.getByRole('button', { name: 'The Hollow' }).click();
  await expect(places).toHaveCount(theHollow.places.length);
  await expect(page.locator('#loading')).not.toHaveAttribute('data-open');
  await places.first().click();
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'crater-rim');
});

test('every place of the Hollow fits in a small window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await openBetaAt(page, 'The Way Down');
  await expectRoomForPlaces(page, theHollow.places.length);
  await page.setViewportSize({ width: 480, height: 360 });
  await expectRoomForPlaces(page, theHollow.places.length);
  await page.locator('#world-before').click();
  await expect(page.locator('#places button').first()).toContainText('Black Snow');
});
