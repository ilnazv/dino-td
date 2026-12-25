import { expect, test } from '@playwright/test';

test('a level with the plain theme is drawn while dinos get through', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  // An empty page of the development server, as no level in the game names this theme.
  await page.route('**/empty', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><div id="host" style="width: 640px; height: 360px"></div>',
    }),
  );
  await page.goto('/empty');

  const lost = await page.evaluate(async () => {
    // Paths the development server knows, which the type check cannot follow.
    const load = (path: string) => import(path);
    const view = '/src/render/view.ts';
    const { GameView } = (await load(view)) as typeof import('../../src/render/view');
    const sim = (await load('/src/sim/world.ts')) as typeof import('../../src/sim/world');
    const levels = (await load('/src/data/levels.ts')) as typeof import('../../src/data/levels');

    const level = { ...levels.valleyLevel, theme: 'plain' };
    const world = sim.createWorld(level, 1);
    sim.applyCommand(world, { type: 'startWave' });
    const game = new GameView(document.getElementById('host') as HTMLElement, level);
    const pointing = { hovered: null, selected: null, picked: null, upgrade: null };
    // Ten steps to a picture, as drawing is slow without a graphics card.
    const draw = () => {
      for (let step = 0; step < 10; step++) sim.stepWorld(world);
      // Without towers, nothing is fired for it to show.
      game.render(world, 1, 10 / 60, pointing, []);
    };
    while (world.status === 'wave') draw();
    // Long enough for the last one to walk off.
    for (let picture = 0; picture < 30; picture++) draw();
    game.dispose();
    return level.startingLives - world.lives;
  });

  expect(lost).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
