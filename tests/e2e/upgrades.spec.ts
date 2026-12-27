import { expect, type Page, test } from '@playwright/test';
import { GRASS, startGame } from './helpers/game';

/**
 * Starts the first level with enough money for upgrades that players only afford after some waves. Selling never pays
 * back everything.
 */
async function startRich(page: Page, money = 600): Promise<void> {
  await page.route('**/src/data/levels.ts', async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const body = source.replace(
      /export const levels\b[^;]*;/,
      `export const levels = [{ ...valleyLevel, startingMoney: ${money}, fullRefundSeconds: 0 }];`,
    );
    expect(body).not.toBe(source);
    await route.fulfill({ response, body });
  });
  await startGame(page);
}

/** Where the mouse points at neither the tower on `GRASS` nor its upgrades. */
const AWAY = [900, 560] as const;

/** Builds the tower of this key on a tile and selects it. */
async function buildAndSelect(page: Page, key: string, position = GRASS): Promise<void> {
  await page.keyboard.press(key);
  await page.locator('#game').click({ position });
  await page.keyboard.press('Escape');
  await page.locator('#game').click({ position });
  await expect(page.locator('#tower-panel')).toBeVisible();
}

test('the upgrades around a tower are compared and bought with the second click', async ({
  page,
}) => {
  await startRich(page);
  const money = page.locator('#money');
  const panel = page.locator('#tower-panel');
  const details = page.locator('#tower-details');
  const bar = page.locator('#tower-bar');
  const boulder = page.getByRole('button', { name: 'Upgrade to Big boulder for 90' });
  const net = page.getByRole('button', { name: 'Upgrade to Net of stones for 60' });
  const picture = () =>
    page.locator('#game').screenshot({ style: '#hud { opacity: 0 }', animations: 'disabled' });

  await buildAndSelect(page, '2');
  await expect(money).toHaveText('560');
  await expect(bar).toBeHidden();
  await expect(details).toContainText('Catapult');
  // The dinos a branch is good against are only in the description of its upgrades.
  await expect(panel).not.toContainText('Good against');
  await net.hover();
  await expect(details).toContainText('Stone rain');
  await expect(details).toContainText('Good against');
  await expect(details.getByAltText('Compy')).toBeVisible();
  // Only the branches stay while neither they nor the tower are pointed at.
  await page.mouse.move(...AWAY);
  await expect(details).toBeHidden();

  const before = await picture();
  await boulder.hover();
  await expect(details).toContainText('Giant boulders');
  await expect(details).toContainText('Big boulder');
  await expect(details).toContainText('Damage: 25 → 110');
  await expect(details).toContainText('Range: 3.5 tiles');
  // The circle on the map.
  expect(await picture()).not.toEqual(before);

  // One click only holds on to it, and Esc lets go before it closes the tree.
  await boulder.click();
  await expect(boulder).toHaveAttribute('aria-pressed', 'true');
  await expect(money).toHaveText('560');
  await page.mouse.move(...AWAY);
  await expect(details).toContainText('Big boulder');
  await expect(details).toContainText('Click again to buy.');
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
  await expect(panel).toBeVisible();

  // The second step of a branch can be looked at, but not bought yet.
  await page.getByRole('button', { name: 'Twin rockslide for 110, later' }).click();
  await expect(details).toContainText('Throwers: 1 → 2');
  await expect(details).toContainText('Needs Net of stones first.');

  await net.click();
  await net.click();
  await expect(money).toHaveText('500');
  await page.mouse.move(GRASS.x, GRASS.y);
  await expect(details).toContainText('Net of stones');
  await expect(details).toContainText('Hits within: 2 tiles');
  await expect(details).toContainText('Point at an upgrade to compare it.');
  await expect(
    page.getByRole('button', { name: 'Upgrade to Twin rockslide for 110' }),
  ).toBeVisible();
  // The branches that it did not take are gone.
  await expect(page.locator('#branches button')).toHaveCount(1);
  await page.getByRole('button', { name: 'Sell for 70' }).click();
  await expect(money).toHaveText('570');
  await expect(panel).toBeHidden();
  await expect(bar).toBeVisible();
});

test('upgrades can be bought with the keys or with Tab and Enter, if there is money', async ({
  page,
}) => {
  await startRich(page, 260);
  const money = page.locator('#money');
  const details = page.locator('#tower-details');

  await buildAndSelect(page, '2');
  await page.keyboard.press('1');
  await expect(details).toContainText('Big boulder');
  await expect(money).toHaveText('220');
  await page.keyboard.press('1');
  await expect(money).toHaveText('130');
  await page.getByRole('button', { name: 'Sell for 91' }).click();
  await expect(money).toHaveText('221');

  await buildAndSelect(page, '2');
  await expect(money).toHaveText('181');
  const net = page.getByRole('button', { name: 'Upgrade to Net of stones for 60' });
  for (let i = 0; i < 20 && !(await net.evaluate((one) => one === document.activeElement)); i++)
    await page.keyboard.press('Tab');
  await expect(details).toContainText('Net of stones');
  await page.keyboard.press('Enter');
  await expect(money).toHaveText('181');
  await page.keyboard.press('Enter');
  await expect(money).toHaveText('121');
  // Goes on from the next upgrade.
  await expect(
    page.getByRole('button', { name: 'Upgrade to Twin rockslide for 110' }),
  ).toBeFocused();
  // Enter bought the upgrade and did not start a wave.
  await expect(page.locator('#wave')).toHaveText('0 / 10');
  await page.getByRole('button', { name: 'Sell for 70' }).press('Enter');
  await expect(money).toHaveText('191');

  await buildAndSelect(page, '2');
  await expect(money).toHaveText('151');
  for (let i = 0; i < 2; i++) await page.keyboard.press('2');
  // The keys choose the next upgrade only once the panel shows it.
  await expect(
    page.getByRole('button', { name: 'Upgrade to Twin rockslide for 110' }),
  ).toBeVisible();
  await expect(money).toHaveText('91');
  await page.keyboard.press('1');
  await expect(details).toContainText('Needs 19 more money.');
  await page.keyboard.press('1');
  await expect(money).toHaveText('91');
});

