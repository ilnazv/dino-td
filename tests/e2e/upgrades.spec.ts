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

/** Builds the tower of this key on a tile and selects it. */
async function buildAndSelect(page: Page, key: string, position = GRASS): Promise<void> {
  await page.keyboard.press(key);
  await page.locator('#game').click({ position });
  await page.keyboard.press('Escape');
  await page.locator('#game').click({ position });
  await expect(page.locator('#tower-panel')).toBeVisible();
}

test('the upgrade tree compares upgrades and buys with the second click', async ({ page }) => {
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
  await expect(panel).toContainText('Giant boulders');
  await expect(panel).toContainText('Stone rain');
  // The dinos a branch is good against are only in the description of its upgrades.
  await expect(panel).not.toContainText('Good against');
  await net.hover();
  await expect(details).toContainText('Good against');
  await expect(details.getByAltText('Compy')).toBeVisible();
  await page.mouse.move(700, 300);
  await expect(details).not.toContainText('Good against');

  const before = await picture();
  await boulder.hover();
  await expect(details).toContainText('Big boulder');
  await expect(details).toContainText('Damage: 25 → 110');
  await expect(details).toContainText('Range: 3.5 tiles');
  // The circle on the map.
  expect(await picture()).not.toEqual(before);

  // One click only holds on to it, and Esc lets go before it closes the tree.
  await boulder.click();
  await expect(boulder).toHaveAttribute('aria-pressed', 'true');
  await expect(money).toHaveText('560');
  await page.mouse.move(700, 300);
  await expect(details).toContainText('Big boulder');
  await expect(page.getByRole('button', { name: 'Upgrade for 90' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(details).toContainText('Catapult');
  await expect(panel).toBeVisible();

  // The second step of a branch can be looked at, but not bought yet.
  await page.getByRole('button', { name: 'Twin rockslide for 110, later' }).click();
  await expect(details).toContainText('Throwers: 1 → 2');
  await expect(details).toContainText('Needs Net of stones first.');

  await net.click();
  await net.click();
  await expect(money).toHaveText('500');
  await page.mouse.move(700, 300);
  await expect(details).toContainText('Net of stones');
  await expect(details).toContainText('Hits within: 2 tiles');
  await expect(details).toContainText('Point at an upgrade to compare it.');
  await expect(
    page.getByRole('button', { name: 'Upgrade to Twin rockslide for 110' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Net of stones, bought' })).toBeVisible();
  await page.getByRole('button', { name: 'Big boulder for 90, on a closed branch' }).click();
  await expect(details).toContainText('This tower took another branch.');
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
  await page.keyboard.press('1');
  await page.keyboard.press('1');
  await expect(money).toHaveText('480');
});

test('the upgrades stay where they are while they are compared', async ({ page }) => {
  // So low that the longest text does not fit between the top and the upgrades.
  await page.setViewportSize({ width: 1280, height: 560 });
  await startRich(page);
  const money = page.locator('#money');
  const position = { x: 380, y: 260 };
  await page.keyboard.press('2');
  await expect(async () => {
    position.x += 40;
    await page.locator('#game').click({ position });
    await expect(money).toHaveText('560', { timeout: 200 });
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
  await expect(panel).toContainText('Win Switchback');
  const net = page.getByRole('button', { name: 'Net of stones, locked, win Valley first' });
  await net.click();
  await net.click();
  await expect(details).toContainText('Net of stones');
  await expect(details).toContainText('Win Valley to unlock this branch.');
  await expect(page.locator('#buy-upgrade')).toBeHidden();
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
  await expect(panel).toContainText('Win Switchback');
});
