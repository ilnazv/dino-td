import { Group, Matrix4, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { valley } from '../../src/data/maps';
import { Effects } from '../../src/render/effects';
import { Dust } from '../../src/render/films/dust';
import type { FilmSet, RoadPoint } from '../../src/render/films/filmSet';
import { addMeadow } from '../../src/render/films/meadow';
import { RIDE_SECONDS, Ride } from '../../src/render/films/ride';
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

describe('the ride home', () => {
  const road = new Group();
  let eye: RoadPoint = [0, 0, 0];
  const ride = new Ride({
    road,
    look: (from: RoadPoint) => {
      eye = from;
    },
  } as unknown as FilmSet);
  const [friend, ...others] = road.children;

  it('goes towards the gate on the neck of the triceratops', () => {
    ride.show(0);
    const [start] = eye;
    ride.show(RIDE_SECONDS);
    expect(eye[0] - start).toBeGreaterThan(4);
    expect(eye[0] - (friend?.position.x ?? 0)).toBeCloseTo(-0.22);
  });

  it('never lets anyone walk into someone else or the camera', () => {
    for (let seconds = 0; seconds <= RIDE_SECONDS; seconds += 0.1) {
      ride.show(seconds);
      for (const [i, one] of others.entries()) {
        expect(one.position.distanceTo(new Vector3(...eye))).toBeGreaterThan(1);
        for (const other of others.slice(i + 1))
          expect(one.position.distanceTo(other.position)).toBeGreaterThan(0.3);
      }
    }
  });

  it('shows the same picture again for the same moment', () => {
    const places = () => road.children.map(({ position }) => position.toArray());
    ride.show(2);
    const before = places();
    ride.show(5);
    ride.show(2);
    expect(places()).toEqual(before);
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
