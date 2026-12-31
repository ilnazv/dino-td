import { Group, PerspectiveCamera, PointLight } from 'three';
import { describe, expect, it } from 'vitest';
import { theHollow } from '../../src/data/hollow';
import type { FilmSet, RoadPoint } from '../../src/render/films/filmSet';
import { films } from '../../src/render/films/films';
import { createHollowFilm } from '../../src/render/films/hollow/hollowFilm';

const road = new Group();
const camera = new PerspectiveCamera();
const scenes = new Set<string>();
let flown = 0;
const film = createHollowFilm({
  road,
  camera,
  flashback:
    (name = 'jungle') =>
    (on: boolean) => {
      if (on) scenes.add(name);
      else scenes.delete(name);
    },
  look: (from: RoadPoint) => {
    camera.position.set(...from);
  },
  fly: (_from: RoadPoint, _to: RoadPoint, _angle: number, share: number) => {
    flown = share;
  },
  veil() {},
  gloom() {},
} as unknown as FilmSet);
const [props] = road.children as [Group];
const [village, shell, fire, mask] = props.children as [Group, Group, Group, Group];

describe('the intro of the Hollow', () => {
  it('reveals only the memory before The Way Down', () => {
    expect(films.get(theHollow.id)).toBe(createHollowFilm);
    expect(film.seconds).toBe(29);
    expect(film.lines.map(({ text }) => text)).toEqual([
      'Somebody had built our home again.',
      'We knew his name.',
      'He could speak with them.',
      'We were afraid of him.',
      'Something else was not.',
      'The Hollow',
    ]);
    for (const { text, from, to } of film.lines)
      expect(to - from).toBeGreaterThanOrEqual(text.split(' ').length / 3);
  });

  it('turns the shell to face the village and looks closer at the sleeper', () => {
    film.show(2);
    expect([...scenes]).toEqual(['hollow']);
    expect(village.visible && shell.visible).toBe(true);
    const start = shell.rotation.y;
    const distance = () => camera.position.distanceTo(shell.position);
    const far = distance();
    film.show(8.7);
    expect(shell.rotation.y - start).toBeCloseTo(Math.PI);
    expect(distance()).toBeLessThan(far / 2);
  });

  it('can enter the memory at any point and clears it before the flight', () => {
    film.show(22);
    expect([...scenes]).toEqual(['jungle']);
    expect(mask.visible).toBe(true);
    expect(fire.visible || shell.visible).toBe(false);
    film.show(12);
    expect(mask.visible).toBe(false);
    expect(fire.visible).toBe(true);
    expect(road.children.slice(1).every((actor) => actor.visible)).toBe(true);
    film.show(29);
    expect(flown).toBe(1);
    expect(scenes.size).toBe(0);
    expect(camera.children.some((object) => object.visible)).toBe(false);
    for (const child of props.children) {
      if (child instanceof PointLight) expect(child.intensity).toBe(0);
      else expect(child.visible).toBe(false);
    }
    expect(road.children.slice(1).some((actor) => actor.visible)).toBe(false);
  });
});
