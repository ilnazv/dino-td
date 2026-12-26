import { describe, expect, it } from 'vitest';
import { build, type Game, pause, record, sell, upgrade } from './helpers/recording';

// Each game must go exactly as recorded, so that reshaping the code cannot change the rules unnoticed.
// After a change that is meant to alter them, run `npm run record-games` and read the difference.

const games: readonly Game[] = [
  {
    name: 'all-three-towers-win',
    seed: 1,
    waveGap: 60,
    actions: [
      build(0, 'spear', 3, 4),
      build(30, 'catapult', 6, 4),
      build(2010, 'tar', 3, 3),
      build(3030, 'spear', 5, 4),
      build(5130, 'catapult', 7, 4),
      build(6600, 'tar', 10, 4),
      build(6700, 'spear', 8, 4),
      build(7000, 'catapult', 6, 5),
      build(7600, 'catapult', 7, 5),
      build(8000, 'catapult', 5, 5),
      build(8300, 'spear', 8, 5),
      build(8600, 'catapult', 6, 3),
      build(8800, 'spear', 10, 5),
      build(8900, 'catapult', 8, 7),
      build(8900, 'catapult', 7, 3),
      build(8900, 'catapult', 8, 3),
      build(10100, 'catapult', 5, 6),
      build(10100, 'spear', 6, 6),
      build(10100, 'spear', 7, 6),
      build(10100, 'catapult', 8, 6),
      build(10100, 'catapult', 9, 3),
      build(10100, 'catapult', 9, 7),
      build(10100, 'tar', 9, 6),
      build(10100, 'catapult', 10, 7),
      build(10100, 'spear', 11, 4),
      build(10100, 'catapult', 11, 5),
      build(10100, 'catapult', 10, 3),
      build(10100, 'catapult', 4, 5),
    ],
  },
  {
    name: 'spears-first-win',
    seed: 7,
    waveGap: 90,
    actions: [
      build(0, 'spear', 3, 4),
      build(30, 'spear', 5, 4),
      build(1230, 'catapult', 6, 4),
      build(2430, 'tar', 3, 3),
      build(4230, 'spear', 8, 4),
      build(6090, 'catapult', 7, 4),
      build(6800, 'catapult', 6, 5),
      build(7300, 'spear', 10, 4),
      build(7600, 'catapult', 7, 5),
      build(8000, 'catapult', 6, 3),
      build(8300, 'spear', 8, 5),
      build(8500, 'tar', 5, 5),
      build(8600, 'catapult', 8, 7),
      build(9500, 'catapult', 5, 5),
      build(9500, 'spear', 10, 5),
      build(11200, 'catapult', 7, 3),
      build(11200, 'catapult', 8, 3),
      build(11200, 'spear', 6, 6),
      build(11200, 'spear', 7, 6),
      build(11200, 'catapult', 5, 6),
    ],
  },
  {
    name: 'spears-alone-lose',
    seed: 2,
    waveGap: 30,
    actions: [
      build(0, 'spear', 3, 4),
      build(30, 'spear', 5, 4),
      build(60, 'spear', 8, 4),
      build(1110, 'spear', 10, 4),
      build(1980, 'spear', 6, 5),
      build(3990, 'spear', 7, 5),
      build(4440, 'spear', 8, 5),
      build(6300, 'spear', 10, 5),
      build(6810, 'spear', 2, 3),
    ],
  },
  {
    name: 'selling-during-waves',
    seed: 3,
    waveGap: 60,
    actions: [
      build(0, 'catapult', 6, 4),
      build(0, 'spear', 3, 4),
      // A stone is in the air when its catapult is sold.
      sell(590, 6, 4),
      build(591, 'tar', 3, 3),
      build(1500, 'spear', 5, 4),
      sell(1900, 3, 3),
      sell(1900, 3, 4),
      build(1901, 'catapult', 6, 4),
      build(3000, 'spear', 8, 4),
      sell(4000, 5, 4),
      build(4300, 'catapult', 7, 4),
      sell(6000, 6, 4),
    ],
  },
  {
    name: 'refused-and-late-building',
    seed: 4,
    waveGap: 120,
    actions: [
      // On the path, off the map, on another tower, and more than the player can pay.
      build(0, 'spear', 2, 2),
      build(0, 'spear', 14, 4),
      build(10, 'spear', 3, 4),
      build(11, 'tar', 3, 4),
      build(12, 'catapult', 6, 4),
      build(13, 'spear', 5, 4),
      build(14, 'catapult', 7, 4),
      build(15, 'catapult', 6, 5),
      build(16, 'catapult', 7, 5),
      build(17, 'catapult', 5, 5),
      build(18, 'catapult', 8, 4),
      build(19, 'catapult', 10, 4),
      build(20, 'spear', 8, 7),
      // Nothing more until dinos are already walking.
      build(1300, 'spear', 8, 4),
      build(2500, 'tar', 3, 3),
      build(3600, 'spear', 5, 4),
      build(5000, 'spear', 10, 4),
    ],
  },
  {
    name: 'pausing',
    seed: 5,
    waveGap: 60,
    actions: [
      build(20, 'catapult', 6, 4),
      build(30, 'spear', 3, 4),
      // Paused with a stone in the air.
      pause(260),
      pause(560),
      pause(1500),
      // Ignored while paused.
      build(1550, 'spear', 5, 4),
      sell(1600, 3, 4),
      pause(1800),
      build(3000, 'tar', 3, 3),
      build(5000, 'spear', 8, 4),
    ],
  },
  {
    name: 'upgrading-catapults',
    seed: 6,
    waveGap: 60,
    actions: [
      build(0, 'catapult', 6, 4),
      build(0, 'spear', 3, 4),
      build(5, 'spear', 5, 4),
      build(6, 'tar', 3, 3),
      build(7, 'spear', 8, 5),
      build(8, 'spear', 7, 5),
      // Not enough money yet.
      upgrade(10, 'stoneNet', 6, 4),
      upgrade(980, 'stoneNet', 6, 4),
      // Spear throwers have no such upgrade, and a branch cannot be changed.
      upgrade(990, 'stoneNet', 3, 4),
      build(1700, 'catapult', 7, 4),
      upgrade(2800, 'bigBoulder', 6, 4),
      build(2800, 'spear', 8, 4),
      upgrade(4900, 'bigBoulder', 7, 4),
      build(4950, 'spear', 10, 4),
      sell(5500, 6, 4),
      build(5550, 'catapult', 6, 4),
      build(5600, 'catapult', 6, 5),
      upgrade(6800, 'stoneNet', 6, 4),
      build(7000, 'tar', 10, 5),
    ],
  },
];

describe('recorded games', () => {
  it.each(games)('$name goes exactly as recorded', async (game) => {
    await expect(record(game)).toMatchFileSnapshot(
      `recordings/${game.name}.txt`,
      'The game went differently. The first changed line shows roughly when it began. ' +
        'If the rules were meant to change, run `npm run record-games`.',
    );
  });
});
