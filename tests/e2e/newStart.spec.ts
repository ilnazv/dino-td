import { expect, type Page, test } from '@playwright/test';
import { pretendCard } from './helpers/card';

// These players come back from before the game stored its version.
test.use({ storageState: { cookies: [], origins: [] } });

const question = (page: Page) => page.getByRole('dialog', { name: 'The game has grown!' });
const place = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`\\d\\. ${name}`) });

/** Opens the page as a player who won Valley. Unlike an init script, this leaves later visits alone. */
async function comeBack(page: Page): Promise<void> {
  await page.goto('/playground.html');
  await page.evaluate(() => localStorage.setItem('dino-td.finished-levels', '["valley"]'));
  await page.goto('/');
  await expect(question(page)).toBeVisible();
}

test('a player from an older version can start over', async ({ page }) => {
  await pretendCard(page, 'Google SwiftShader');
  await comeBack(page);
  // Enter alone does not give up the progress.
  await page.keyboard.press('Enter');
  await expect(question(page)).toBeVisible();

  await question(page).getByRole('button', { name: 'Start over' }).click();
  await expect(question(page)).toBeHidden();
  await expect(place(page, 'Valley')).toHaveAccessibleName('1. Valley, play next');
  await expect(place(page, 'Horseshoe')).toHaveAccessibleName('2. Horseshoe, locked');

  await page.reload();
  await expect(place(page, 'Valley')).toHaveAccessibleName('1. Valley, play next');
  await expect(question(page)).toBeHidden();
});

test('starting over begins with the intro', async ({ page }) => {
  await pretendCard(page, 'Some graphics card');
  await comeBack(page);
  await question(page).getByRole('button', { name: 'Start over' }).click();
  await expect(page.locator('#intro')).toBeVisible();
});

for (const way of ['button', 'Escape']) {
  test(`a player from an older version can keep their progress with ${way}`, async ({ page }) => {
    await comeBack(page);
    if (way === 'Escape') await page.keyboard.press('Escape');
    else await question(page).getByRole('button', { name: 'Keep my progress' }).click();
    await expect(question(page)).toBeHidden();
    await expect(place(page, 'Valley')).toHaveAccessibleName('1. Valley, won');
    await expect(place(page, 'Horseshoe')).toBeFocused();

    await page.reload();
    await expect(place(page, 'Valley')).toHaveAccessibleName('1. Valley, won');
    await expect(question(page)).toBeHidden();
  });
}
