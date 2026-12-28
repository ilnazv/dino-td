import type { RegionDef } from '../sim/types';
import { jungle } from './regions';
import { greatRiver } from './river';

/** In the order in which the road leads through them. Which of them players can get to is decided in `src/gates.ts`. */
export const worlds: readonly RegionDef[] = [jungle, greatRiver];