test('a tower at the end of its branch has nothing left to buy', async ({ page }) => {
  await startRich(page);
  const money = page.locator('#money');
  await buildAndSelect(page, '1');
  await page.keyboard.press('2');
  await page.keyboard.press('2');
  await expect(money).toHaveText('540');
  await page.keyboard.press('1');
  await page.keyboard.press('1');
  await expect(money).toHaveText('480');
  await expect(page.locator('#tower-details')).toContainText('Fully upgraded.');
  await expect(page.locator('#branches button')).toHaveCount(0);
  await page.keyboard.press('1');
  await page.keyboard.press('1');
  await expect(money).toHaveText('480');
});

test('the upgrades stand around their tower, move with the map and stay in the window', async ({
  page,
}) => {
  await startRich(page);
  await buildAndSelect(page, '2');
  const upgrades = page.locator('#branches button');
  await expect(upgrades).toHaveCount(6);
  const places = () =>
    upgrades.evaluateAll((buttons) =>
      buttons.map((button) => {
        const { left, top, right, bottom } = button.getBoundingClientRect();
        return { x: (left + right) / 2, y: (top + bottom) / 2, left, top, right, bottom };
      }),
    );
  // They open with an animation.
  await expect.poll(async () => (await upgrades.last().boundingBox())?.width).toBe(54);
  const before = await places();
  for (const { x, y } of before) expect(Math.hypot(x - GRASS.x, y - GRASS.y)).toBeLessThan(230);

  // The description never moves them or hides the one it is about.
  for (const upgrade of await upgrades.all()) {
    await upgrade.hover();
    const name = await upgrade.getByRole('img').getAttribute('alt');
    await expect(page.locator('#built-tower strong')).toHaveText(name ?? '');
    const card = await page.locator('#tower-details').boundingBox();
    const box = await upgrade.boundingBox();
    if (!card || !box) throw new Error('Not on the page');
    expect(card.x > box.x + box.width || card.x + card.width < box.x).toBe(true);
  }

  const drag = async (x: number, y: number) => {
    await page.mouse.move(...AWAY);
    await page.mouse.down();
    await page.mouse.move(AWAY[0] + x, AWAY[1] + y, { steps: 5 });
    await page.mouse.up();
  };
  await drag(60, 20);
  await expect
    .poll(async () => Math.round(((await places())[0]?.x ?? 0) - (before[0]?.x ?? 0)))
    .toBe(60);

  // Near the top of the window they grow down instead, and none leaves it.
  await drag(0, -260);
  await expect.poll(async () => (await places()).every(({ y }) => y > 100)).toBe(true);
  const sign = await page.locator('#tower-sign').boundingBox();
  for (const { y, left, right, bottom } of await places()) {
    expect(y).toBeGreaterThan((sign?.y ?? 0) + (sign?.height ?? 0));
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(1280);
    expect(bottom).toBeLessThanOrEqual(720);
  }
});

test('a branch is locked until the level before the one that teaches it is won', async ({
  page,
}) => {
  await startGame(page);
  await buildAndSelect(page, '2');
  const details = page.locator('#tower-details');
  const panel = page.locator('#tower-panel');
  const money = page.locator('#money');
  const before = await money.textContent();
  await expect(panel).toContainText('Win Valley');
  await expect(panel).toContainText('Win Narrows');
  const net = page.getByRole('button', { name: 'Net of stones, locked, win Valley first' });
  await net.click();
  await net.click();
  await expect(details).toContainText('Net of stones');
  await expect(details).toContainText('Win Valley to unlock this branch.');
  await expect(money).toHaveText(before ?? '');
  // No level teaches this one yet.
  await expect(page.getByRole('button', { name: /^Upgrade to Hornet nest/ })).toBeVisible();

  await page.evaluate(() =>
    localStorage.setItem('dino-td.finished-levels', JSON.stringify(['valley'])),
  );
  await startGame(page);
  await buildAndSelect(page, '2');
  await expect(page.getByRole('button', { name: /^Upgrade to Net of stones/ })).toBeVisible();
  await expect(panel).not.toContainText('Win Valley');
  await expect(panel).toContainText('Win Narrows');
});
