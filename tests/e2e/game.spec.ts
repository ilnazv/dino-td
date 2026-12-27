import { expect, type Page, test } from '@playwright/test';
import { GRASS, restartGame, startGame } from './helpers/game';

test('the map loads and responds to mouse and keyboard', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await startGame(page);
  const canvas = page.locator('#game');
  const selected = page.locator('#selected');
  const pause = page.locator('#pause');

  // The camera starts over the middle of the map.
  await canvas.click();
  await expect(selected).toHaveText(/^\d+, \d+$/);
  const centreTile = await selected.textContent();
  await page.keyboard.press('Escape');
  await expect(selected).toHaveText('none');

  // After panning, the same spot on screen is a different tile.
  await page.keyboard.down('d');
  await page.waitForTimeout(500);
  await page.keyboard.up('d');
  await canvas.click();
  await expect(selected).toHaveText(/^\d+, \d+$/);
  await expect(selected).not.toHaveText(centreTile ?? '');
  await canvas.click({ button: 'right' });
  await expect(selected).toHaveText('none');

  // Buttons without words have names, and show them with their key when pointed at.
  await expect(page.locator('#start-wave')).toHaveAccessibleName('Start wave');
  await expect(pause).toHaveAttribute('data-tip', 'Pause (Space)');
  await expect(page.locator('#towers img')).toHaveCount(3);

  // Shortcuts still work after the button that was clicked waits for a moment.
  await page.locator('#start-wave').click();
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  const menu = page.getByRole('dialog', { name: 'Paused' });
  await page.keyboard.press('Space');
  await expect(menu).toBeVisible();
  await page.keyboard.press('Space');
  await expect(menu).toBeHidden();

  expect(errors).toEqual([]);
});

test('dragging the map moves it with the mouse, and never clicks', async ({ page }) => {
  await startGame(page);
  const canvas = page.locator('#game');
  const selected = page.locator('#selected');
  const target = { x: GRASS.x + 130, y: GRASS.y + 90 };
  const drag = async (from: typeof GRASS, to: typeof GRASS, button: 'left' | 'middle') => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down({ button });
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up({ button });
  };
  await canvas.click({ position: GRASS });
  await expect(selected).toHaveText(/^\d+, \d+$/);
  const tile = (await selected.textContent()) ?? '';
  await page.keyboard.press('Escape');

  // The ground that was grabbed is still under the mouse. A drag selects nothing.
  await drag(GRASS, target, 'left');
  await page.waitForTimeout(200);
  await expect(selected).toHaveText('none');
  await canvas.click({ position: target });
  await expect(selected).toHaveText(tile);

  // The middle button drags it back, and a picked tower is not built by dragging.
  await drag(target, GRASS, 'middle');
  await page.keyboard.press('Escape');
  await page.keyboard.press('1');
  await drag(GRASS, target, 'left');
  await drag(target, GRASS, 'left');
  await page.waitForTimeout(200);
  await expect(page.locator('#money')).toHaveText('240');

  // A click with a slightly unsteady hand still builds.
  await drag(GRASS, { x: GRASS.x + 2, y: GRASS.y + 1 }, 'left');
  await expect(page.locator('#money')).toHaveText('215');
  await canvas.click({ position: GRASS });
  await expect(selected).toHaveText(tile);

  // A drag goes on over the interface.
  await page.keyboard.press('Escape');
  const stats = await page.locator('#stats').boundingBox();
  if (!stats) throw new Error('The stats are not shown');
  const overStats = { x: stats.x + 40, y: stats.y + 15 };
  await drag({ x: overStats.x + 100, y: overStats.y + 150 }, overStats, 'left');
  await canvas.click({ position: { x: GRASS.x - 100, y: GRASS.y - 150 } });
  await expect(selected).toHaveText(tile);
});

