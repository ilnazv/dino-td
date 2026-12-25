import { expect, type Page, test } from '@playwright/test';
import { GRASS, startGame } from './helpers/game';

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
  await expect(page.locator('#start-wave')).toHaveAttribute('data-tip', 'Start wave (Enter)');
  await expect(page.locator('#towers img')).toHaveCount(3);

  // Shortcuts still work after the button that was clicked becomes disabled.
  await expect(pause).toBeDisabled();
  await page.locator('#start-wave').click();
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await expect(page.locator('#start-wave')).toBeDisabled();
  await page.keyboard.press('Space');
  await expect(pause).toHaveAccessibleName('Resume');
  await pause.click();
  await expect(pause).toHaveAccessibleName('Pause');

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
  await page.keyboard.press('1');
  await drag(GRASS, target, 'left');
  await drag(target, GRASS, 'left');
  await page.waitForTimeout(200);
  await expect(page.locator('#money')).toHaveText('600');

  // A click with a slightly unsteady hand still builds.
  await drag(GRASS, { x: GRASS.x + 2, y: GRASS.y + 1 }, 'left');
  await expect(page.locator('#money')).toHaveText('550');
  await page.keyboard.press('Escape');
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

test('a spear thrower can be picked, placed and cancelled', async ({ page }) => {
  await startGame(page);
  const canvas = page.locator('#game');
  const money = page.locator('#money');
  const selected = page.locator('#selected');
  const spear = page.getByRole('button', { name: /Spear thrower/ });

  // The tower stays picked, but the tile is now taken.
  await page.keyboard.press('1');
  await expect(spear).toHaveAttribute('aria-pressed', 'true');
  await canvas.click({ position: GRASS });
  await expect(money).toHaveText('550');
  await canvas.click({ position: GRASS });
  await expect(money).toHaveText('550');
  await expect(selected).toHaveText('none');

  // Once cancelled, clicking selects tiles again.
  await canvas.click({ button: 'right' });
  await expect(spear).toHaveAttribute('aria-pressed', 'false');
  await canvas.click({ position: GRASS });
  await expect(selected).toHaveText(/^\d+, \d+$/);

  // The buttons come back once the tower is let go.
  await expect(spear).toBeHidden();
  await page.keyboard.press('Escape');

  // Clicking the button must not stop Enter from starting a wave.
  await spear.click();
  await expect(spear).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await expect(spear).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(spear).toHaveAttribute('aria-pressed', 'false');
});

test('a catapult can be picked by key or button and costs 100', async ({ page }) => {
  await startGame(page);
  const money = page.locator('#money');
  const catapult = page.getByRole('button', { name: '2: Catapult (100)' });

  await page.keyboard.press('2');
  await expect(catapult).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('2');
  await expect(catapult).toHaveAttribute('aria-pressed', 'false');

  await catapult.click();
  await expect(catapult).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#game').click({ position: GRASS });
  await expect(money).toHaveText('500');
});

test('a tower is described when its button is pointed at, reached or picked', async ({ page }) => {
  await startGame(page);
  const card = page.locator('#offered-tower');
  const catapult = page.getByRole('button', { name: /Catapult/ });
  await expect(card).toBeHidden();

  await catapult.hover();
  await expect(card).toContainText('fast dinos outrun them');
  await expect(card).toContainText('Damage: 25');
  await page.mouse.move(640, 200);
  await expect(card).toBeHidden();

  await page.locator('#towers button').first().focus();
  await page.keyboard.press('Tab');
  await expect(catapult).toBeFocused();
  await expect(card).toContainText('Catapult');
  await catapult.blur();
  await expect(card).toBeHidden();

  await page.keyboard.press('3');
  await expect(card).toContainText('Slows by: 40%');
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
});

test('a tar sprayer can be picked by key or button and costs 75', async ({ page }) => {
  await startGame(page);
  const sprayer = page.getByRole('button', { name: '3: Tar sprayer (75)' });
  await page.keyboard.press('3');
  await expect(sprayer).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('3');
  await expect(sprayer).toHaveAttribute('aria-pressed', 'false');

  await sprayer.click();
  await expect(sprayer).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#game').click({ position: GRASS });
  await expect(page.locator('#money')).toHaveText('525');

  await page.keyboard.press('Escape');
  await page.locator('#game').click({ position: GRASS });
  await expect(page.locator('#tower-panel')).toContainText('Tar sprayer');
  await expect(page.locator('#tower-panel')).toContainText('Range: 2 tiles');
});

