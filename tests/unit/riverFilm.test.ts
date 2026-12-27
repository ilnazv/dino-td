import { Group, type Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { valley } from '../../src/data/maps';
import { greatRiver, riverLevels } from '../../src/data/river';
import type { FilmSet, RoadPoint } from '../../src/render/films/filmSet';
import { films } from '../../src/render/films/films';
import { CHILD, Drink, LOOK_UP } from '../../src/render/films/river/drink';
import { Glide } from '../../src/render/films/river/glide';
import { createRiverFilm } from '../../src/render/films/river/riverFilm';
import { onRiver } from '../../src/render/films/river/stream';
import { Travellers } from '../../src/render/films/river/travellers';
import { exitOf } from '../../src/render/themes/jungle/jungleLayout';
import { plantShape } from '../../src/render/themes/jungle/plants';
import { tilesFromRiver } from '../../src/sim/river';

const [level] = riverLevels;
const { map } = level ?? { map: valley };
const exit = exitOf(map);

const road = new Group();
let eye: RoadPoint = [0, 0, 0];
let flown = 0;
const set = {
  road,
  look: (from: RoadPoint) => {
    eye = from;
  },
  fly: (_from: RoadPoint, _to: RoadPoint, _angle: number, share: number) => {
    flown = share;
  },
  drift: () => {},
  veil: () => {},
} as unknown as FilmSet;
const film = createRiverFilm(set);
const [, , , , , child, hunter, ...others] = road.children as Object3D[];
const people = road.children.slice(0, 5);
const drinkers = others.slice(0, 4);
const present = () => road.children.filter(({ visible }) => visible);
const cast = new Travellers(new Group());
const DRINK = new Glide(set, cast).seconds;
const ARRIVE = DRINK + new Drink(set, cast).seconds;
/** Tiles from the edge of the water to a place next to the road. The road leaves the first level to the right. */
const toWater = (x: number, z: number) => tilesFromRiver(map, { x: exit.x + x, y: exit.y + z });

describe('the intro of the river', () => {
  it('is the one of its world, and plays on its first level', () => {
    expect(films.get(greatRiver.id)).toBe(createRiverFilm);
    expect(exit.heading).toBe(0);
    // The stream of the film is where the level has its river.
    for (let tiles = 12; tiles < 23; tiles++) {
      const { at } = onRiver(tiles);
      expect(toWater(at[0], at[2])).toBeLessThan(-0.6);
    }
  });

  it('comes closer to the people over the water, but not to them', () => {
    const gap = (seconds: number) => {
      film.show(seconds);
      expect(toWater(eye[0], eye[2])).toBeLessThan(-0.5);
      expect(hunter?.visible).toBe(true);
      // They wade along the edge.
      for (const one of [child, ...people] as Object3D[])
        expect(toWater(one.position.x, one.position.z)).toBeLessThan(0.1);
      return new Vector3(...eye).distanceTo((child as Object3D).position);
    };
    expect(gap(DRINK - 0.01)).toBeLessThan(gap(0) - 2);
    expect(gap(DRINK - 0.01)).toBeGreaterThan(1);
  });

  it('lets all dinos on the other bank lift their heads in the same moment, and look up the stream', () => {
    const heads = (seconds: number) => {
      film.show(DRINK + seconds);
      return drinkers.map(({ rotation }) => rotation.z);
    };
    for (const down of heads(LOOK_UP.from - 0.1)) expect(down).toBeLessThan(-0.2);
    for (const up of heads(LOOK_UP.to + 0.1)) expect(up).toBeCloseTo(0);
    film.show(ARRIVE - 0.01);
    const turns = new Set(drinkers.map(({ rotation }) => rotation.y.toFixed(3)));
    expect(turns.size).toBe(1);
    for (const { position } of drinkers) {
      expect(toWater(position.x, position.z)).toBeGreaterThan(0);
      expect(position.z).toBeLessThan(CHILD.eye[2] - 2);
    }
  });

  it('has no jump when the child turns to the village', () => {
    film.show(ARRIVE - 0.001);
    const before = drinkers.map(({ position }) => position.clone());
    film.show(ARRIVE + 0.001);
    expect(eye).toEqual(CHILD.eye);
    drinkers.forEach(({ position, visible }, i) => {
      expect(visible).toBe(true);
      expect(position.distanceTo(before[i] as Vector3)).toBeLessThan(0.01);
    });
  });

  it('ends with the picture of the game, with nobody left on the road', () => {
    film.show(film.seconds - 1);
    expect(flown).toBe(1);
    expect(present()).toEqual([]);
  });

  it('says little, long enough to read, and keeps the secret of the story', () => {
    film.lines.forEach(({ from, to, text }, i) => {
      expect(from).toBeGreaterThanOrEqual(film.lines[i - 1]?.to ?? 0);
      expect(to).toBeLessThanOrEqual(film.seconds);
      expect(to - from).toBeGreaterThanOrEqual(text.split(' ').length / 3);
      expect(text).not.toMatch(/shaman|spirit|magic|violet|mask|spell|someone|something|\bhe\b/i);
    });
  });
});

describe('plants for films', () => {
  it('have the sides that the game leaves out', () => {
    for (const kind of ['palm', 'reeds'] as const) {
      const [game, whole] = [plantShape(kind, 0), plantShape(kind, 0, true)];
      expect(whole.positions.length).toBeGreaterThan(game.positions.length * 1.5);
    }
  });
});