test('a tower can be picked with its key, placed and cancelled', async ({ page }) => {
  await startGame(page);
  const canvas = page.locator('#game');
  const money = page.locator('#money');
  const selected = page.locator('#selected');
  const sign = page.locator('#tile-sign');

  // The sign at the mouse says what a click does there.
  await page.mouse.move(GRASS.x, GRASS.y);
  await expect(sign).toHaveText('Click to build here');
  await page.keyboard.press('1');
  await expect(sign).toHaveText('Build Spear thrower');
  await page.mouse.move(640, 360);
  await expect(sign).toHaveText('Spear thrower: not here');
  await canvas.click({ position: GRASS });
  await expect(money).toHaveText('215');

  // One pick builds one tower, so the next click selects it.
  await expect(sign).toBeHidden();
  await canvas.click({ position: GRASS });
  await expect(selected).toHaveText(/^\d+, \d+$/);
  await expect(money).toHaveText('215');
  await page.keyboard.press('Escape');

  // The same key, Esc and the right button let go of it.
  await page.keyboard.press('2');
  await expect(sign).toContainText('Catapult');
  await page.keyboard.press('2');
  await expect(sign).toBeHidden();
  await page.keyboard.press('2');
  await expect(sign).toContainText('Catapult');
  await page.keyboard.press('Escape');
  await expect(sign).toBeHidden();
  await page.keyboard.press('3');
  await expect(sign).toContainText('Tar sprayer');
  await canvas.click({ button: 'right', position: GRASS });
  await expect(sign).toBeHidden();
});

test('a click on free grass offers the towers around it, and another click builds one', async ({
  page,
}) => {
  await startGame(page);
  const canvas = page.locator('#game');
  const money = page.locator('#money');
  const panel = page.locator('#build-panel');
  const towers = page.locator('#towers button');
  const card = page.locator('#offered-tower');
  const catapult = page.getByRole('button', { name: '2: Catapult (40)' });
  await expect(panel).toBeHidden();

  await canvas.click({ position: GRASS });
  await expect(towers).toHaveCount(3);
  // They open with an animation.
  await expect.poll(async () => (await towers.last().boundingBox())?.width).toBe(66);
  for (const tower of await towers.all()) {
    const box = await tower.boundingBox();
    if (!box) throw new Error('Not on the page');
    const [x, y] = [box.x + box.width / 2 - GRASS.x, box.y + box.height / 2 - GRASS.y];
    expect(Math.hypot(x, y)).toBeLessThan(90);
  }
  // One is above the tile and the others are on both sides below it.
  const boxOf = async (index: number) => {
    const box = await towers.nth(index).boundingBox();
    if (!box) throw new Error('Not on the page');
    return box;
  };
  const [left, top, right] = [await boxOf(0), await boxOf(1), await boxOf(2)];
  expect(top.y).toBeLessThan(left.y - 50);
  expect(right.y).toBeCloseTo(left.y);
  expect(right.x).toBeGreaterThan(left.x + 80);

  // Pointing at one describes it and shows its range on the map.
  const picture = () =>
    page.locator('#game').screenshot({ style: '#hud { opacity: 0 }', animations: 'disabled' });
  await expect(card).toBeHidden();
  const before = await picture();
  await catapult.hover();
  await expect(card).toContainText('fast dinos outrun them');
  await expect(card).toContainText('Damage: 25');
  expect(await picture()).not.toEqual(before);
  await expect(money).toHaveText('240');
  await catapult.click();
  await expect(money).toHaveText('200');
  await expect(panel).toBeHidden();

  // Clicking it must not stop Enter from starting a wave.
  await page.keyboard.press('Enter');
  await expect(page.locator('#wave')).toHaveText('1 / 10');

  // The road, objects and towers offer nothing to build.
  await canvas.click({ position: GRASS });
  await expect(page.locator('#tower-panel')).toContainText('Catapult');
  await expect(panel).toBeHidden();
  await canvas.click();
  await expect(page.locator('#obstacle-panel')).toBeVisible();
  await expect(panel).toBeHidden();
  await canvas.click({ position: { x: 480, y: 350 } });
  await expect(page.locator('#selected')).toHaveText(/^\d+, \d+$/);
  await expect(page.locator('#obstacle-panel')).toBeHidden();
  await expect(panel).toBeHidden();
});

test('the keys build on the selected tile, and so do Tab and Enter', async ({ page }) => {
  await startGame(page);
  const canvas = page.locator('#game');
  const money = page.locator('#money');
  const panel = page.locator('#build-panel');
  await canvas.click({ position: GRASS });
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();

  await canvas.click({ position: GRASS });
  await expect(panel).toBeVisible();
  await page.keyboard.press('3');
  await expect(money).toHaveText('205');
  await expect(panel).toBeHidden();
  await canvas.click({ position: GRASS });
  await expect(page.locator('#tower-panel')).toContainText('Range: 2 tiles');

  await canvas.click({ position: { x: GRASS.x + 210, y: GRASS.y - 60 } });
  await expect(panel).toBeVisible();
  const spear = page.getByRole('button', { name: '1: Spear thrower (25)' });
  for (let i = 0; i < 20 && !(await spear.evaluate((one) => one === document.activeElement)); i++)
    await page.keyboard.press('Tab');
  await expect(page.locator('#offered-tower')).toContainText('Spear thrower');
  await page.keyboard.press('Enter');
  await expect(money).toHaveText('180');
  await expect(page.locator('#wave')).toHaveText('0 / 10');
});

