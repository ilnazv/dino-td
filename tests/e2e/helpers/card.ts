import type { Page } from '@playwright/test';

/** Tells the page which graphics card it has, as CI has none. */
export async function pretendCard(page: Page, card: string): Promise<void> {
  await page.addInitScript((name) => {
    const { prototype } = WebGL2RenderingContext;
    const original = prototype.getParameter;
    const UNMASKED_RENDERER = 0x9246;
    prototype.getParameter = function (key) {
      return key === UNMASKED_RENDERER ? name : original.call(this, key);
    };
  }, card);
}
