import type { IceDef } from '../sim/types';

/** The ice of a frozen river, the same on every map. Not balanced yet. */
export const ice: IceDef = {
  slowsPercent: 50,
  holdsPercent: 50,
  throwsPercent: 200,
  firmSeconds: 10,
};

/** Clicks that it takes to break the ice around a tower. */
export const CLICKS_TO_BREAK = 3;
