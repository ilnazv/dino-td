import { expect, type Page, test } from '@playwright/test';
import { GRASS, startGame, waitForGame } from './helpers/game';

const place = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`\\d\\. ${name}`) });

/** Opens the map as a player who has won these levels sees it. */
async function openMap(page: Page, ...won: string[]): Promise<void> {
  await page.addInitScript((ids) => {
    localStorage.setItem('dino-td.finished-levels', JSON.stringify(ids));
  }, won);
  await page.goto('/');
  await expect(place(page, 'Valley')).toBeVisible();
}

test('the game opens on the map, and Enter alone starts the next level', async ({ page }) => {
  await openMap(page);
  await expect(page.getByRole('heading', { name: 'Dino TD' })).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();
  await expect(page.locator('#menu canvas')).toBeVisible();
  await expect(place(page, 'Valley')).toBeFocused();

  // The keys of the game do nothing behind the map. Enter would press the focused button.
  await place(page, 'Valley').blur();
  await page.keyboard.press('Enter');
  await page.keyboard.press('1');
  await expect(page.locator('#hud')).toBeHidden();

  await place(page, 'Valley').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#hud')).toBeVisible();
  // It started no wave and picked no tower.
  await expect(page.locator('#wave')).toHaveText('0 / 10');
  await expect(page.getByRole('button', { name: /Spear thrower/ })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('a cover with the name of the level shows while it is built', async ({ page }) => {
  await openMap(page);
  const cover = page.locator('#loading');
  await expect(cover).toBeHidden();
  // Looks at the cover right after the click, before the level can be ready. The second click does nothing.
  const shown = await place(page, 'Valley').evaluate((button: HTMLElement) => {
    button.click();
    button.click();
    const loading = document.querySelector<HTMLElement>('#loading');
    return { name: loading?.textContent?.trim(), open: loading?.dataset.open !== undefined };
  });
  expect(shown).toEqual({ name: 'Valley', open: true });
  await waitForGame(page);
  await expect(page.locator('#game canvas')).toHaveCount(1);
  await expect(page.locator('#menu')).toBeHidden();
});

test('places show what is won, open and locked, also from earlier visits', async ({ page }) => {
  await openMap(page, 'valley', 'horseshoe');
  await expect(page.locator('.place')).toHaveCount(5);
  await expect(place(page, 'Valley')).toHaveAccessibleName('1. Valley, won');
  await expect(place(page, 'Horseshoe')).toHaveAccessibleName('2. Horseshoe, won');
  await expect(place(page, 'Switchback')).toHaveAccessibleName('3. Switchback, play next');
  await expect(place(page, 'Crossing')).toHaveAccessibleName('4. Crossing, locked');
  await expect(place(page, 'Spiral')).toHaveAccessibleName('5. Spiral, locked');
  await expect(place(page, 'Switchback')).toBeFocused();

  // Shift and Tab reach the won ones, and Tab passes over the locked ones.
  await page.keyboard.press('Shift+Tab');
  await expect(place(page, 'Horseshoe')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(place(page, 'Crossing')).not.toBeFocused();

  // A locked place says what opens it. It counts as disabled, so Playwright would wait for it.
  await place(page, 'Spiral').click({ force: true });
  await expect(page.locator('#place-hint')).toHaveText('Win Crossing to unlock this level.');
  await expect(page.locator('#hud')).toBeHidden();

  // The clearing above a name belongs to it.
  const box = await place(page, 'Horseshoe').boundingBox();
  if (!box) throw new Error('The place is not on the page');
  await page.mouse.click(box.x + box.width / 2, box.y - 50);
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#result')).toBeHidden();
});

test('with every level won, the first is ready to play again', async ({ page }) => {
  await openMap(page, 'valley', 'horseshoe', 'switchback', 'crossing', 'spiral');
  await expect(page.locator('.place[data-state="won"]')).toHaveCount(5);
  await expect(place(page, 'Valley')).toBeFocused();
});

for (const [width, height] of [
  [1920, 1080],
  [1024, 768],
  [800, 600],
  [1800, 700],
] as const) {
  test(`every place fits in a window of ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openMap(page);
    const boxes = await Promise.all(
      (await page.locator('.place').all()).map((each) => each.boundingBox()),
    );
    expect(boxes).toHaveLength(5);
    for (const [i, box] of boxes.entries()) {
      if (!box) throw new Error('A place is not on the page');
      expect(box.x).toBeGreaterThan(0);
      expect(box.y).toBeGreaterThan(60);
      expect(box.x + box.width).toBeLessThan(width);
      expect(box.y + box.height).toBeLessThan(height);
      // No two names lie on each other.
      for (const other of boxes.slice(i + 1)) {
        if (!other) continue;
        const apart =
          box.x + box.width < other.x ||
          other.x + other.width < box.x ||
          box.y + box.height < other.y ||
          other.y + other.height < box.y;
        expect(apart).toBe(true);
      }
    }
  });
}

test('a running game can be restarted or left for the map', async ({ page }) => {
  await startGame(page);
  const money = page.locator('#money');
  const wave = page.locator('#wave');
  const playAWhile = async () => {
    await page.keyboard.press('1');
    await page.locator('#game').click({ position: GRASS });
    await expect(money).toHaveText('305');
    await page.keyboard.press('Enter');
    await expect(wave).toHaveText('1 / 10');
  };

  await playAWhile();
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(money).toHaveText('330');
  await expect(wave).toHaveText('0 / 10');

  // Clicking Restart left the keyboard to the game.
  await playAWhile();
  await page.getByRole('button', { name: 'Level map' }).click();
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();
  await expect(page.locator('#game canvas')).toHaveCount(0);

  await place(page, 'Valley').click();
  await expect(money).toHaveText('330');
  await expect(wave).toHaveText('0 / 10');
});
