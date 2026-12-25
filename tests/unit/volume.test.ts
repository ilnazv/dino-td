import { describe, expect, it } from 'vitest';
import { type Store, Volume } from '../../src/sound/volume';

function storeWith(saved: string | null = null): Store {
  let item = saved;
  return {
    getItem: () => item,
    setItem: (_key, value) => {
      item = value;
    },
  };
}

describe('the volume', () => {
  it('is remembered for music and effects on the next visit, and so is mute', () => {
    const store = storeWith();
    const volume = new Volume(() => store);
    volume.setLevel('music', 0.4);
    volume.setLevel('effects', 1);
    expect(new Volume(() => store).gains).toEqual({ music: 0.4 ** 2, effects: 1 });
    volume.toggleMuted();
    const later = new Volume(() => store);
    expect(later.levels).toEqual({ music: 0.4, effects: 1 });
    expect(later.gains).toEqual({ music: 0, effects: 0 });
  });

  it('comes back after mute, and moving a slider ends mute', () => {
    const volume = new Volume(() => storeWith());
    const { gains } = volume;
    volume.toggleMuted();
    expect(volume.gains).toEqual({ music: 0, effects: 0 });
    volume.toggleMuted();
    expect(volume.gains).toEqual(gains);
    volume.toggleMuted();
    volume.setLevel('music', 1);
    expect(volume.gains).toEqual({ ...gains, music: 1 });
  });

  it.each(['nonsense', '5', '{"music":"loud","muted":1}'])('ignores %s in the store', (saved) => {
    const usual = new Volume(() => storeWith());
    expect(new Volume(() => storeWith(saved)).gains).toEqual(usual.gains);
  });

  it('works in a browser that refuses to store anything', () => {
    const volume = new Volume(() => {
      throw new Error('No storage');
    });
    volume.setLevel('effects', 0.2);
    expect(volume.levels.effects).toBe(0.2);
  });
});