test('a tower can be selected and sold', async ({ page }) => {
  await startGame(page);
  const canvas = page.locator('#game');
  const money = page.locator('#money');
  const selected = page.locator('#selected');
  const panel = page.locator('#tower-panel');
  const sell = page.getByRole('button', { name: 'Sell for 25, all you paid' });

  await page.keyboard.press('1');
  await canvas.click({ position: GRASS });
  await expect(money).toHaveText('215');
  await expect(panel).toBeHidden();

  await canvas.click({ position: GRASS });
  await expect(panel).toContainText('Spear thrower');
  await expect(panel).toContainText('Range: 2.5 tiles');
  await expect(sell).toBeVisible();
  const towerTile = (await selected.textContent()) ?? '';
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();

  // The top of the tower covers the tile behind it, but clicking it still selects the tower.
  await canvas.click({ position: { x: GRASS.x - 8, y: GRASS.y - 56 } });
  await expect(panel).toBeVisible();
  await expect(selected).toHaveText(towerTile);
  await canvas.click({ button: 'right' });
  await expect(panel).toBeHidden();

  await canvas.click({ position: GRASS });
  await expect(panel).toBeVisible();
  await canvas.click({ position: { x: 760, y: 360 } });
  await expect(panel).toBeHidden();
  await expect(selected).toHaveText(/^\d+, \d+$/);

  await canvas.click({ position: GRASS });
  await sell.click();
  // It was only just built, so all of its price comes back.
  await expect(money).toHaveText('240');
  await expect(panel).toBeHidden();
  await expect(selected).toHaveText('none');

  // Selling must not stop Enter from starting a wave, and the tile is free again.
  await page.keyboard.press('Enter');
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await page.keyboard.press('1');
  await canvas.click({ position: GRASS });
  await canvas.click({ position: GRASS });
  await expect(panel).toBeVisible();
});

test('the upgrades fit in a small window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  // These unlock all branches of the catapult.
  await page.addInitScript(() =>
    localStorage.setItem(
      'dino-td.finished-levels',
      JSON.stringify(['valley', 'horseshoe', 'waterhole']),
    ),
  );
  await startGame(page);
  const money = page.locator('#money');
  // Somewhere free, as the map lies differently at this size.
  const position = { x: 250, y: 300 };
  await page.keyboard.press('2');
  await expect(async () => {
    position.x += 40;
    await page.locator('#game').hover({ position });
    await expect(page.locator('#tile-sign')).toHaveText('Build Catapult', { timeout: 1000 });
  }).toPass();
  await page.locator('#game').click({ position });
  await expect(money).toHaveText('200');
  await page.locator('#game').click({ position });
  await expect(page.locator('#tower-panel')).toBeVisible();
  await page.keyboard.press('1');
  await expect(page.locator('#tower-details')).toContainText('Big boulder');
  const top = await page.locator('#stats').boundingBox();
  const parts = page.locator('#tower-details, #tower-sign, #branches button');
  await expect(parts).toHaveCount(8);
  for (const part of await parts.all()) {
    const box = await part.boundingBox();
    if (!top || !box) throw new Error('Not on the page');
    expect(box.y).toBeGreaterThan(top.y + top.height);
    expect(box.y + box.height).toBeLessThan(600);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(800);
  }
});

test('the next wave starts on the map, where the road comes in', async ({ page }) => {
  await startGame(page);
  const middle = async () => {
    const box = await page.locator('#start-wave').boundingBox();
    if (!box) throw new Error('The button is not on the page');
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const before = await middle();
  expect(before.x).toBeGreaterThan(420);
  expect(before.x).toBeLessThan(500);
  expect(before.y).toBeGreaterThan(100);
  expect(before.y).toBeLessThan(170);

  // It moves along with the map.
  await page.mouse.move(GRASS.x, GRASS.y);
  await page.mouse.down();
  await page.mouse.move(GRASS.x + 60, GRASS.y + 40, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Math.round((await middle()).x - before.x)).toBe(60);
  expect(Math.round((await middle()).y - before.y)).toBe(40);

  // Where the entrance goes out of sight, it stays in reach, below the top bar.
  await page.mouse.move(GRASS.x + 300, GRASS.y + 300);
  await page.mouse.down();
  await page.mouse.move(GRASS.x - 500, GRASS.y - 300, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await middle()).x).toBeLessThan(before.x - 100);
  await expect(page.locator('#start-wave')).toBeInViewport({ ratio: 1 });
  await page.locator('#start-wave').click();
  await expect(page.locator('#wave')).toHaveText('1 / 10');
});

