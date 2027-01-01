import { expect, test } from '@playwright/test';
import { waitForGame } from './helpers/game';
import { listen } from './helpers/sound';

test('the released map has no background loop', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await page.getByRole('heading', { name: 'Dino TD' }).click({ force: true });
  await expect.poll(() => page.evaluate(() => window.effectsReady)).toBe(true);
  expect(await page.evaluate(() => window.backgrounds.length)).toBe(0);
});

test('the beta keeps one background from map to level, on the effects slider and softer in battle', async ({
  page,
}) => {
  await listen(page);
  await page.goto('/beta/');
  const volume = () => page.evaluate(() => window.backgrounds[0]?.value ?? 0);
  const peak = () =>
    page.evaluate(() => {
      const samples = new Float32Array(2048);
      window.heard[1]?.meter.getFloatTimeDomainData(samples);
      return Math.max(...samples.map(Math.abs));
    });
  const button = page.getByRole('button', { name: 'Sound', exact: true });
  await button.click();
  await expect.poll(volume).toBeGreaterThan(0.98);
  await expect.poll(peak).toBeGreaterThan(0.001);
  const effects = page.getByRole('slider', { name: 'Effects' });
  await effects.fill('0');
  await expect.poll(peak).toBeLessThan(0.00001);
  await effects.fill('85');
  await expect.poll(peak).toBeGreaterThan(0.001);
  await button.click();
  await page.locator('#places button').nth(1).click();
  await waitForGame(page);
  await page.locator('#start-wave').click();
  await expect.poll(volume).toBeCloseTo(0.5, 1);
  expect(await page.evaluate(() => window.backgrounds.length)).toBe(1);
});

test('direct beta levels play their own river according to the shape of the map', async ({
  page,
}) => {
  await listen(page);
  for (const [level, minimum, maximum] of [
    ['last-of-the-jungle', 0.35, 0.5],
    ['the-rapids', 1.3, 1.5],
  ] as const) {
    await page.goto(`/beta/?level=${level}`);
    await waitForGame(page);
    await page.getByRole('button', { name: 'Sound', exact: true }).click();
    const river = () => page.evaluate(() => window.backgrounds[2]?.value ?? 0);
    await expect.poll(river).toBeGreaterThan(minimum);
    expect(await river()).toBeLessThan(maximum);
  }
});
