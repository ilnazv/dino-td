import { expect, type Page, test } from '@playwright/test';
import { waitForGame } from './helpers/game';

/** Where two mushrooms of Mushroom Hall stand on the screen, and road beside each of them that is dark while it sleeps. */
const FIRST = { tap: { x: 347, y: 272 }, road: { x: 265, y: 285, width: 60, height: 20 } };
const SECOND = { tap: { x: 660, y: 362 }, road: { x: 560, y: 345, width: 50, height: 20 } };

/** How bright a part of the page is on average, from 0 to 255. The pointer rests elsewhere, as pointing at a mushroom shows its light. */
async function brightness(page: Page, clip: typeof FIRST.road): Promise<number> {
  await page.mouse.move(640, 690);
  await page.waitForTimeout(600);
  const picture = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [image.width, image.height];
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No canvas');
    context.drawImage(image, 0, 0);
    const colors = context.getImageData(0, 0, image.width, image.height).data;
    return (
      colors.reduce((sum, value, i) => sum + (i % 4 === 3 ? 0 : value), 0) / colors.length / 0.75
    );
  }, picture);
}

test('a tap wakes one mushroom, which lights up the road, and the others sleep on', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/beta/?level=mushroom-hall');
  await waitForGame(page);
  const before = {
    first: await brightness(page, FIRST.road),
    second: await brightness(page, SECOND.road),
  };
  await page.mouse.click(FIRST.tap.x, FIRST.tap.y);
  await page.mouse.click(SECOND.tap.x, SECOND.tap.y);
  await expect.poll(() => brightness(page, FIRST.road)).toBeGreaterThan(before.first * 1.5);
  expect(await brightness(page, SECOND.road)).toBeLessThan(before.second * 1.1);
  expect(errors).toEqual([]);
});
