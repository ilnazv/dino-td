import type { GeyserDef, GeysersDef } from '../sim/types';

/** Geysers at these places on the road. They are the same on every map. Not balanced yet. */
export const geysersAt = (...places: readonly GeyserDef[]): GeysersDef => ({
  places,
  everySeconds: 8,
  bubblesSeconds: 2.5,
  steamsSeconds: 1.5,
  radius: 0.6,
  throwsBack: 1.5,
  firmSeconds: 10,
});
