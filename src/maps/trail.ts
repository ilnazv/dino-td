// Prototype option A: a trail that is cut through one large rainforest.
import { Color, Group, MeshBasicMaterial, MeshLambertMaterial, Vector3 } from 'three';
import { patches, rand, smooth } from '../render/noise';
import type { DirtRoad } from '../render/themes/jungle/dirtRoad';
import type { PlantKind } from '../render/themes/jungle/jungleLayout';
import { addStrokes, groundColor } from '../render/themes/jungle/paintedGround';
import { createPainting, fill, layDown, toTexture } from '../render/themes/jungle/painting';
import { curve, Flag, Grove, ground, landmark, Mist, onScreen, Ribbon, Smoke, village, type WorldMap } from './kit';

const spots = [[-5.4, -2.9], [-3.6, 1.7], [0.5, -1.9], [3.6, 1.9], [7.2, -1.5]] as const;
const HOME = [-9, -0.5] as const;
const AREA = { left: -18, right: 18, top: -18, bottom: 18 };

export function trailMap(): WorldMap {
  const root = new Group();
  const stops = spots.map(([r, u]) => ground(r, u));
  const line = (points: readonly (readonly [number, number])[]) =>
    curve(points.map(([r, u]) => ground(r, u)));
  const [valley, horseshoe, switchback, crossing, spiral] = spots;
  const lines = [
    line([HOME, [-8, -2.4], valley]),
    line([valley, [-3.2, -2.7], [-2.9, -0.9], [-5.2, 0.2], horseshoe]),
    line([horseshoe, [-1.4, 1.8], [-0.9, 0.4], [-1.6, -1.1], switchback]),
    line([switchback, [2.5, -2.4], [3.4, -1.1], [2, 0.3], crossing]),
    line([crossing, [5.8, 1.8], [6.3, 0.6], [5.2, -0.6], spiral]),
    line([spiral, [9.2, -1.9], [12, -0.6]]),
  ];
  const points = lines.flatMap((each) => each.getPoints(50));
  const farFrom = (x: number, z: number, list: readonly Vector3[]) =>
    list.reduce((least, p) => Math.min(least, Math.hypot(p.x - x, p.z - z)), 1e9);
  const road: DirtRoad = {
    middle: (x, y) => farFrom(x, y, points),
    edge: (x, y) => farFrom(x, y, points) - 0.4 - (patches(x * 2.3, y * 2.3, 40) - 0.5) * 0.3,
  };
  const none: DirtRoad = { middle: () => 9, edge: () => 9 };
  // The clearings reach up from the road, where the landmarks stand.
  const middles = [...stops, ground(...HOME)].map((p) => p.clone().add(new Vector3(-1, 0, -1)));
  const wildAt = (x: number, y: number) =>
    smooth(1.7, 2.6, farFrom(x, y, middles) + (patches(x, y, 33) - 0.5) * 1.3);

  const painting = createPainting(AREA, 44);
  const roads = createPainting(AREA, 44);
  if (painting && roads) {
    fill(painting, AREA, 12, (x, y) => [...groundColor(none, x, y, wildAt(x, y)), 255]);
    addStrokes(painting, AREA, none, { perTile: 60, width: 0.03, seed: 170, wildAt });
    fill(roads, AREA, 22, (x, y) => {
      const edge = road.edge(x, y);
      return [...groundColor(road, x, y, 0.6), 255 * smooth(0.12, 0, edge)];
    });
  }
  const floor = layDown(AREA, AREA, new MeshLambertMaterial({ map: toTexture(painting) }));
  floor.receiveShadow = true;
  root.add(floor);
  const dirt = new MeshLambertMaterial({ map: toTexture(roads), transparent: true });
  const ribbons = lines.map((each) => new Ribbon(each, 0.75, dirt, AREA));
  for (const { mesh } of ribbons) root.add(mesh);

  const flags = stops.map(() => new Flag());
  const mists = stops.map((_, i) => new Mist(i + 1, 1.9, 20));
  for (const [i, middle] of middles.entries()) {
    const model = i < 5 ? landmark(i) : village();
    model.position.copy(middle).add(new Vector3(-0.25, 0, -0.25));
    root.add(model);
    const [flag, mist] = [flags[i], mists[i]];
    if (!flag || !mist) continue;
    flag.model.position.copy(middle).add(new Vector3(1.55, 0, -0.55));
    mist.model.position.copy(middle).add(new Vector3(0.1, 0, 0.1));
    root.add(flag.model, mist.model);
  }
  root.add(forest(points, middles));
  const smoke = new Smoke(0.2, 2.6);
  smoke.model.position.copy(middles[5] as Vector3).add(new Vector3(-0.8, 1.1, -0.6));
  root.add(smoke.model);

  let now = 0;
  const opened = stops.map(() => 0);
  return {
    root,
    background: new Color(0x3c6a35).getHex(),
    width: 21.5,
    height: 11.6,
    labelAt: (i) => (stops[i] as Vector3).clone(),
    place(i, open, won) {
      opened[i] = open;
      flags[i]?.raise(won);
    },
    road: (i, share) => ribbons[i + 1]?.show(share),
    tick(seconds) {
      now = seconds;
      smoke.tick(now);
      for (const [i, mist] of mists.entries()) mist.part(opened[i] ?? 0, now);
      for (const flag of flags) flag.wave(now);
    },
  };
}

const TREES: readonly PlantKind[] = ['kapok', 'kapok', 'kapok', 'tall', 'tall', 'palm', 'treeFern', 'blossom', 'golden'];
const LOW: readonly PlantKind[] = ['bigLeaf', 'fern', 'shrub', 'flowers', 'mossyRock', 'mushrooms'];

/** Trees wherever they hide neither the road nor a place. */
function forest(road: readonly Vector3[], places: readonly Vector3[]) {
  const grove = new Grove();
  const roadSeen = road.map(({ x, z }) => onScreen(x, z));
  const placesSeen = places.map(({ x, z }) => onScreen(x, z));
  for (let i = 0; i < 2600; i++) {
    const [r, u] = [(rand(i, 1, 9) - 0.5) * 27, (rand(i, 2, 9) - 0.56) * 17];
    const p = ground(r, u);
    const isTree = i % 5 < 2;
    const list = isTree ? TREES : LOW;
    const kind = list[Math.floor(rand(i, 3, 9) * list.length)] ?? 'kapok';
    const high = isTree ? 1.3 + rand(i, 4, 9) * 1.1 : 0.35 + rand(i, 4, 9) * 0.3;
    const wide = isTree ? high / 1.7 : high;
    const top = high * 0.8 + wide * 0.4;
    const hides = ([x, y]: readonly [number, number], side: number, low: number, up: number) =>
      Math.abs(x - r) < wide + side && y > u - low && y < u + top + up;
    if (roadSeen.some((s) => hides(s, 0.4, 0.45, 0.2))) continue;
    if (placesSeen.some((s) => hides(s, 1.55, 1.3, 0.9))) continue;
    grove.add(kind, p, high, i, 0.85 + rand(i, 6, 9) * 0.25);
  }
  return grove.build(new MeshBasicMaterial({ vertexColors: true }));
}
