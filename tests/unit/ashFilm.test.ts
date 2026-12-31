import {
  Group,
  type Mesh,
  type Object3D,
  PerspectiveCamera,
  type PlaneGeometry,
  type ShaderMaterial,
  Sprite,
} from 'three';
import { describe, expect, it } from 'vitest';
import { theAshlands } from '../../src/data/ashlands';
import { createAshFilm } from '../../src/render/films/ashlands/ashFilm';
import type { FilmSet, RoadPoint } from '../../src/render/films/filmSet';
import { films } from '../../src/render/films/films';
import { RIDE } from '../../src/render/films/ride';
import { BLINK, FALL, GROUND } from '../../src/render/films/thrown';

const road = new Group();
const camera = new PerspectiveCamera();
let past = false;
let flown = 0;
let curtain = 0;
const film = createAshFilm({
  road,
  camera,
  flashback: () => (remember: boolean) => {
    past = remember;
  },
  look: (from: RoadPoint) => {
    camera.position.set(...from);
  },
  fly: (_from: RoadPoint, _to: RoadPoint, _angle: number, share: number) => {
    flown = share;
  },
  veil: (_color: number, share: number) => {
    curtain = share;
  },
  drift() {},
  gloom() {},
} as unknown as FilmSet);
const [, MEMORY = 0, ASH = 0] = film.starts;
const STOP = 4;
const [friend, child] = road.children as [Object3D, Object3D];
const rider = road.children.at(-1) as Object3D;
const mask = camera.children[0] as Mesh<PlaneGeometry, ShaderMaterial>;
const present = () => road.children.filter((model) => model.visible);
function litEyes() {
  let n = 0;
  road.traverseVisible((thing) => {
    if (thing instanceof Sprite) n++;
  });
  return n;
}

describe('the intro of the Ashlands', () => {
  it('tells only what the villagers can know', () => {
    expect(films.get(theAshlands.id)).toBe(createAshFilm);
    expect(film.seconds).toBe(18);
    for (const { text, from, to } of film.lines) {
      expect(to - from).toBeGreaterThanOrEqual(text.split(' ').length / 3);
      expect(text).not.toMatch(/shaman|spirit|magic|violet|mask|spell|someone|\bh(e|im|is)\b/i);
    }
  });

  it('sees the ride and fall from beside the road, through the mask', () => {
    film.show(STOP);
    expect(past).toBe(true);
    expect(mask.visible).toBe(true);
    expect(mask.material.uniforms.split?.value).toBe(0);
    expect(camera.position.z).toBeGreaterThan(2);
    expect(rider.visible).toBe(true);
    expect(rider.position.y).toBeGreaterThan(0.8);
    expect(friend.position.x).toBeCloseTo(RIDE.end);
    expect(litEyes()).toBe(0);
    film.show(STOP + BLINK.at);
    expect(litEyes()).toBe(8);
    film.show(STOP + FALL.to);
    expect(litEyes()).toBe(0);
    expect(rider.position.x).toBeCloseTo(GROUND[0]);
    expect(rider.position.z).toBeCloseTo(GROUND[2]);
    expect(rider.position.y).toBeLessThan(0.1);
  });

  it('cracks open for the child and the Triceratops and closes again', () => {
    film.show(MEMORY);
    expect(curtain).toBe(1);
    film.show(MEMORY + 2);
    expect(mask.material.uniforms.split?.value).toBe(1);
    expect(mask.visible).toBe(true);
    expect(present()).toEqual([friend, child]);
    expect(litEyes()).toBe(0);
    film.show(ASH - 0.05);
    expect(mask.material.uniforms.split?.value).toBeLessThan(0.02);
    expect(curtain).toBeCloseTo(1, 2);
  });

  it('flies up into Black Snow and leaves no part of the vision behind, even on a replay', () => {
    for (const from of [STOP + BLINK.at, MEMORY + 1]) {
      film.show(from);
      film.show(film.seconds - 0.1);
      expect([past, mask.visible, flown, curtain]).toEqual([false, false, 1, 0]);
      expect(present()).toEqual([]);
    }
  });
});
