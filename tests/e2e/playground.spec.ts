import { expect, type Page, test } from '@playwright/test';

const picture = (page: Page) => page.locator('#game').screenshot();

test('every model can be shown', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/playground.html');

  const names = ['Compy', 'Raptor', 'Triceratops', 'Spear thrower', 'Catapult', 'Tar sprayer'];
  await expect(page.locator('#models button')).toHaveText(names);
  const pictures = new Set<string>();
  for (const name of names) {
    const button = page.getByRole('button', { name });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#models [aria-pressed="true"]')).toHaveCount(1);
    pictures.add((await picture(page)).toString('base64'));
  }
  expect(pictures.size).toBe(names.length);
  expect(errors).toEqual([]);
});

test('the camera turns, zooms, survives a reload and returns to the game angle', async ({
  page,
}) => {
  await page.goto('/playground.html?show=raptor');
  const gameCamera = page.getByRole('button', { name: 'Game camera' });
  await expect(gameCamera).toHaveAttribute('aria-pressed', 'true');

  await page.mouse.move(600, 400);
  await page.mouse.down();
  await page.mouse.move(750, 350, { steps: 5 });
  await page.mouse.up();
  await expect(gameCamera).toHaveAttribute('aria-pressed', 'false');
  await expect(page).toHaveURL(/show=raptor&turn=.+&tilt=.+/);

  const address = page.url();
  await page.mouse.wheel(0, -300);
  await expect(page).not.toHaveURL(address);

  const zoomed = page.url();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Raptor' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page).toHaveURL(zoomed);

  await gameCamera.click();
  await expect(gameCamera).toHaveAttribute('aria-pressed', 'true');
  await expect(page).not.toHaveURL(/turn=/);
});

test('a broken address still shows a model', async ({ page }) => {
  await page.goto('/playground.html?show=unicorn&turn=x&zoom=0');
  await expect(page.getByRole('button', { name: 'Compy' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/show=compy&zoom=0\.30/);
});

for (const [model, action] of [
  ['raptor', 'Walk'],
  ['spear', 'Fire'],
  ['catapult', 'Fire'],
] as const) {
  test(`${model}: ${action} moves it until told to stop`, async ({ page }) => {
    await page.goto(`/playground.html?show=${model}`);
    const move = page.getByRole('button', { name: action });
    const expectMovement = async () => {
      const first = await picture(page);
      await expect.poll(async () => (await picture(page)).equals(first)).toBe(false);
    };
    // The pictures include the buttons, so keep the mouse in one place for all of them.
    await move.hover();
    const standing = await picture(page);
    await expect(move).toHaveAttribute('aria-pressed', 'false');

    await move.click();
    await expect(move).toHaveAttribute('aria-pressed', 'true');
    await expectMovement();
    await move.click();
    await expect(move).toHaveAttribute('aria-pressed', 'false');
    expect((await picture(page)).equals(standing)).toBe(true);

    await move.click();
    await expect(page).toHaveURL(/move=1/);
    await page.reload();
    await expect(move).toHaveAttribute('aria-pressed', 'true');
    await expectMovement();
  });
}

test('a model that cannot move has its button switched off', async ({ page }) => {
  await page.goto('/playground.html?show=tar&move=1');
  await expect(page.getByRole('button', { name: 'Fire' })).toBeDisabled();
});
