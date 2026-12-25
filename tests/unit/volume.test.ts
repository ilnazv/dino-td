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
  it('is remembered on the next visit, and so is mute', () => {
    const store = storeWith();
    const volume = new Volume(() => store);
    volume.setLevel(0.4);
    volume.toggleMuted();
    expect(new Volume(() => store)).toMatchObject({ level: 0.4, muted: true, gain: 0 });
  });

  it('comes back after mute, and moving the slider ends mute', () => {
    const volume = new Volume(() => storeWith());
    const { gain } = volume;
    volume.toggleMuted();
    expect(volume.gain).toBe(0);
    volume.toggleMuted();
    expect(volume.gain).toBe(gain);
    volume.toggleMuted();
    volume.setLevel(1);
    expect(volume).toMatchObject({ muted: false, gain: 1 });
  });

  it.each(['nonsense', '5', '{"level":"loud","muted":1}'])('ignores %s in the store', (saved) => {
    const usual = new Volume(() => storeWith());
    expect(new Volume(() => storeWith(saved)).gain).toBe(usual.gain);
  });

  it('works in a browser that refuses to store anything', () => {
    const volume = new Volume(() => {
      throw new Error('No storage');
    });
    volume.setLevel(0.2);
    expect(volume.level).toBe(0.2);
  });
});
