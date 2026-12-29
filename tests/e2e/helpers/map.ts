import { expect, type Page } from '@playwright/test';

/** Expects this many names on the map of levels, all inside the window and none on another. */
export async function expectRoomForPlaces(page: Page, count: number): Promise<void> {
  // Each system writes with a font of its own. These are the widest, so names that have room now have it everywhere.
  await page.addStyleTag({
    content: "body { font-family: Verdana, 'DejaVu Sans', sans-serif !important }",
  });
  // Signs give way to names, for which the page has to measure these wider ones.
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  for (const more of [1, 0]) {
    await page.setViewportSize({ width, height: height + more });
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
  }
  const places = page.locator('.place');
  await expect(places).toHaveCount(count);
  expect(await page.locator('#menu').evaluate((menu) => menu.scrollTop)).toBe(0);
  // The stars hang from the lower edge of their name, so only those of others count.
  const boxes = await page.locator('.place, .signpost:visible, .place .stars').evaluateAll((all) =>
    all.map((each) => {
      const { x, y, width, height } = each.getBoundingClientRect();
      const name = all.indexOf(each.closest('.place, .signpost') ?? each);
      return { x, y, width, height, name };
    }),
  );
  for (const [i, box] of boxes.entries()) {
    expect(box.x).toBeGreaterThan(0);
    // Below the title.
    expect(box.y).toBeGreaterThan(60);
    expect(box.x + box.width).toBeLessThan(width);
    expect(box.y + box.height).toBeLessThan(height);
    for (const other of boxes.slice(i + 1)) {
      if (other.name === box.name) continue;
      const apart =
        box.x + box.width < other.x ||
        other.x + other.width < box.x ||
        box.y + box.height < other.y ||
        other.y + other.height < box.y;
      expect(apart).toBe(true);
    }
  }
}
