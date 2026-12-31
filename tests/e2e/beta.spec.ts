import { expect, test } from '@playwright/test';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { tryouts } from '../../src/data/tryouts';
import { worlds } from '../../src/data/worlds';
import { gates } from '../../src/gates';

const closed = worlds.find(({ id }) => gates[id] !== 'released');
const lastOpen = worlds[(closed ? worlds.indexOf(closed) : worlds.length) - 1];

test('the beta says what it is, and every world and level in it is open', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/beta');
  const places = page.locator('#places button');
  const last = worlds.at(-1);
  await expect(page).toHaveTitle('Beta: Dino TD');
  await expect(places).toHaveCount(last?.places.length ?? 0);
  await expect(places.first()).toContainText(last?.places[0]?.level.name ?? '');
  for (const place of await places.all())
    await expect(place).toHaveAttribute('aria-disabled', 'false');
  await places.last().click();
  await expect(page.locator('#wave')).toHaveText(/^0 \/ \d+$/);
  expect(errors).toEqual([]);
});

test('the beta lists the levels that are on no map', async ({ page }) => {
  await page.goto('/beta/');
  const list = page.locator('#tryouts');
  await list.getByText('Try out').click();
  await expect(list.getByRole('link')).toHaveCount(tryouts.length);
  await list.getByRole('link').first().click();
  await expect(page.locator('#hud')).toBeVisible();
  await page.goto('/');
  await expect(page.locator('#menu')).toBeVisible();
  await expect(list).toBeHidden();
});

test('the game ends at the last world that is released, for someone who has won all', async ({
  page,
}) => {
  const won = [
    ...levels,
    ...riverLevels,
    ...worlds.flatMap(({ places }) => places.map((p) => p.level)),
  ];
  await page.addInitScript(
    (ids) => localStorage.setItem('dino-td.finished-levels', JSON.stringify(ids)),
    won.map(({ id }) => id),
  );
  await page.goto('/');
  const places = page.locator('#places button');
  await expect(page).toHaveTitle('Dino TD');
  await expect(places.first()).toContainText(lastOpen?.places[0]?.level.name ?? '');
  await expect(page.locator('#world-after')).toBeHidden();
});

test('only the beta opens the level that the address asks for', async ({ page }) => {
  await page.goto('/beta/?level=red-earth');
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'highlands');
  await page.goto('/?level=red-earth');
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();
});

test("only the beta opens Nightwing's Roost", async ({ page }) => {
  await page.goto('/beta/?level=nightwings-roost');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'hollow');
  await expect(page.locator('#wave')).toHaveText('0 / 10');
  await page.goto('/?level=nightwings-roost');
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();
});

test('only the beta opens the Nightwing trial', async ({ page }) => {
  await page.goto('/beta/?level=nightwing-trial');
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(page.locator('#boss-name')).toHaveText('Nightwing');
  await page.goto('/?level=nightwing-trial');
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();
});

test('the Playground shows dinos that nobody can meet yet only in the beta', async ({ page }) => {
  const dinos = page.locator('#dino-list');
  await page.goto('/beta/playground.html?show=oryctodromeus');
  await expect(dinos.getByRole('button', { name: 'Oryctodromeus' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(dinos.getByRole('button', { name: 'Nightwing' })).toBeVisible();
  await page.goto('/playground.html?show=oryctodromeus');
  await expect(dinos.getByRole('button', { name: 'Compy' })).toBeVisible();
  await expect(dinos.getByRole('button', { name: 'Oryctodromeus' })).toHaveCount(0);
  await expect(dinos.getByRole('button', { name: 'Nightwing' })).toHaveCount(0);
});

test("the Ashlands' intro plays in the beta Playground only", async ({ page }) => {
  const film = page.getByRole('button', { name: "The Ashlands' intro" });
  await page.goto('/beta/playground.html?show=ashlands-intro');
  await expect(film).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('canvas.film')).toBeVisible();
  await page.goto('/playground.html?show=ashlands-intro');
  await expect(film).toHaveCount(0);
  await expect(page.locator('canvas.film')).toHaveCount(0);
});

test("the Hollow's intro plays in the beta Playground only", async ({ page }) => {
  const film = page.getByRole('button', { name: "The Hollow's intro" });
  await page.goto('/beta/playground.html?show=hollow-intro');
  await expect(film).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('canvas.film')).toBeVisible();
  await page.goto('/playground.html?show=hollow-intro');
  await expect(film).toHaveCount(0);
  await expect(page.locator('canvas.film')).toHaveCount(0);
});