test('the buttons of the top bar stay where they are while its numbers change', async ({
  page,
}) => {
  await startGame(page);
  // The numbers stay on the page only until the next frame, so they are measured at once.
  const places = (numbers: Record<string, string> = {}) =>
    page.evaluate((texts) => {
      for (const [id, text] of Object.entries(texts)) {
        const element = document.getElementById(id);
        if (element) element.textContent = text;
      }
      return [...document.querySelectorAll('#stats button')].map((button) => {
        const { x, y, width, height } = button.getBoundingClientRect();
        return [x, y, width, height];
      });
    }, numbers);
  const before = await places();
  expect(before).toHaveLength(4);
  expect(await places({ lives: '3', money: '0', wave: '1 / 10' })).toEqual(before);
  expect(await places({ lives: '20', money: '88888', wave: '10 / 10' })).toEqual(before);

  await page.keyboard.press('Enter');
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await page.mouse.move(700, 600);
  expect(await places()).toEqual(before);

  await page.locator('.stat').first().hover();
  // On a slow computer the first dinos have got through by now.
  await expect(page.getByLabel('Lives', { exact: true })).toHaveText(/^\d+$/);
  await expect(page.locator('.stat').first()).toHaveAttribute('data-tip', 'Lives');
});

test('the controls show only after a click on the question mark', async ({ page }) => {
  await startGame(page);
  const help = page.locator('#help');
  const button = page.getByRole('button', { name: 'Controls' });
  await expect(help).toBeHidden();

  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(help).toContainText('move the map');
  await expect(help).toBeInViewport({ ratio: 1 });
  // The keyboard still belongs to the game.
  await page.keyboard.press('Enter');
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await expect(help).toBeVisible();

  await button.click();
  await expect(help).toBeHidden();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('an object shows its name and blocks building', async ({ page }) => {
  await startGame(page);
  const canvas = page.locator('#game');
  const panel = page.locator('#obstacle-panel');

  // The pond is in the middle of the map.
  await canvas.click();
  await expect(panel).toContainText('Pond');
  // It stands around the pond and moves with the map.
  const middle = async () => {
    const box = await page.locator('#crew').boundingBox();
    if (!box) throw new Error('The button is not on the page');
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  await expect.poll(async () => (await page.locator('#crew').boundingBox())?.width).toBe(66);
  const before = await middle();
  expect(Math.hypot(before.x - 640, before.y - 360)).toBeLessThan(150);
  await page.mouse.move(GRASS.x, GRASS.y);
  await page.mouse.down();
  await page.mouse.move(GRASS.x + 60, GRASS.y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Math.round((await middle()).x - before.x)).toBe(60);
  await page.mouse.down();
  await page.mouse.move(GRASS.x, GRASS.y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Math.round((await middle()).x - before.x)).toBe(0);
  await canvas.click({ position: GRASS });
  await expect(panel).toBeHidden();

  // The tower stays picked where it cannot be built, and can still be built beside it.
  await page.keyboard.press('Escape');
  await page.keyboard.press('1');
  await canvas.click();
  await expect(page.locator('#money')).toHaveText('240');
  await canvas.click({ position: GRASS });
  await expect(page.locator('#money')).toHaveText('215');
});

test('villagers clear an object in a wave, and a tower can stand there', async ({ page }) => {
  await startFrozenGame(page);
  const boulder = { x: 503, y: 272 };
  const canvas = page.locator('#game');
  const panel = page.locator('#obstacle-panel');
  const crew = page.locator('#crew');
  const pass = (seconds: number) => page.clock.runFor(seconds * 1000);

  await canvas.click({ position: boulder });
  await pass(1);
  await expect(panel).toContainText('Boulder');
  await expect(panel).toContainText('can clear it in 1 wave');
  await crew.click();
  await pass(1);
  await expect(panel).toContainText('1 wave left');
  await expect(crew).toHaveText('Call back');
  await expect(page.locator('#money')).toHaveText('240');

  await page.keyboard.press('Enter');
  await pass(1);
  await expect(panel).toBeVisible();
  // No dino is left, so the wave counts.
  await passUntilBreak(page);
  await expect(panel).toBeHidden();
  await page.keyboard.press('1');
  await canvas.click({ position: { x: boulder.x, y: 281 } });
  await pass(1);
  // The wave paid 50, and the tower cost 25.
  await expect(page.locator('#money')).toHaveText('265');

  // The next game has it again.
  await restartGame(page, () => pass(1));
  await page.keyboard.press('Escape');
  await canvas.click({ position: boulder });
  await pass(1);
  await expect(panel).toContainText('Boulder');
});

/** Starts a game whose time moves only when the test says so, however slow the computer is. */
async function startFrozenGame(page: Page): Promise<void> {
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 200);
  });
  await startGame(page);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
}

