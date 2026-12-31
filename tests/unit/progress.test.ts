import { describe, expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { newsSince, Progress, type Store } from '../../src/progress';
import type { LevelDef, RegionDef } from '../../src/sim/types';

const first = { ...valleyLevel, id: 'first' };
const second = { ...valleyLevel, id: 'second' };
const third = { ...valleyLevel, id: 'third' };
const levels = [first, second] as const;

function memoryStore(): Store {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  };
}

/** Two worlds: one with two levels, and then one with a single level. */
const at = { x: 0, y: 0 };
const worldOf = (id: string, inIt: readonly LevelDef[]): RegionDef => ({
  id,
  name: id,
  theme: 'plain',
  home: at,
  places: inIt.map((level) => ({ level, at, via: [] })),
});
const [here, there] = [worldOf('here', [first, second]), worldOf('there', [third])];

describe('the road to the next world', () => {
  const worlds = [here, there];

  it('opens when every level before it is won, and is then the way to go on', () => {
    const progress = new Progress(memoryStore);
    expect(progress.isOpen(worlds, here)).toBe(true);
    expect(progress.statesOf(worlds, here)).toEqual(['next', 'locked', 'locked']);
    progress.finish(first);
    expect(progress.isOpen(worlds, there)).toBe(false);
    const before = progress.statesOf(worlds, here);
    progress.finish(second);
    const now = progress.statesOf(worlds, here);
    expect(now).toEqual(['won', 'won', 'next']);
    expect(newsSince(before, now)).toEqual({ won: 1, opens: 2 });
    expect(progress.statesOf(worlds, there)).toEqual(['next']);
    progress.finish(third);
    expect(progress.statesOf(worlds, here)).toEqual(['won', 'won', 'open']);
  });

  it('stays open for who has won something there, when a new level comes before it', () => {
    const progress = new Progress(memoryStore);
    progress.finish(first);
    progress.finish(third);
    expect(progress.isOpen(worlds, there)).toBe(true);
    expect(progress.statesOf(worlds, here)).toEqual(['won', 'next', 'open']);
  });

  it('is not there without a next world', () => {
    expect(new Progress(memoryStore).statesOf([here], here)).toEqual(['next', 'locked']);
  });
});