test('a tower can be selected and sold', async ({ page }) => {
  await startGame(page);
  const canvas = page.locator('#game');
  const money = page.locator('#money');
  const selected = page.locator('#selected');
  const panel = page.locator('#tower-panel');
  const sell = page.getByRole('button', { name: 'Sell for 35' });

  await page.keyboard.press('1');
  await canvas.click({ position: GRASS });
  await expect(money).toHaveText('550');
  await expect(panel).toBeHidden();
  await page.keyboard.press('Escape');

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
  await expect(money).toHaveText('585');
  await expect(panel).toBeHidden();
  await expect(selected).toHaveText('none');

  // Selling must not stop Enter from starting a wave, and the tile is free again.
  await page.keyboard.press('Enter');
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  // Pause, or the new tower may already earn money while the test looks.
  await page.keyboard.press('Space');
  await expect(page.locator('#pause')).toHaveAccessibleName('Resume');
  await page.keyboard.press('1');
  await canvas.click({ position: GRASS });
  await expect(money).toHaveText('535');
});

/** Builds the tower of this key on a tile and selects it. */
async function buildAndSelect(page: Page, key: string, position = GRASS): Promise<void> {
  await page.keyboard.press(key);
  await page.locator('#game').click({ position });
  await page.keyboard.press('Escape');
  await page.locator('#game').click({ position });
  await expect(page.locator('#tower-panel')).toBeVisible();
}