/** Runs time forward until no dino of a wave is left. Returns how many seconds that took. */
async function passUntilBreak(page: Page): Promise<number> {
  const money = async () => Number(await page.locator('#money').textContent());
  let before = await money();
  for (let seconds = 0.5; seconds < 40; seconds += 0.5) {
    await page.clock.runFor(500);
    // Getting through a wave pays at least 50, and a dino much less.
    const now = await money();
    if (now >= before + 40) return seconds;
    before = now;
  }
  throw new Error('The wave does not end');
}

test('the game runs two or three times as fast when asked', async ({ page }) => {
  await startFrozenGame(page);
  const speed = (name: string) => page.getByRole('button', { name, exact: true });
  const start = page.locator('#start-wave');
  await expect(speed('x1')).toHaveAttribute('aria-pressed', 'true');

  // Nothing stops the first wave, which takes between 9 and 18 seconds to walk through.
  await speed('x3').click();
  await page.clock.runFor(400);
  await expect(speed('x3')).toHaveAttribute('aria-pressed', 'true');
  await expect(speed('x1')).toHaveAttribute('aria-pressed', 'false');
  // Clicking it left the keyboard to the game.
  await page.keyboard.press('Enter');
  await page.clock.runFor(400);
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await expect(start).toBeVisible();
  expect(await passUntilBreak(page)).toBeLessThanOrEqual(6.5);

  // A new game keeps the speed.
  await restartGame(page, () => page.clock.runFor(400));
  await expect(speed('x3')).toHaveAttribute('aria-pressed', 'true');

  await speed('x1').click();
  await page.keyboard.press('Enter');
  await page.clock.runFor(400);
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await page.clock.runFor(6_500);
  await expect(start).toBeVisible();
});

test('the next wave starts by itself, or earlier for a bonus that gets less', async ({ page }) => {
  await startFrozenGame(page);
  const start = page.locator('#start-wave');
  const wave = page.locator('#wave');
  const money = page.locator('#money');
  const bonus = async () =>
    Number(/for (\d+) money/.exec((await start.getAttribute('aria-label')) ?? '')?.[1]);

  // The first wave waits for the player, and a double click starts only one.
  await page.clock.runFor(15_000);
  await expect(wave).toHaveText('0 / 10');
  await start.dblclick();
  await page.keyboard.press('Enter');
  await page.clock.runFor(400);
  await expect(wave).toHaveText('1 / 10');
  await expect(start).toBeDisabled();

  expect(await bonus()).toBe(10);
  await page.clock.runFor(1_800);
  await expect(start).toBeEnabled();
  const first = await bonus();
  expect(first).toBeGreaterThanOrEqual(9);
  await page.clock.runFor(4_000);
  const second = await bonus();
  expect(second).toBeLessThan(first - 2);
  await start.click();
  await page.clock.runFor(400);
  await expect(wave).toHaveText('2 / 10');
  await expect(money).toHaveText(String(240 + second));
  await expect(page.locator('#start-bonus')).toHaveText(`+${second}`);

  // Both waves pay once the map is clear: 50 and 55. Then the next one comes by itself.
  await passUntilBreak(page);
  await expect(money).toHaveText(String(240 + second + 105));
  await page.clock.runFor(5_000);
  await expect(wave).toHaveText('2 / 10');
  await expect(start).toBeEnabled();
  expect(await bonus()).toBe(1);
  await page.clock.runFor(5_500);
  await expect(wave).toHaveText('3 / 10');
  await expect(money).toHaveText(String(240 + second + 105));

  // Or earlier, when the player does not want to wait for the end of the break.
  await passUntilBreak(page);
  const paid = Number(await money.textContent());
  await start.click();
  await page.clock.runFor(400);
  await expect(wave).toHaveText('4 / 10');
  await expect(money).toHaveText(String(paid + 1));
});

