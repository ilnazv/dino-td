import { Group, Matrix4, Mesh, type Object3D, Sprite, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { valley } from '../../src/data/maps';
import { Effects } from '../../src/render/effects';
import { Cast } from '../../src/render/films/cast';
import { Dust } from '../../src/render/films/dust';
import type { FilmSet, RoadPoint } from '../../src/render/films/filmSet';
import { createJungleFilm } from '../../src/render/films/films';
import { lineAt, lines } from '../../src/render/films/lines';
import { addMeadow } from '../../src/render/films/meadow';
import { RIDE } from '../../src/render/films/ride';
import { Thrown } from '../../src/render/films/thrown';
import { GAME_CAMERA_OFFSET } from '../../src/render/stage';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import { exitOf, VILLAGE } from '../../src/render/themes/jungle/jungleLayout';
import { placeDetails } from '../../src/render/themes/jungle/mapDetails';
import { Village } from '../../src/render/themes/jungle/village';
import { wall } from '../../src/render/themes/jungle/villageParts';

/** How many facets of the fence and the gate face away from the game's camera, and how many do not. */
function facets(village: Village) {
  const toCamera = GAME_CAMERA_OFFSET.clone().normalize();
  const count = { away: 0, seen: 0 };
  const things = village.model.children[0]?.children ?? [];
  expect(things.length).toBeGreaterThan(wall.length);
  for (const thing of things) {
    if (!(thing instanceof Mesh)) continue;
    const at = thing.geometry.getAttribute('position');
    for (let i = 0; i < at.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((corner) =>
        new Vector3().fromBufferAttribute(at, i + corner),
      ) as [Vector3, Vector3, Vector3];
      const normal = b.sub(a).cross(c.sub(a)).normalize();
      if (normal.dot(toCamera) < -0.11) count.away++;
      else count.seen++;
    }
  }
  return count;
}

describe('a village for films', () => {
  it('has the sides that the game leaves out', () => {
    const game = facets(new Village(valley, new Effects()));
    const whole = facets(new Village(valley, new Effects(), true));
    expect(game.away).toBe(0);
    expect(whole.away).toBeGreaterThan(game.seen / 4);
    expect(whole.seen).toBeGreaterThanOrEqual(game.seen);
  });
});

describe('the intro of the jungle', () => {
  const road = new Group();
  let eye: RoadPoint = [0, 0, 0];
  let dust = 0;
  /** How much of the way to the game's camera is flown. */
  let flown = 0;
  const set = {
    road,
    look: (from: RoadPoint) => {
      eye = from;
    },
    drift: (seconds: number) => {
      dust = seconds;
    },
    fly: (_from: RoadPoint, _to: RoadPoint, _angle: number, share: number) => {
      flown = share;
    },
    veil: () => {},
  } as unknown as FilmSet;
  const film = createJungleFilm(set);
  const [friend] = road.children as [Object3D];
  /** The child and the four at the gate, in the order in which the cast adds them. */
  const people = [1, 5, 6, 7, 8].map((i) => road.children[i] as Object3D);
  const throwers = road.children.slice(-10, -5);
  const spears = road.children.slice(-5);
  const present = () => road.children.filter(({ visible }) => visible);
  const lights = () => {
    let count = 0;
    for (const one of present())
      one.traverse((thing) => {
        if (thing instanceof Sprite && thing.parent?.visible) count++;
      });
    return count;
  };
  const moments = Array.from({ length: Math.round(film.seconds * 20) }, (_, i) => i / 20);
  const THROWN = RIDE.seconds;
  const RUN = THROWN + new Thrown(set, new Cast(new Group())).seconds;
  const STAND = RUN + 3;
  const RISE = STAND + 4;

  it('rides towards the gate on the neck of the triceratops', () => {
    film.show(0);
    const [start] = eye;
    film.show(THROWN - 0.01);
    expect(eye[0] - start).toBeGreaterThan(4);
    expect(eye[0]).toBeLessThan(VILLAGE.near);
    expect(eye[0] - friend.position.x).toBeCloseTo(-0.22);
  });

  it('has no jump when everything stops', () => {
    film.show(THROWN - 0.001);
    const before = [new Vector3(...eye), ...present().map(({ position }) => position.clone())];
    film.show(THROWN + 0.001);
    const after = [new Vector3(...eye), ...present().map(({ position }) => position.clone())];
    expect(after.length).toBe(before.length);
    after.forEach((at, i) => {
      expect(at.distanceTo(before[i] as Vector3)).toBeLessThan(0.07);
    });
  });

  it('stands still until the friend throws you off', () => {
    expect(film.show(THROWN - 1)).toBe(false);
    expect(film.show(THROWN + 0.1)).toBe(true);
    const places = () => [dust, ...present().flatMap(({ position }) => position.toArray())];
    const before = places();
    film.show(THROWN + 1.8);
    expect(places()).toEqual(before);
    film.show(THROWN + 4);
    // In the grass next to it.
    expect(eye[1]).toBeLessThan(0.4);
    expect(new Vector3(...eye).distanceTo(friend.position)).toBeLessThan(2);
    expect(dust).toBeGreaterThan(before[0] as number);
  });

  it('lets all eyes shine violet once, and only before the friend turns on you', () => {
    const shining = moments.filter((seconds) => {
      film.show(seconds);
      const count = lights();
      // Both eyes of each compy that is there, or none.
      expect([0, 6]).toContain(count);
      return count > 0;
    });
    expect(shining.length).toBeGreaterThan(4);
    const [first = 0, last = 0] = [shining[0], shining.at(-1)];
    expect(last - first).toBeCloseTo((shining.length - 1) / 20);
    expect(last - first).toBeLessThan(0.6);
    expect(first).toBeGreaterThan(THROWN + 1);
    expect(last).toBeLessThan(THROWN + 1.9);
  });

  it('lets the herd come closer in the run, but not reach you', () => {
    const gap = (seconds: number) => {
      film.show(seconds);
      const dinos = present().filter((one) => !people.includes(one));
      expect(dinos.length).toBe(10);
      return Math.min(...dinos.map(({ position }) => eye[0] - position.x));
    };
    expect(gap(STAND - 0.01)).toBeLessThan(gap(RUN) - 1);
    expect(gap(STAND - 0.01)).toBeGreaterThan(1);
    // Through the gate by now.
    expect(eye[0]).toBeGreaterThan(VILLAGE.near);
  });
  it('never lets anyone walk into the camera or into someone else', () => {
    for (const seconds of moments.filter((each) => each < RISE)) {
      film.show(seconds);
      const crowd = present().filter((one) => !spears.includes(one));
      for (const [i, one] of crowd.entries()) {
        if (one !== friend)
          expect(one.position.distanceTo(new Vector3(...eye))).toBeGreaterThan(0.6);
        for (const other of crowd.slice(i + 1))
          expect(one.position.distanceTo(other.position)).toBeGreaterThan(0.3);
      }
    }
  });

  it('lets people stand in front of the gate, and all of them throw a spear', () => {
    film.show(STAND);
    const line = present().filter((one) => throwers.includes(one));
    expect(line.length).toBe(5);
    const from = spears.map(({ position }) => position.clone());
    film.show(RISE - 0.5);
    for (const one of line) expect(one.position.x).toBeLessThan(VILLAGE.near);
    spears.forEach((spear, i) => {
      expect(spear.position.distanceTo(from[i] as Vector3)).toBeGreaterThan(0.25);
    });
    // One of them right at you.
    const [x, , z] = eye;
    const near = spears.filter(
      ({ position }) => Math.abs(position.z - z) < 0.05 && position.x - x < 1,
    );
    expect(near.length).toBe(1);
  });

  it('ends with the picture of the game, with nobody left on the road', () => {
    film.show(RISE);
    expect(flown).toBe(0);
    expect(present().length).toBe(5);
    film.show(film.seconds - 1);
    expect(flown).toBe(1);
    expect(present()).toEqual([]);
  });

  it('shows the same picture again for the same moment', () => {
    for (const seconds of [2, THROWN + 2.3, RUN + 1, STAND + 2.2, RISE + 2]) {
      const places = () => present().map(({ position }) => position.toArray());
      film.show(seconds);
      const before = places();
      film.show(5);
      film.show(seconds);
      expect(places()).toEqual(before);
    }
  });
});

describe('the lines of the intro', () => {
  it('come one after the other, each long enough to read', () => {
    const { seconds } = createJungleFilm({ road: new Group() } as unknown as FilmSet);
    lines.forEach(({ from, to, text }, i) => {
      expect(from).toBeGreaterThanOrEqual(lines[i - 1]?.to ?? 0);
      expect(to).toBeLessThanOrEqual(seconds);
      // Three words a second, as slow readers do.
      expect(to - from).toBeGreaterThanOrEqual(text.split(' ').length / 3);
      expect(lineAt(lines, (from + to) / 2)?.text).toBe(text);
    });
    expect(lineAt(lines, 0)).toBeNull();
    expect(lineAt(lines, 8)).toBeNull();
  });

  it('keep the secret of the story', () => {
    for (const { text } of lines)
      expect(text).not.toMatch(/shaman|spirit|magic|violet|mask|spell/i);
  });
});

describe('grass for films', () => {
  const meadow = new Group();
  addMeadow(meadow, valley);
  /** Where the blades and stalks touch the ground. */
  const roots: Vector3[] = [];
  for (const mesh of meadow.children as Mesh[]) {
    const at = mesh.geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++)
      if (at.getY(i) === 0) roots.push(new Vector3().fromBufferAttribute(at, i));
  }

  it('grows on both sides close to the road, but not on it', () => {
    const { x, y } = exitOf(valley);
    const beside = roots.filter((root) => Math.abs(root.x - (x - 2)) < 1.5);
    for (const side of [-1, 1]) {
      const near = beside.filter(({ z }) => (z - y) * side > 0 && Math.abs(z - y) < 1.2);
      expect(near.length).toBeGreaterThan(200);
    }
    const road = dirtRoad(valley);
    for (const root of roots) expect(road.edge(root.x, root.z)).toBeGreaterThan(0);
  });

  it('stays outside of the village', () => {
    const { x } = exitOf(valley);
    for (const root of roots) expect(root.x).toBeLessThan(x + VILLAGE.near);
  });

  it('gives every flower a stalk that stands on the ground', () => {
    const flowers = placeDetails(valley).filter(({ name }) => name === 'daisy' || name === 'bloom');
    expect(flowers.length).toBeGreaterThan(20);
    for (const { x, z } of flowers)
      expect(roots.some((root) => Math.hypot(root.x - x, root.z - z) < 0.05)).toBe(true);
  });
});

describe('dust', () => {
  const dust = new Dust();
  const matrix = new Matrix4();
  const specks = () =>
    Array.from({ length: dust.model.count }, (_, i) => {
      dust.model.getMatrixAt(i, matrix);
      return {
        at: new Vector3().setFromMatrixPosition(matrix),
        size: new Vector3().setFromMatrixScale(matrix).x,
      };
    });
  const eye: RoadPoint = [-3, 1.5, 0];

  it('drifts past, and looks the same again for the same moment', () => {
    dust.show(1, eye);
    const before = specks();
    dust.show(2, eye);
    const after = specks();
    expect(after.filter(({ at }, i) => at.distanceTo(before[i]?.at ?? at) > 0.05).length).toBe(
      after.length,
    );
    dust.show(1, eye);
    expect(specks()).toEqual(before);
  });

  it('is all around the camera, but never right in front of it', () => {
    for (const along of [-3, 1]) {
      dust.show(4, [along, 1.5, 0]);
      const seen = specks().filter(({ size }) => size > 0);
      expect(seen.length).toBeGreaterThan(80);
      for (const { at } of seen)
        expect(at.distanceTo(new Vector3(along, 1.5, 0))).toBeGreaterThan(1);
    }
  });
});
