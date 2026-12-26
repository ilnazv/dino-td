import type { Vector3 } from 'three';
import type { TowerModel } from '../render/tower';
import { headingTo, type TowerLook } from '../render/towers/look';
import type { TowerStats } from '../sim/stats';
import { catapultLooks } from './catapultLooks';
import { catapultMoves, SPEAR_RELEASE, STONE_RELEASE, spearMoves, tarMoves } from './moves';
import { type ShotOption, type ThrowLook, type ThrowMove, ThrowTower, toScene } from './rig';
import { spearShots, stoneShots } from './shots';
import { spearLooks } from './spearLooks';
import { sprays } from './sprays';
import { TarTower, tarLooks } from './tarLooks';

export interface Choice {
  readonly name: string;
  readonly note: string;
}
export type Part = 'look' | 'move' | 'shot';
export const parts: readonly Part[] = ['look', 'move', 'shot'];
export type Pick = Record<Part, number>;
export interface Options {
  readonly look: readonly Choice[];
  readonly move: readonly Choice[];
  readonly shot: readonly Choice[];
  /** Puts together the tower with these options. */
  readonly make: (pick: Pick) => TowerLook;
}

function at<T>(list: readonly T[], i: number): T {
  return (list[i] ?? list[0]) as T;
}

function thrower(
  looks: readonly ThrowLook[],
  moves: readonly ThrowMove[],
  shots: readonly ShotOption[],
  release: number,
): Options {
  return {
    look: looks,
    move: moves,
    shot: shots,
    make(pick) {
      const [look, move, shot] = [at(looks, pick.look), at(moves, pick.move), at(shots, pick.shot)];
      // A spare one that shows where shots leave it.
      let spare: ThrowTower | undefined;
      return {
        create: (): TowerModel => new ThrowTower(look, move, shot),
        launch(effects, launch) {
          spare ??= new ThrowTower(look, move, shot);
          const start: Vector3 = spare.releasePoint(headingTo(launch.from, launch.to), release);
          shot.launch(
            effects,
            launch,
            start.add(toScene(launch.from)),
            Math.min(release, launch.duration / 2),
          );
        },
      };
    },
  };
}

export const options: Readonly<Record<string, Options>> = {
  spear: thrower(spearLooks, spearMoves, spearShots, SPEAR_RELEASE),
  catapult: thrower(catapultLooks, catapultMoves, stoneShots, STONE_RELEASE),
  tar: {
    look: tarLooks,
    move: tarMoves,
    shot: sprays,
    make: (pick) => ({
      create: ({ range }: TowerStats) =>
        new TarTower(
          at(tarLooks, pick.look),
          at(tarMoves, pick.move),
          at(sprays, pick.shot),
          range,
        ),
      launch: () => {},
    }),
  },
};

const KEY = 'tower-looks';
/** What was picked for each tower. Anything not picked yet is the first option. */
export function readPicks(): Record<string, Pick> {
  let saved: Record<string, Partial<Pick>> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {}
  return Object.fromEntries(
    Object.keys(options).map((id) => [id, { look: 0, move: 0, shot: 0, ...saved[id] }]),
  );
}

export function savePicks(picks: Record<string, Pick>): void {
  localStorage.setItem(KEY, JSON.stringify(picks));
}

const picked = new Map<string, TowerLook>();
/** The tower that was picked on /towers.html, for the game. */
export function pickedLook(id: string): TowerLook | undefined {
  const choice = options[id];
  if (!choice) return undefined;
  const look = picked.get(id) ?? choice.make(readPicks()[id] as Pick);
  picked.set(id, look);
  return look;
}
