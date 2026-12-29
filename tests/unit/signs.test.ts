import { describe, expect, it } from 'vitest';
import { worlds } from '../../src/data/worlds';
import { heightOfSign } from '../../src/ui/signs';

describe('the signs to other worlds', () => {
  it('stand where the road leaves the map', () => {
    expect(heightOfSign(300, 17, [], 600)).toBe(300);
    expect(heightOfSign(300, 17, [{ top: 340, bottom: 372 }], 600)).toBe(300);
  });

  it('stay inside the window', () => {
    expect(heightOfSign(640, 17, [], 600)).toBe(575);
    expect(heightOfSign(-20, 17, [], 600)).toBe(81);
  });

  it('move just past a name that is in the way, to the closer side', () => {
    expect(heightOfSign(310, 17, [{ top: 300, bottom: 332 }], 600)).toBe(277);
    expect(heightOfSign(322, 17, [{ top: 300, bottom: 332 }], 600)).toBe(355);
  });

  it('move past a second name too, and never out of the window', () => {
    const names = [
      { top: 300, bottom: 332 },
      { top: 340, bottom: 372 },
    ];
    expect(heightOfSign(322, 17, names, 600)).toBe(277);
    expect(heightOfSign(100, 17, [{ top: 80, bottom: 112 }], 600)).toBe(135);
  });

  it('have a road to stand at, in every world with one after it', () => {
    for (const { name, goesOn, comesFrom } of worlds) {
      expect(goesOn?.length ?? 0, `${name} goes on`).toBeGreaterThan(
        name === worlds.at(-1)?.name ? -1 : 1,
      );
      expect(comesFrom?.length ?? 0, `${name} is reached`).toBeGreaterThan(
        name === worlds[0]?.name ? -1 : 0,
      );
    }
  });
});
