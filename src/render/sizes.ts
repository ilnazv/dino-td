/**
 * How big things are drawn, where 1 is the size that their shapes are built in. All but the big dinos are small,
 * which makes those look huge and the map wide. The rules know nothing about it: a tower still takes a whole tile.
 */

/** Towers with the hunters on them, their shots, and the villagers. */
export const PEOPLE_SIZE = 0.72;
/** Objects that block building. */
export const OBSTACLE_SIZE = 0.8;
/** Huts and all else that stands in the village, but not its fence and gate. */
export const VILLAGE_SIZE = 0.8;

/** Roughly how high the middle of a dino on the ground is, in tiles, which is what shots are drawn to hit. */
export const DINO_MIDDLE = 0.42;