test('the upgrade tree compares upgrades and buys with the second click', async ({ page }) => {
  await startGame(page);
  const money = page.locator('#money');
  const panel = page.locator('#tower-panel');
  const details = page.locator('#tower-details');
  const bar = page.locator('#tower-bar');
  const boulder = page.getByRole('button', { name: 'Upgrade to Big boulder for 80' });
  const net = page.getByRole('button', { name: 'Upgrade to Net of stones for 75' });
  const picture = () =>
    page.locator('#game').screenshot({ style: '#hud { opacity: 0 }', animations: 'disabled' });

  await buildAndSelect(page, '2');
  await expect(money).toHaveText('500');
  await expect(bar).toBeHidden();
  await expect(details).toContainText('Catapult');
  await expect(panel).toContainText('Giant boulders');
  await expect(panel).toContainText('Stone rain');
  await expect(page.getByAltText('Good against Compy')).toBeVisible();

  const before = await picture();
  await boulder.hover();
  await expect(details).toContainText('Big boulder');
  await expect(details).toContainText('Damage: 25 → 42');
  await expect(details).toContainText('Range: 3.5 tiles');
  // The circle on the map.
  expect(await picture()).not.toEqual(before);

  // One click only holds on to it, and Esc lets go before it closes the tree.
  await boulder.click();
  await expect(boulder).toHaveAttribute('aria-pressed', 'true');
  await expect(money).toHaveText('500');
  await page.mouse.move(700, 300);
  await expect(details).toContainText('Big boulder');
  await expect(page.getByRole('button', { name: 'Upgrade for 80' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(details).toContainText('Catapult');
  await expect(panel).toBeVisible();

  // The second step of a branch can be looked at, but not bought yet.
  await page.getByRole('button', { name: 'Twin rockslide for 100, later' }).click();
  await expect(details).toContainText('Throwers: 1 → 2');
  await expect(details).toContainText('Needs Net of stones first.');

  await net.click();
  await net.click();
  await expect(money).toHaveText('425');
  await page.mouse.move(700, 300);
  await expect(details).toContainText('Net of stones');
  await expect(details).toContainText('Hits within: 1.4 tiles');
  await expect(details).toContainText('Point at an upgrade to compare it.');
  await expect(
    page.getByRole('button', { name: 'Upgrade to Twin rockslide for 100' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Net of stones, bought' })).toBeVisible();
  await page.getByRole('button', { name: 'Big boulder for 80, on a closed branch' }).click();
  await expect(details).toContainText('This tower took another branch.');
  await page.getByRole('button', { name: 'Sell for 122' }).click();
  await expect(money).toHaveText('547');
  await expect(panel).toBeHidden();
  await expect(bar).toBeVisible();
});

test('upgrades can be bought with the keys or with Tab and Enter, if there is money', async ({
  page,
}) => {
  await startGame(page);
  const money = page.locator('#money');
  const details = page.locator('#tower-details');

  await buildAndSelect(page, '2');
  await page.keyboard.press('1');
  await expect(details).toContainText('Big boulder');
  await expect(money).toHaveText('500');
  await page.keyboard.press('1');
  await expect(money).toHaveText('420');
  await page.getByRole('button', { name: 'Sell for 126' }).click();
  await expect(money).toHaveText('546');

  await buildAndSelect(page, '2');
  await expect(money).toHaveText('446');
  const net = page.getByRole('button', { name: 'Upgrade to Net of stones for 75' });
  for (let i = 0; i < 20 && !(await net.evaluate((one) => one === document.activeElement)); i++)
    await page.keyboard.press('Tab');
  await expect(details).toContainText('Net of stones');
  await page.keyboard.press('Enter');
  await expect(money).toHaveText('446');
  await page.keyboard.press('Enter');
  await expect(money).toHaveText('371');
  // Goes on from the next upgrade.
  await expect(
    page.getByRole('button', { name: 'Upgrade to Twin rockslide for 100' }),
  ).toBeFocused();
  // Enter bought the upgrade and did not start a wave.
  await expect(page.locator('#wave')).toHaveText('0 / 10');
  await page.getByRole('button', { name: 'Sell for 122' }).press('Enter');
  await expect(money).toHaveText('493');

  await buildAndSelect(page, '2');
  await expect(money).toHaveText('393');
  for (let i = 0; i < 2; i++) await page.keyboard.press('2');
  // The keys choose the next upgrade only once the panel shows it.
  await expect(
    page.getByRole('button', { name: 'Upgrade to Twin rockslide for 100' }),
  ).toBeVisible();
  for (let i = 0; i < 2; i++) await page.keyboard.press('1');
  await expect(money).toHaveText('218');
  await page.keyboard.press('Escape');
  await buildAndSelect(page, '2', { x: 760, y: 360 });
  for (let i = 0; i < 2; i++) await page.keyboard.press('2');
  await expect(money).toHaveText('43');
  await page.keyboard.press('1');
  await expect(details).toContainText('Needs 57 more money.');
  await page.keyboard.press('1');
  await expect(money).toHaveText('43');
});

test('a tower at the end of its branch has nothing left to buy', async ({ page }) => {
  await startGame(page);
  const money = page.locator('#money');
  await buildAndSelect(page, '1');
  await page.keyboard.press('2');
  await page.keyboard.press('2');
  await expect(money).toHaveText('510');
  await page.keyboard.press('1');
  await page.keyboard.press('1');
  await expect(money).toHaveText('435');
  await expect(page.locator('#tower-details')).toContainText('Fully upgraded.');
  await page.keyboard.press('1');
  await page.keyboard.press('1');
  await expect(money).toHaveText('435');
});

test('the upgrade tree fits in a small window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await startGame(page);
  const money = page.locator('#money');
  // Somewhere free, as the map lies differently at this size.
  const position = { x: 250, y: 300 };
  await page.keyboard.press('2');
  await expect(async () => {
    position.x += 40;
    await page.locator('#game').click({ position });
    await expect(money).toHaveText('500', { timeout: 200 });
  }).toPass();
  await page.keyboard.press('Escape');
  await page.locator('#game').click({ position });
  await expect(page.locator('#tower-panel')).toBeVisible();
  await page.keyboard.press('1');
  await expect(page.locator('#tower-details')).toContainText('Big boulder');
  const boxOf = async (id: string) => {
    const box = await page.locator(id).boundingBox();
    if (!box) throw new Error(`${id} is not on the page`);
    return box;
  };
  const top = await boxOf('#stats');
  const details = await boxOf('#tower-details');
  const tree = await boxOf('#upgrade-tree');
  expect(details.y).toBeGreaterThan(top.y + top.height);
  expect(tree.y).toBeGreaterThan(details.y + details.height);
  expect(tree.y + tree.height).toBeLessThan(600);
  for (const { x, width } of [details, tree]) expect(x + width).toBeLessThanOrEqual(800);
});

test('the upgrades stay where they are while they are compared', async ({ page }) => {
  // So low that the longest text does not fit between the top and the upgrades.
  await page.setViewportSize({ width: 1280, height: 560 });
  await startGame(page);
  const money = page.locator('#money');
  const position = { x: 380, y: 260 };
  await page.keyboard.press('2');
  await expect(async () => {
    position.x += 40;
    await page.locator('#game').click({ position });
    await expect(money).toHaveText('500', { timeout: 200 });
  }).toPass();
  await page.keyboard.press('Escape');
  await page.locator('#game').click({ position });
  await expect(page.locator('#tower-panel')).toBeVisible();

  const places = () =>
    page.evaluate(() =>
      ['#tower-details', '#upgrade-tree'].map((id) => {
        const box = document.querySelector(id)?.getBoundingClientRect();
        return [box?.top, box?.bottom];
      }),
    );
  const before = await places();
  const upgrades = page.locator('.steps button');
  await expect(upgrades).toHaveCount(6);
  for (const upgrade of await upgrades.all()) {
    await upgrade.hover();
    const name = await upgrade.getByRole('img').getAttribute('alt');
    await expect(page.locator('#built-tower strong')).toHaveText(name ?? '');
    expect(await places()).toEqual(before);
  }
  // Holding on to one shows a button in place of the hint.
  await upgrades.first().click();
  await expect(page.locator('#buy-upgrade')).toBeVisible();
  expect(await places()).toEqual(before);
});

test('the next wave starts to the right of the speeds', async ({ page }) => {
  await startGame(page);
  const speeds = await page.locator('#speeds').boundingBox();
  const start = await page.locator('#start-wave').boundingBox();
  if (!speeds || !start) throw new Error('The top bar is not on the page');
  expect(start.x).toBeGreaterThan(speeds.x + speeds.width);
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
  expect(before).toHaveLength(5);
  expect(await places({ lives: '3', money: '0', wave: '1 / 10' })).toEqual(before);
  expect(await places({ lives: '20', money: '88888', wave: '10 / 10' })).toEqual(before);

  // Starting early pays, which the button says without growing.
  await page.keyboard.press('Enter');
  await expect(page.locator('#start-wave')).toHaveText('+2');
  await expect(page.locator('#start-wave')).toBeEnabled();
  await page.mouse.move(700, 600);
  expect(await places()).toEqual(before);

  await page.locator('.stat').first().hover();
  await expect(page.getByLabel('Lives', { exact: true })).toHaveText('20');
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
  await canvas.click({ position: GRASS });
  await expect(panel).toBeHidden();

  // The tower stays picked, and can still be built beside it.
  await page.keyboard.press('1');
  await canvas.click();
  await expect(page.locator('#money')).toHaveText('600');
  await canvas.click({ position: GRASS });
  await expect(page.locator('#money')).toHaveText('550');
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
  await expect(page.locator('#money')).toHaveText('600');

  await page.keyboard.press('Enter');
  await pass(1);
  await expect(panel).toBeVisible();
  await pass(40);
  // No dino is left, so the wave counts.
  await expect(page.locator('#pause')).toBeDisabled();
  await expect(panel).toBeHidden();
  await page.keyboard.press('1');
  await canvas.click({ position: { x: boulder.x, y: 281 } });
  await pass(1);
  await expect(page.locator('#money')).toHaveText('550');

  // The next game has it again.
  await page.locator('#restart-level').click();
  await pass(1);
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

test('the game runs two or three times as fast when asked', async ({ page }) => {
  await startFrozenGame(page);
  const speed = (name: string) => page.getByRole('button', { name, exact: true });
  // Only a running wave can be paused.
  const pause = page.locator('#pause');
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
  await expect(pause).toBeEnabled();
  await page.clock.runFor(6_500);
  await expect(pause).toBeDisabled();

  // A new game keeps the speed.
  await page.getByRole('button', { name: 'Restart' }).click();
  await page.clock.runFor(400);
  await expect(speed('x3')).toHaveAttribute('aria-pressed', 'true');

  await speed('x1').click();
  await page.keyboard.press('Enter');
  await page.clock.runFor(400);
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  await page.clock.runFor(6_500);
  await expect(pause).toBeEnabled();
});

test('the next wave can be started early, but not by a double click', async ({ page }) => {
  await startFrozenGame(page);
  const start = page.locator('#start-wave');
  const wave = page.locator('#wave');
  // The wait is in real time, so a faster game does not shorten it. At x3 the first wave would end too soon.
  await page.getByRole('button', { name: 'x2' }).click();

  await start.dblclick();
  await page.clock.runFor(400);
  await expect(wave).toHaveText('1 / 10');
  await expect(start).toBeDisabled();
  await page.keyboard.press('Enter');
  await page.clock.runFor(400);
  await page.clock.runFor(1_000);
  await page.keyboard.press('Enter');
  await page.clock.runFor(400);
  await expect(wave).toHaveText('1 / 10');

  await page.clock.runFor(1_400);
  await expect(start).toBeEnabled();
  await expect(page.locator('#pause')).toBeEnabled();
  await expect(start).toHaveAccessibleName('Start wave early for 2 money');
  await expect(start).toHaveText('+2');
  await expect(page.locator('#money')).toHaveText('600');
  await page.keyboard.press('Enter');
  await page.clock.runFor(400);
  await expect(wave).toHaveText('2 / 10');
  await expect(page.locator('#money')).toHaveText('602');
  await expect(start).toBeDisabled();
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

  for (let wave = 1; wave <= 3; wave++) {
    await expect(start).toBeEnabled();
    await expect(result).toBeHidden();
    await page.keyboard.press('Enter');
    await expect(page.locator('#wave')).toHaveText(`${wave} / 10`);
    await page.clock.runFor(20_000);
  }

  await expect(result).toContainText('The dinos got through.');
  await expect(page.locator('#next-level')).toBeHidden();
  await expect(page.locator('#lives')).toHaveText('0');
  await page.locator('#restart').click();
  await expect(result).toBeHidden();
  await expect(page.locator('#lives')).toHaveText('20');
  await expect(page.locator('#wave')).toHaveText('0 / 10');
  await expect(start).toBeEnabled();
});