describe('progress', () => {
  it('remembers finished levels on the next visit', () => {
    const store = memoryStore();
    new Progress(() => store).finish(first);
    const later = new Progress(() => store);
    expect(later.isFinished(first)).toBe(true);
    expect(later.isFinished(second)).toBe(false);
  });

  it('keeps the best stars of each level, also for the next visit', () => {
    const store = memoryStore();
    const progress = new Progress(() => store);
    expect(progress.starsOf(first)).toBeNull();
    progress.finish(first, 2);
    progress.finish(first, 1);
    expect(progress.starsOf(first)).toBe(2);
    progress.finish(first, 3);
    progress.finish(second, 1);
    for (const visit of [progress, new Progress(() => store)])
      expect([first, second, third].map((level) => visit.starsOf(level))).toEqual([3, 1, null]);
  });

  it('counts a win from before there were stars as one, until it is won with more', () => {
    const store = memoryStore();
    store.setItem('dino-td.finished-levels', '["first"]');
    const progress = new Progress(() => store);
    expect(progress.starsOf(first)).toBe(1);
    progress.finish(first, 2);
    expect(new Progress(() => store).starsOf(first)).toBe(2);
  });

  it('ignores stars that make no sense', () => {
    const store = memoryStore();
    store.setItem('dino-td.finished-levels', '["first"]');
    for (const value of [
      'not json',
      'null',
      '[]',
      '{"first": 7}',
      '{"first": "3"}',
      '{"second": 3}',
    ]) {
      store.setItem('dino-td.stars', value);
      const progress = new Progress(() => store);
      expect([progress.starsOf(first), progress.starsOf(second)]).toEqual([1, null]);
    }
  });

  it('leads to the first level not won yet, and back to the first after all of them', () => {
    const store = memoryStore();
    const progress = new Progress(() => store);
    expect(progress.next(levels)).toBe(first);
    progress.finish(first);
    expect(progress.next(levels)).toBe(second);
    progress.finish(second);
    expect(progress.next(levels)).toBe(first);
  });

  it('unlocks the first level at once, and each other level when the one before it is won', () => {
    const three = [first, second, third];
    const store = memoryStore();
    const progress = new Progress(() => store);
    const unlocked = () => three.filter((level) => progress.isUnlocked(three, level));
    expect(unlocked()).toEqual([first]);
    progress.finish(first);
    expect(unlocked()).toEqual([first, second]);
    progress.finish(second);
    expect(unlocked()).toEqual(three);
  });

  it('says how far the player is with each level', () => {
    const three = [first, second, third] as const;
    const progress = new Progress(memoryStore);
    const states = () => three.map((level) => progress.stateOf(three, level));
    expect(states()).toEqual(['next', 'locked', 'locked']);
    progress.finish(first);
    expect(states()).toEqual(['won', 'next', 'locked']);
    progress.finish(third);
    progress.finish(second);
    expect(states()).toEqual(['won', 'won', 'won']);
  });

  it('keeps a won level unlocked when a new level is put before it', () => {
    const progress = new Progress(memoryStore);
    progress.finish(second);
    expect(progress.isUnlocked([first, third, second], second)).toBe(true);
    expect(progress.isUnlocked([first, third, second], third)).toBe(false);
  });

  it('works for one visit when the browser refuses to store anything', () => {
    const progress = new Progress(() => {
      throw new Error('denied');
    });
    progress.finish(first);
    expect(progress.isFinished(first)).toBe(true);
  });

  it('greets with the intro until the player has started or left it', () => {
    const store = memoryStore();
    expect(new Progress(() => store).shouldGreet(here)).toBe(true);
    // A reload before that shows it again.
    const progress = new Progress(() => store);
    expect(progress.shouldGreet(here)).toBe(true);
    progress.greeted(here);
    expect(new Progress(() => store).shouldGreet(here)).toBe(false);
  });

  it('never greets a player who has won a level', () => {
    const progress = new Progress(memoryStore);
    progress.finish(first);
    expect(progress.shouldGreet(here)).toBe(false);
  });

  it('does not greet when nothing can be stored, as that would happen on every visit', () => {
    const progress = new Progress(() => {
      throw new Error('denied');
    });
    expect(progress.shouldGreet(here)).toBe(false);
    progress.greeted(here);
  });

  it('offers a new start to a player with wins from before versions were stored', () => {
    const store = memoryStore();
    store.setItem('dino-td.finished-levels', '["first"]');
    expect(new Progress(() => store).shouldOfferNewStart()).toBe(true);
    // Leaving without an answer does not count as one.
    expect(new Progress(() => store).shouldOfferNewStart()).toBe(true);
  });

  it('offers a new start once for each newer version, and keeps the wins if the player wants', () => {
    const store = memoryStore();
    const visit = (version: number) => new Progress(() => store, { version });
    const progress = visit(1);
    expect(progress.shouldOfferNewStart()).toBe(false);
    progress.finish(first);
    expect(visit(1).shouldOfferNewStart()).toBe(false);

    const later = visit(2);
    expect(later.shouldOfferNewStart()).toBe(true);
    later.keep();
    expect(visit(2).shouldOfferNewStart()).toBe(false);
    expect(visit(2).isFinished(first)).toBe(true);
    // An older page, still in the browser's cache, does not ask.
    expect(visit(1).shouldOfferNewStart()).toBe(false);
    expect(visit(3).shouldOfferNewStart()).toBe(true);
  });

  it('forgets all wins when the player starts over', () => {
    const store = memoryStore();
    const progress = new Progress(() => store);
    progress.finish(first, 3);
    progress.finish(second);
    progress.startOver(here);
    for (const visit of [progress, new Progress(() => store)]) {
      expect(visit.starsOf(first)).toBeNull();
      expect(levels.map((level) => visit.stateOf(levels, level))).toEqual(['next', 'locked']);
      expect(visit.shouldOfferNewStart()).toBe(false);
      expect(visit.shouldGreet(here)).toBe(false);
    }
    // The old stars do not come back with the next win.
    progress.finish(first, 1);
    expect(new Progress(() => store).starsOf(first)).toBe(1);
  });

  it('offers no new start to a player who has won nothing, also not after their first win', () => {
    const store = memoryStore();
    const progress = new Progress(() => store);
    expect(progress.shouldOfferNewStart()).toBe(false);
    progress.finish(first);
    expect(new Progress(() => store).shouldOfferNewStart()).toBe(false);
  });

  it.each(['not json', '{}', 'null', '[1, null]'])('starts afresh when %s was stored', (value) => {
    const progress = new Progress(() => ({ getItem: () => value, setItem: () => {} }));
    expect(progress.next(levels)).toBe(first);
  });
});

describe('what is new on the map', () => {
  it('is nothing when no level was won for the first time', () => {
    expect(newsSince(['next', 'locked'], ['next', 'locked'])).toBeNull();
    expect(newsSince(['won', 'next'], ['won', 'next'])).toBeNull();
  });

  it('is the level that was won and the one it opened', () => {
    const before = ['won', 'next', 'locked', 'locked'] as const;
    expect(newsSince(before, ['won', 'won', 'next', 'locked'])).toEqual({ won: 1, opens: 2 });
  });

  it('reveals a place that was absent from the previous trail', () => {
    expect(newsSince(['open', 'next'], ['open', 'won', 'open'])).toEqual({ won: 1, opens: 2 });
  });

  it('is only the win when it opened nothing', () => {
    expect(newsSince(['won', 'next'], ['won', 'won'])).toEqual({ won: 1, opens: null });
  });
});
