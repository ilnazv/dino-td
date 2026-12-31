import { Group, type Object3D, PointLight, Sprite, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { frozenPass, passLevels } from '../../src/data/pass';
import type { FilmSet, RoadPoint } from '../../src/render/films/filmSet';
import { films } from '../../src/render/films/films';
import { SEEN } from '../../src/render/films/pass/called';
import { LIT, UP } from '../../src/render/films/pass/fireside';
import { createPassFilm } from '../../src/render/films/pass/passFilm';
import { FAR, FIRE } from '../../src/render/films/pass/seekers';

const road = new Group();
let eye: RoadPoint = [0, 0, 0];
let [flown, gloom, white] = [0, 0, 0];
const set = {
  map: passLevels[0]?.map,
  road,
  look: (from: RoadPoint) => {
    eye = from;
  },
  fly: (from: RoadPoint, _to: RoadPoint, _angle: number, share: number) => {
    eye = from;
    flown = share;
  },
  gloom: (share: number) => {
    gloom = share;
  },
  veil: (_color: number, share: number) => {
    white = share;
  },
} as unknown as FilmSet;
const film = createPassFilm(set);
const [, FIRESIDE = 0, CALLED = 0, CLEARING = 0] = film.starts;
// In the order in which the cast adds them.
const people = road.children.slice(0, 2);
const small = road.children.slice(2, 7);
const shape = road.children.at(-1) as Object3D;
const present = () => road.children.filter(({ visible }) => visible);
/** Those whose eyes shine. */
const shining = () =>
  small.filter((dino) => {
    let count = 0;
    dino.traverse((thing) => {
      if (thing instanceof Sprite && thing.parent?.visible) count++;
    });
    return count === 2;
  });
const away = ({ position }: Object3D, [x, , z]: RoadPoint) =>
  Math.hypot(position.x - x, position.z - z);

describe('the intro of the pass', () => {
  it('is the one of its world', () => {
    expect(films.get(frozenPass.id)).toBe(createPassFilm);
  });

  it('shows the dinos at the fire as the villagers approach through the storm', () => {
    const gap = (seconds: number) => {
      film.show(seconds);
      expect(gloom).toBe(1);
      expect(people.every(({ visible }) => visible)).toBe(true);
      for (const dino of small) {
        expect(dino.visible).toBe(true);
        expect(away(dino, FIRE)).toBeLessThan(1);
      }
      expect(shining()).toEqual([]);
      expect(shape.visible).toBe(false);
      return new Vector3(...eye).distanceTo(new Vector3(...FIRE));
    };
    expect(gap(FIRESIDE - 0.01)).toBeLessThan(gap(0) - 3);
  });

  it('keeps the same seats and poses through the cut to the fire', () => {
    const poses = (seconds: number) => {
      film.show(seconds);
      road.updateMatrixWorld();
      const parts: Vector3[] = [];
      for (const dino of small)
        dino.traverse((part) => parts.push(new Vector3().setFromMatrixPosition(part.matrixWorld)));
      return parts;
    };
    const before = poses(FIRESIDE - 0.001);
    const after = poses(FIRESIDE);
    expect(after).toHaveLength(before.length);
    for (const [i, at] of after.entries()) expect(before[i]?.distanceTo(at)).toBeLessThan(0.001);
  });

  it('lets small dinos sit around the fire, and nothing else be seen', () => {
    for (const seconds of [0.1, 1, UP]) {
      film.show(FIRESIDE + seconds);
      for (const dino of small) {
        expect(dino.visible).toBe(true);
        expect(away(dino, FIRE)).toBeLessThan(1);
      }
      expect(shining()).toEqual([]);
      expect(shape.visible).toBe(false);
    }
  });

  it('lights up all eyes at the same moment, and then they run to what calls them', () => {
    film.show(FIRESIDE + LIT + 0.1);
    expect(shining()).toHaveLength(small.length);
    const before = small.map((dino) => away(dino, FAR));
    film.show(CALLED + 1);
    expect(shining()).toHaveLength(small.length);
    small.forEach((dino, i) => {
      expect(away(dino, FAR)).toBeLessThan((before[i] ?? 0) - 1);
    });
  });

  it('shows something in the snow only for a moment, and covers it with snow', () => {
    const seen = Array.from({ length: Math.floor(film.seconds * 20) }, (_, i) => i / 20).filter(
      (seconds) => {
        film.show(seconds);
        return shape.visible;
      },
    );
    expect(seen[0]).toBeCloseTo(CALLED + SEEN, 0);
    expect(seen.at(-1)).toBeLessThan(CLEARING);
    film.show(CLEARING - 0.001);
    expect(white).toBeCloseTo(1, 2);
    film.show(CLEARING);
    expect(white).toBe(1);
  });

  it('ends with the picture of the game, without a storm and with nobody left', () => {
    film.show(film.seconds - 0.1);
    expect([flown, gloom, white]).toEqual([1, 0, 0]);
    expect(present()).toEqual([]);
    road.traverse((thing) => {
      if (thing instanceof PointLight) expect(thing.intensity).toBe(0);
    });
  });

  it('says little, long enough to read, and keeps the secret of the story', () => {
    film.lines.forEach(({ from, to, text }, i) => {
      expect(from).toBeGreaterThanOrEqual(film.lines[i - 1]?.to ?? 0);
      expect(to).toBeLessThanOrEqual(film.seconds);
      expect(to - from).toBeGreaterThanOrEqual(text.split(' ').length / 3);
      expect(text).not.toMatch(/shaman|spirit|magic|violet|mask|spell|someone|\bh(e|im|is)\b/i);
    });
  });
});
