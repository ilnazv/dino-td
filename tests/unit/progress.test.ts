import { describe, expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { Progress, type Store } from '../../src/progress';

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

describe('progress', () => {
  it('remembers finished levels on the next visit', () => {
    const store = memoryStore();
    new Progress(() => store).finish(first);
    const later = new Progress(() => store);
    expect(later.isFinished(first)).toBe(true);
    expect(later.isFinished(second)).toBe(false);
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

  it.each(['not json', '{}', 'null', '[1, null]'])('starts afresh when %s was stored', (value) => {
    const progress = new Progress(() => ({ getItem: () => value, setItem: () => {} }));
    expect(progress.next(levels)).toBe(first);
  });
});
