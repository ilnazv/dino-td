import { Group, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { valley } from '../../src/data/maps';
import { Effects } from '../../src/render/effects';
import type { FilmSet, RoadPoint } from '../../src/render/films/filmSet';
import { RIDE_SECONDS, Ride } from '../../src/render/films/ride';
import { GAME_CAMERA_OFFSET } from '../../src/render/stage';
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
