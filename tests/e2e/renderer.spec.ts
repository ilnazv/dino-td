import { expect, test } from '@playwright/test';
import type { WebGLRenderer } from 'three';

test('a renderer can be shut down and another started on the same page', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  // An empty page of the development server, so that no other renderer runs beside these.
  await page.route('**/empty', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><div id="host" style="width: 640px; height: 360px"></div>',
    }),
  );
  await page.goto('/empty');

  const result = await page.evaluate(async () => {
    // Paths the development server knows, which the type check cannot follow.
    const load = (path: string) => import(path);
    const view = '/src/render/view.ts';
    const { GameView } = (await load(view)) as typeof import('../../src/render/view');
    const sim = (await load('/src/sim/world.ts')) as typeof import('../../src/sim/world');
    const levels = (await load('/src/data/levels.ts')) as typeof import('../../src/data/levels');
    const data = (await load('/src/data/towers.ts')) as typeof import('../../src/data/towers');

    // A moment with every kind of tower, and shots and dinos among them.
    const level = { ...levels.valleyLevel, startingMoney: 1000 };
    const world = sim.createWorld(level, 1);
    const tiles = [
      { x: 3, y: 3 },
      { x: 5, y: 4 },
      { x: 3, y: 5 },
    ];
    data.towers.forEach((tower, index) => {
      const tile = tiles[index];
      if (tile) sim.applyCommand(world, { type: 'buildTower', tower: tower.id, tile });
    });
    sim.applyCommand(world, { type: 'startWave' });
    for (let step = 0; step < 480; step++) sim.stepWorld(world);

    const host = document.getElementById('host') as HTMLElement;
    const drawAndDispose = () => {
      const game = new GameView(host, level);
      const pointing = {
        hovered: { x: 2, y: 3 },
        selected: { x: 3, y: 3 },
        picked: null,
        upgrade: null,
      };
      // The shots that are in the air at this moment.
      const fired = world.shots.map((shot) => ({ type: 'shotFired' as const, shot }));
      game.render(world, 1, 1 / 60, pointing, fired);
      const { renderer } = game as unknown as { renderer: WebGLRenderer };
      const canvases = host.querySelectorAll('canvas').length;
      // Read in the same task as the drawing, before the browser clears it.
      const picture = renderer.domElement.toDataURL();
      const drawn = { ...renderer.info.memory };
      game.dispose();
      return {
        canvases,
        picture,
        drawn,
        freed: { ...renderer.info.memory },
        contextLost: renderer.getContext().isContextLost(),
        canvasesLeft: host.querySelectorAll('canvas').length,
      };
    };
    return { towers: world.towers.length, first: drawAndDispose(), second: drawAndDispose() };
  });

  expect(result.towers).toBe(3);
  for (const view of [result.first, result.second]) {
    expect(view.canvases).toBe(1);
    expect(view.drawn.geometries).toBeGreaterThan(0);
    expect(view.drawn.textures).toBeGreaterThan(0);
    expect(view.freed).toMatchObject({ geometries: 0, textures: 0 });
    expect(view.contextLost).toBe(true);
    expect(view.canvasesLeft).toBe(0);
  }
  // Shapes and materials that both views use are uploaded again, so nothing is missing the second time.
  expect(result.second.picture).toBe(result.first.picture);
  expect(result.second.drawn).toEqual(result.first.drawn);
  expect(errors).toEqual([]);
});

test('the drawn range and the panel follow a tower range changed in the stats', async ({
  page,
}) => {
  await page.route('**/src/sim/stats.ts', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `export const towerStats = (world, { def }) => ({ ...def, range: 5 });
        export const dinoStats = (world, { def }) => def;
        export const burns = () => false;`,
    }),
  );
  // The game's page without its scripts, so that the test draws it and can look inside.
  const html = await (await page.request.get('/')).text();
  await page.route('**/empty', (route) =>
    route.fulfill({ contentType: 'text/html', body: html.replace(/<script.*?<\/script>/gs, '') }),
  );
  await page.goto('/empty');

  const ranges = await page.evaluate(async () => {
    const load = (path: string) => import(path);
    const view = '/src/render/view.ts';
    const { GameView } = (await load(view)) as typeof import('../../src/render/view');
    const { Hud } = (await load('/src/ui/hud.ts')) as typeof import('../../src/ui/hud');
    const sim = (await load('/src/sim/world.ts')) as typeof import('../../src/sim/world');
    const levels = (await load('/src/data/levels.ts')) as typeof import('../../src/data/levels');

    const level = levels.valleyLevel;
    const world = sim.createWorld(level, 1);
    const tile = { x: 3, y: 3 };
    sim.applyCommand(world, { type: 'buildTower', tower: 'spear', tile });
    const game = new GameView(document.getElementById('game') as HTMLElement, level);
    const ignore = () => {};
    const hud = new Hud({
      onBuildTower: ignore,
      onStartWave: ignore,
      onTogglePause: ignore,
      onChooseSpeed: ignore,
      onUpgradeTower: () => {},
      onSellTower: ignore,
      onSendCrew: ignore,
      onCallCrewBack: ignore,
      onRestart: ignore,
      onMap: ignore,
    });
    // Another grid can take its place.
    const isGridVisible = () => (game as unknown as { grid: { visible: boolean } }).grid.visible;
    type Marker = { visible: boolean; scale: { x: number } };
    const { rangeMarker, reachMarker } = game as unknown as Record<
      'rangeMarker' | 'reachMarker',
      Marker
    >;
    const drawnRange = (picked: (typeof level.towers)[number] | null) => {
      game.render(
        world,
        1,
        0,
        { hovered: picked ? tile : null, selected: tile, picked, upgrade: null },
        [],
      );
      return rangeMarker.scale.x;
    };
    const drawn = { built: drawnRange(null), picked: drawnRange(level.towers[1] ?? null) };
    const pageAt = (spot: typeof tile) => game.pageAt(spot);
    hud.update(world, { selected: tile, hovered: tile, picked: null, speed: 1, pageAt });
    // The tiles are outlined only while the player looks for one.
    const isOutlined = (selected: typeof tile | null) => {
      const picked = level.towers[1] ?? null;
      game.render(world, 1, 0, { hovered: tile, selected, picked, upgrade: null }, []);
      return isGridVisible();
    };
    const outlined = { looking: isOutlined(null), chosen: isOutlined(tile) };
    const before = reachMarker.visible;
    const upgrade = { ...level.towers[0], range: 5 } as (typeof level.towers)[number];
    game.render(world, 1, 0, { hovered: null, selected: tile, picked: null, upgrade }, []);
    const after = reachMarker.visible && reachMarker.scale.x;
    return { ...drawn, before, after, outlined };
  });

  expect(ranges).toEqual({
    built: 5,
    picked: 5,
    before: false,
    after: 5,
    outlined: { looking: true, chosen: false },
  });
  await expect(page.locator('#built-tower')).toContainText('Range: 5 tiles');
});

