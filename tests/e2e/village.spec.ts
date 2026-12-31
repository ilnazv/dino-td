import { expect, type Page, test } from '@playwright/test';
import { expectRoomForPlaces } from './helpers/map';

test.use({ reducedMotion: 'reduce' });

async function expectOnlyTen(page: Page): Promise<void> {
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();
  await expect(page.locator('#places button')).toHaveCount(10);
  await expect(page.locator('#places button').last()).toContainText("Nightwing's Roost");
  await expect(page.locator('#star-count')).toHaveText('0 / 30');
  await expect(page.locator('#tryouts a[href*="bone-village"]')).toHaveCount(0);
  await expect(page.locator('#menu')).not.toContainText('Village of Bones');
}

test('trying the Roost does not reveal the village, even at its direct address', async ({
  page,
}) => {
  await page.goto('/beta/?level=nightwings-roost');
  await expect(page.locator('#hud')).toBeVisible();
  await page.goto('/beta/?level=bone-village');
  await expectOnlyTen(page);
});

// This player won just the Roost, before the game stored stars or its version.
async function returnToTheHollow(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('dino-td.beta.finished-levels', '["nightwings-roost"]');
  });
  await page.goto('/beta/');
  await expect(page.locator('#places button')).toHaveCount(11);
  await expect(page.locator('#star-count')).toHaveText('1 / 33');
}

test('keeping an old Roost win opens a playable eleventh place in the Hollow', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 360 });
  await returnToTheHollow(page);
  await page.getByRole('button', { name: 'Keep my progress' }).click();
  const village = page.locator('#places button').last();
  await expect(village).toHaveAccessibleName(/^11\. Village of Bones, /);
  await expect(page.locator('#loading')).not.toHaveAttribute('data-open');
  await expectRoomForPlaces(page, 11);
  await village.click();
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#wave')).toHaveText(/^0 \/ \d+$/);
});

test('starting over hides the village and its stars again', async ({ page }) => {
  await returnToTheHollow(page);
  await page.getByRole('button', { name: 'Start over' }).click();
  await expectOnlyTen(page);
});

test('even a saved Roost win cannot open the village in the released game', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('dino-td.finished-levels', '["nightwings-roost"]');
  });
  await page.goto('/?level=bone-village');
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();
  await expect(page.locator('#menu')).not.toContainText('Village of Bones');
});
