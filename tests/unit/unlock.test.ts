import { describe, expect, it } from 'vitest';
import { FLAG_SECONDS, OPEN_SECONDS, UNLOCK_SECONDS, unlockStage } from '../../src/render/unlock';

describe('a level opening on the map', () => {
  it('starts with nothing and ends with everything', () => {
    expect(unlockStage(0)).toEqual({ flag: 0, road: 0, clouds: 0 });
    expect(unlockStage(UNLOCK_SECONDS)).toEqual({ flag: 1, road: 1, clouds: 1 });
  });

  it('raises the flag before the road grows, and lets the player go on once the clouds part', () => {
    expect(unlockStage(FLAG_SECONDS).flag).toBe(1);
    expect(unlockStage(0.9)).toMatchObject({ road: 0, clouds: 0 });
    expect(unlockStage(OPEN_SECONDS)).toMatchObject({ flag: 1, road: 1 });
    expect(unlockStage(OPEN_SECONDS).clouds).toBeGreaterThan(0);
  });
});