test('every shot is drawn when each picture covers many steps', async ({ page }) => {
  await page.route('**/empty', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><div id="host" style="width: 320px; height: 180px"></div>',
    }),
  );
  await page.goto('/empty');

  const shots = await page.evaluate(async () => {
    const load = (path: string) => import(path);
    const view = '/src/render/view.ts';
    const { GameView } = (await load(view)) as typeof import('../../src/render/view');
    const spear = (await load(
      '/src/render/towers/spear.ts',
    )) as typeof import('../../src/render/towers/spear');
    const { GameSession } = (await load(
      '/src/sim/session.ts',
    )) as typeof import('../../src/sim/session');
    const levels = (await load('/src/data/levels.ts')) as typeof import('../../src/data/levels');

    const level = { ...levels.valleyLevel, startingMoney: 1000 };
    const session = new GameSession(level, 1);
    for (const tile of [
      { x: 3, y: 3 },
      { x: 5, y: 4 },
      { x: 8, y: 4 },
    ]) {
      session.apply({ type: 'buildTower', tower: 'spear', tile });
    }
    session.apply({ type: 'startWave' });

    const game = new GameView(document.getElementById('host') as HTMLElement, level);
    const { shots } = game as unknown as { shots: { add: (effect: object) => void } };
    let drawn = 0;
    const add = shots.add.bind(shots);
    shots.add = (effect) => {
      if (effect instanceof spear.SpearFlight) drawn++;
      add(effect);
    };
    const pointing = { hovered: null, selected: null, picked: null, upgrade: null };
    // 12 or 13 steps to a picture, longer than a spear stays in the world.
    const seconds = 12.5 / 60;
    while (session.world.status === 'wave') {
      const events = session.advance(seconds);
      game.render(session.world, session.blend, seconds, pointing, events);
    }
    game.dispose();
    return { drawn, fired: session.world.nextShotId - 1 };
  });

  expect(shots.fired).toBeGreaterThan(5);
  expect(shots.drawn).toBe(shots.fired);
});

test('a drawn spear arrives in the frame that shows its hit', async ({ page }) => {
  await page.route('**/empty', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><div id="host" style="width: 320px; height: 180px"></div>',
    }),
  );
  await page.goto('/empty');

  const frames = await page.evaluate(async () => {
    const load = (path: string) => import(path);
    const view = '/src/render/view.ts';
    const { GameView } = (await load(view)) as typeof import('../../src/render/view');
    const { Flash } = (await load(
      '/src/render/puffs.ts',
    )) as typeof import('../../src/render/puffs');
    const { GameSession } = (await load(
      '/src/sim/session.ts',
    )) as typeof import('../../src/sim/session');
    const levels = (await load('/src/data/levels.ts')) as typeof import('../../src/data/levels');

    const level = { ...levels.valleyLevel, startingMoney: 1000 };
    const session = new GameSession(level, 1);
    for (const tile of [
      { x: 3, y: 3 },
      { x: 5, y: 4 },
      { x: 8, y: 4 },
    ]) {
      session.apply({ type: 'buildTower', tower: 'spear', tile });
    }
    session.apply({ type: 'startWave' });

    const game = new GameView(document.getElementById('host') as HTMLElement, level);
    const { shots } = game as unknown as { shots: { add: (added: object) => void } };
    let flashes = 0;
    const add = shots.add.bind(shots);
    shots.add = (added) => {
      // Every spear that hits flashes once.
      if (added instanceof Flash) flashes++;
      add(added);
    };
    const pointing = { hovered: null, selected: null, picked: null, upgrade: null };
    const seen: { hits: number; flashes: number }[] = [];
    // Uneven frames, both shorter and longer than a step, as a busy screen gives.
    const lengths = [0.0071, 0.0163, 0.0312, 0.0119];
    for (let frame = 0; session.world.status === 'wave'; frame++) {
      const seconds = lengths[frame % lengths.length] ?? 0;
      const events = session.advance(seconds);
      flashes = 0;
      game.render(session.world, session.blend, seconds, pointing, events);
      const hits = events.filter(({ type }) => type === 'dinoHit').length;
      // The wave's last frame can end it with spears still in the air.
      if (session.world.status === 'wave') seen.push({ hits, flashes });
    }
    game.dispose();
    return seen;
  });

  expect(frames.filter(({ hits }) => hits > 0).length).toBeGreaterThan(5);
  expect(frames.map(({ flashes }) => flashes)).toEqual(frames.map(({ hits }) => hits));
});
