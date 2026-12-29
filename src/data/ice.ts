import type { IceDef } from '../sim/types';

/** The ice of a frozen river, the same on every map. Not balanced yet. */
export const ice: IceDef = {
  slowsPercent: 50,
  holdsPercent: 50,
  throwsPercent: 200,
  firmSeconds: 10,
};
