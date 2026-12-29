import { Group, type Object3D, Sprite, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { highlandLevels, redHighlands } from '../../src/data/highlands';
import { valley } from '../../src/data/maps';
import type { FilmSet, RoadPoint } from '../../src/render/films/filmSet';
import { films } from '../../src/render/films/films';
import { FarRock, GONE, WATCHER } from '../../src/render/films/highlands/farRock';
import { Flock } from '../../src/render/films/highlands/flock';
import { createHighlandsFilm } from '../../src/render/films/highlands/highlandsFilm';
import { Wanderers } from '../../src/render/films/highlands/wanderers';
import { onPath } from '../../src/render/films/onPath';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import { exitOf } from '../../src/render/themes/jungle/jungleLayout';

const { map } = highlandLevels[0] ?? { map: valley };
const road = new Group();
let eye: RoadPoint = [0, 0, 0];
let flown = 0;
const set = {
  map,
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
const film = createHighlandsFilm(set);
// In the order in which the cast adds them.
const people = road.children.slice(0, 5);
const [self, ...mates] = road.children.slice(5, 9) as [Object3D, ...Object3D[]];
const herd = road.children.slice(9, 13);
const [shape, rock] = road.children.slice(13) as [Object3D, Object3D];
const present = () => road.children.filter(({ visible }) => visible);
const cast = new Wanderers(new Group());
const ROCK = new Flock(set, cast).seconds;
const SETTLE = ROCK + new FarRock(set, cast).seconds;

describe('the intro of the highlands', () => {
  it('is the one of its world', () => {
    expect(films.get(redHighlands.id)).toBe(createHighlandsFilm);
  });

  it('flies with the flock over a herd of many kinds, which gets closer to the people', () => {
    const gap = (seconds: number) => {
      film.show(seconds);
      expect([self, ...mates, ...herd, ...people].every(({ visible }) => visible)).toBe(true);
      for (const mate of mates) expect(mate.position.x).toBeGreaterThan(eye[0]);
      return Math.min(...herd.map(({ position }) => position.distanceTo(last.position)));
    };
    const last = people[4] as Object3D;
    expect(gap(ROCK - 0.01)).toBeLessThan(gap(0) - 2);
    expect(gap(ROCK - 0.01)).toBeGreaterThan(1);
  });

  it('keeps those on the ground on the road', () => {
    const exit = exitOf(map);
    const dirt = dirtRoad(map);
    expect(exit.heading).toBe(0);
    for (const seconds of [0, 1.7, 3.4, 5.1]) {
      film.show(seconds);
      for (const { position } of [...herd, ...people])
        expect(dirt.edge(exit.x + position.x, exit.y + position.z)).toBeLessThan(0);
    }
    expect(onPath(map, 1).turn).toBeCloseTo(0);
  });

  it('lets something stand on the rock until a flying dino covers it, and never again', () => {
    film.show(ROCK + 0.1);
    expect(shape.visible && rock.visible).toBe(true);
    film.show(ROCK + GONE - 0.01);
    expect(shape.visible).toBe(true);
    // The line from the eyes to it goes through the one that passes.
    const from = new Vector3(...eye);
    const ahead = shape.position
      .clone()
      .setY(shape.position.y + 0.8)
      .sub(from)
      .normalize();
    const body = self.position
      .clone()
      .setY(self.position.y + 1.3 * 1.15)
      .sub(from);
    expect(body.length()).toBeLessThan(3);
    expect(body.sub(ahead.clone().multiplyScalar(body.dot(ahead))).length()).toBeLessThan(0.4);
    for (let seconds = ROCK + GONE; seconds < film.seconds; seconds += 0.05) {
      film.show(seconds);
      expect(shape.visible).toBe(false);
    }
  });

  it('has no light in any eyes', () => {
    road.traverse((thing) => expect(thing).not.toBeInstanceOf(Sprite));
  });

  it('turns from the rock to the village without a jump', () => {
    film.show(SETTLE - 0.001);
    const [x, y, z] = eye;
    film.show(SETTLE + 0.001);
    expect(eye).toEqual(WATCHER.eye);
    expect(new Vector3(...eye).distanceTo(new Vector3(x, y, z))).toBeLessThan(0.02);
    expect(rock.visible).toBe(true);
  });

  it('ends with the picture of the game, without the rock and with nobody left on the road', () => {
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
