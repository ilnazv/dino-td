import { expect, type Page, test } from '@playwright/test';

/** What the canvas shows, without the buttons on top of it: their edges are not always drawn the same. */
const picture = (page: Page) => page.locator('#game').screenshot({ style: '#hud { opacity: 0 }' });

test('every model can be shown', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  // The beta shows those too that no released level brings.
  await page.goto('/beta/playground.html');

  const names = [
    'Compy',
    'Raptor',
    'Triceratops',
    'Pachycephalosaurus',
    'Parasaurolophus',
    'Stegosaurus',
    'Baryonyx',
    'Halszkaraptor',
    'Dilophosaurus',
    'Oryctodromeus',
    'Ankylosaurus',
    'Pteranodon',
    'Troodon',
    'Coelophysis',
    'Cryolophosaurus',
    'Sinosauropteryx',
    'Pachyrhinosaurus',
    'Leaellynasaura',
    'Dimetrodon',
    'Kentrosaurus',
    'Brood Mother',
    'Old Sailjaw',
    'Thunderfoot',
    'Tyrant King',
    'Winterclaw',
    'Nightwing',
    'Spear thrower',
    'Harpooner',
    'Bone ballista',
    'Hunting pair',
    'Hunting party',
    'Poison spears',
    'Frog rider',
    'Catapult',
    'Big boulder',
    'Quake trebuchet',
    'Net of stones',
    'Twin rockslide',
    'Hornet nest',
    "Queen's palm",
    'Tar sprayer',
    'Tar pool',
    'Tar idol',
    'Boiling lava',
    'Volcano',
    'Bitter brew',
    'Witch doctor',
  ];
  const models = page.locator('#dino-list button, #tower-list button');
  await expect(models).toHaveText(names);
  const pictures = new Set<string>();
  for (const name of names) {
    const button = page.getByRole('button', { name, exact: true });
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
  await expect(page.getByRole('button', { name: 'Raptor', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page).toHaveURL(zoomed);

  await gameCamera.click();
  await expect(gameCamera).toHaveAttribute('aria-pressed', 'true');
  await expect(page).not.toHaveURL(/turn=/);
});

test('each look of a dino can be shown, and stays after a reload', async ({ page }) => {
  await page.goto('/playground.html?show=compy');
  const looks = page.locator('#look-list button');
  await expect(looks).toHaveText(['Sunny', 'Jungle chick', 'Gecko', 'Bandit']);
  const pictures = new Set<string>();
  for (const look of await looks.all()) {
    await look.click();
    await expect(look).toHaveAttribute('aria-pressed', 'true');
    pictures.add((await picture(page)).toString('base64'));
  }
  expect(pictures.size).toBe(4);

  await page.reload();
  await expect(looks.last()).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Catapult' }).click();
  await expect(looks).toHaveCount(0);
});

test('a broken address still shows a model', async ({ page }) => {
  await page.goto('/playground.html?show=unicorn&turn=x&zoom=0');
  await expect(page.getByRole('button', { name: 'Compy' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/show=compy&zoom=0\.30/);
});

for (const [model, action] of [
  ['raptor', 'Walk'],
  ['raptor', 'Hit'],
  ['raptor', 'Topple'],
  ['broodMother', 'Lay eggs'],
  ['spear', 'Fire'],
  ['catapult', 'Fire'],
  ['tar', 'Spray'],
] as const) {
  test(`${model}: ${action} moves it until told to stop`, async ({ page }) => {
    await page.goto(`/playground.html?show=${model}`);
    const move = page.getByRole('button', { name: action, exact: true });
    const expectMovement = async () => {
      const first = await picture(page);
      await expect.poll(async () => (await picture(page)).equals(first)).toBe(false);
    };
    const standing = await picture(page);
    await expect(move).toHaveAttribute('aria-pressed', 'false');

    await move.click();
    await expect(move).toHaveAttribute('aria-pressed', 'true');
    await expectMovement();
    await move.click();
    await expect(move).toHaveAttribute('aria-pressed', 'false');
    expect((await picture(page)).equals(standing)).toBe(true);

    await move.click();
    // An address writes a space as a plus.
    await expect(page).toHaveURL(new RegExp(`move=${action.toLowerCase().replace(' ', '\\+')}`));
    await page.reload();
    await expect(move).toHaveAttribute('aria-pressed', 'true');
    await expectMovement();
  });
}

test('the intro plays, stays after a reload, and makes way for a model', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/playground.html');
  const film = page.locator('.film');
  const button = page.getByRole('button', { name: 'The intro' });
  const shot = () => film.screenshot({ style: '#hud { opacity: 0 }' });
  await expect(film).toBeHidden();

  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#models [aria-pressed="true"]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Game camera' })).toBeHidden();
  const first = await shot();
  await expect.poll(async () => (await shot()).equals(first)).toBe(false);

  await page.reload();
  await expect(film).toBeVisible();
  // A link can start it at a later second, such as in the run.
  await page.goto('/playground.html?show=intro&at=11');
  await expect(film).toBeVisible();
  await expect(page).toHaveURL(/show=intro&at=11/);
  // Its lines are text on the page, which screen readers read out, and fit on a small window.
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/playground.html?show=intro&at=14.4');
  const line = page.getByRole('status').filter({ hasText: 'So we learned to stand.' });
  await expect(line).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('button', { name: 'Raptor', exact: true }).click();
  await expect(film).toBeHidden();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(page).toHaveURL(/show=raptor/);
  expect(errors).toEqual([]);
});

test('buttons and panels have the colours of the jungle', async ({ page }) => {
  await page.goto('/playground.html');
  await expect(page.locator('#game-camera')).toHaveCSS('background-image', /gradient/);
  await expect(page.locator('#models')).toHaveCSS('background-color', 'rgba(28, 38, 32, 0.85)');
});