test('a paused game shows a menu, and nothing else reacts', async ({ page }) => {
  await startFrozenGame(page);
  const menu = page.getByRole('dialog', { name: 'Paused' });
  const pass = () => page.clock.runFor(400);
  const pause = page.locator('#pause');
  // Also before the first wave.
  await pause.click();
  await pass();
  await expect(menu).toBeVisible();
  const box = await menu.boundingBox();
  expect(box && Math.abs(box.x + box.width / 2 - 640)).toBeLessThan(2);

  const entrance = await page.locator('#start-wave').boundingBox();
  for (const key of ['Enter', '1']) await page.keyboard.press(key);
  await page.mouse.click(GRASS.x, GRASS.y);
  await page.keyboard.down('d');
  await pass();
  await page.keyboard.up('d');
  await expect(page.locator('#wave')).toHaveText('0 / 10');
  await expect(page.locator('#money')).toHaveText('240');
  await expect(page.locator('#tile-sign')).toBeHidden();
  expect(await page.locator('#start-wave').boundingBox()).toEqual(entrance);

  await menu.getByRole('button', { name: 'Resume' }).click();
  await pass();
  await expect(menu).toBeHidden();
  await pause.click();
  await pass();
  await page.keyboard.press('Escape');
  await pass();
  await expect(menu).toBeHidden();

  await page.keyboard.press('Enter');
  await pass();
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await page.keyboard.press('Space');
  await pass();
  // Restarting and leaving give up the game, so both ways to do either ask first.
  const again = page.getByRole('dialog', { name: 'Restart the level?' });
  await menu.getByRole('button', { name: 'Restart' }).click();
  await expect(again).toContainText('not saved');
  await again.getByRole('button', { name: 'Cancel' }).click();
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Resume' }).click();
  await pass();
  await page.locator('#restart-level').click();
  await pass();
  await expect(again).toBeVisible();
  await page.keyboard.press('Escape');
  await pass();
  await expect(again).toBeHidden();
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await page.keyboard.press('Space');
  await pass();
  await menu.getByRole('button', { name: 'Restart' }).click();
  await again.getByRole('button', { name: 'Restart' }).click();
  await pass();
  await expect(again).toBeHidden();
  await expect(menu).toBeHidden();
  await expect(page.locator('#wave')).toHaveText('0 / 10');

  await page.keyboard.press('Space');
  await pass();
  const question = page.getByRole('dialog', { name: 'Leave the level?' });
  await menu.getByRole('button', { name: 'Level map' }).click();
  await expect(question).toContainText('not saved');
  await question.getByRole('button', { name: 'Stay' }).click();
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Resume' }).click();
  await pass();
  await page.locator('#to-map').click();
  await pass();
  await expect(question).toBeVisible();
  await page.keyboard.press('Escape');
  await pass();
  await expect(question).toBeHidden();
  await expect(menu).toBeHidden();
  await page.locator('#to-map').click();
  await pass();
  await question.getByRole('button', { name: 'Leave' }).click();
  await expect(question).toBeHidden();
  await expect(page.getByRole('button', { name: /1\. Valley/ })).toBeVisible();
});

test('an undefended game is lost and can be played again', async ({ page }) => {
  // Drawing is the slow part of running time forward, above all on CI, which has no graphics card.
  // So draw a small picture, only five times per game second. The simulation still takes every step.
  await page.setViewportSize({ width: 480, height: 360 });
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 200);
  });
  await startGame(page);
  const result = page.locator('#result');
  const start = page.locator('#start-wave');

  // The waves after the first start by themselves.
  await page.keyboard.press('Enter');
  for (let i = 0; i < 10 && !(await result.isVisible()); i++) await page.clock.runFor(20_000);

  await expect(result).toContainText('The dinos got through.');
  await expect(page.locator('#next-level')).toBeHidden();
  await expect(page.locator('#lives')).toHaveText('0');
  await page.locator('#restart').click();
  await expect(result).toBeHidden();
  await expect(page.locator('#lives')).toHaveText('20');
  await expect(page.locator('#wave')).toHaveText('0 / 10');
  await expect(start).toBeVisible();
});
