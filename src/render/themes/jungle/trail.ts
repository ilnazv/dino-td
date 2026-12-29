import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import type { PlaceState, RegionDef } from '../../../sim/types';
import { Blocks } from '../../blocks';
import { smooth } from '../../noise';
import { Clouds, Flag, Smoke, Stars } from '../../placeMarks';
import { Ripples } from '../../ripples';
import type { UnlockStage } from '../../unlock';
import type { DirtRoad } from './dirtRoad';
import type { Area } from './jungleLayout';
import { createHome, createLandmark } from './landmarks';
import { addStrokes, DRY, groundColor } from './paintedGround';
import { createPainting, fill, layDown, toTexture } from './painting';
import { plantShape } from './plants';
import { createRiverStones } from './riverStones';
import { sightShape } from './sights';
import { layTrail, type RoadPiece, type TrailLayout } from './trailLayout';
import { bankOf, waterColor } from './water';

/** The painted ground. Plants hide nearly everything further out. */
const AREA: Area = { left: -22, right: 22, top: -22, bottom: 22 };
const PIXELS_PER_TILE = 36;
/** Grass changes slowly, so fewer of its colours are worked out than of the road's. */
const SPOTS_PER_TILE = { grass: 10, road: 18 } as const;
/** From the middle of the road to the edge of the strip it is drawn on. */
const HALF_STRIP = 0.75;
const STRIP_PIECES = 160;
/** Over the landmark. */
const STARS_AT = new Vector3(0, 2.1, 0);
const FLAG_AT = new Vector3(1.55, 0, -0.55);
/** Landmarks stand a little back, so that the road passes in front of them. */
const LANDMARK_AT = new Vector3(-0.15, 0, -0.15);
/** Over the roof of a hut, from the middle of the village. */
const SMOKE_AT = new Vector3(-0.8, 1.1, -0.6);

/** A thing in the size it was built in. */
const WHOLE = { width: 1, height: 1, tint: 1 } as const;

/** The map of a world's levels. */
export interface Trail {
  readonly model: Group;
  /** Shows how far the player is, in the order of the places. */
  show(states: readonly PlaceState[]): void;
  /** Shows a moment of a place being won, and of the place it opens, if any. Call after `show`. */
  unlock(won: number, opens: number | null, stage: UnlockStage): void;
  /** Shows the stars of each place, or none where it is null. Those of `lands` land one by one. */
  award(stars: readonly (number | null)[], lands?: number): void;
  /** Moves flags, clouds and smoke to where they are after this many seconds. */
  move(seconds: number): void;
}

/** A road through a world, with a clearing for each level. */
export function createTrail(region: RegionDef): Trail {
  const layout = layTrail(region);
  const paintings = paint(layout);
  const model = new Group();
  const ground = layDown(AREA, AREA, new MeshLambertMaterial({ map: paintings.grass }));
  ground.receiveShadow = true;
  // The strips lie on the ground, so they are drawn after it and hide nothing else.
  const dirt = new MeshLambertMaterial({
    map: paintings.road,
    transparent: true,
    depthWrite: false,
  });
  const strips = layout.roads.map((road) => createStrip(road, dirt));
  model.add(ground, ...strips, ...createForest(layout));

  const { river } = layout;
  const { far, frozen } = layout.country.to.water;
  const [red, green, blue] = far;
  const ripples =
    river && new Ripples(river, frozen ? 0 : 1, new Color(`rgb(${red}, ${green}, ${blue})`));
  if (ripples)
    model.add(
      ripples.model,
      createRiverStones(AREA, bankOf({ river }), layout.road, layout.country),
    );

  const marks = layout.clearings.map((clearing, i) => {
    const [flag, clouds, stars] = [new Flag(), new Clouds(i + 1), new Stars()];
    stars.model.position.copy(clearing).add(STARS_AT);
    const landmark = createLandmark(region.places[i]?.level.id ?? '');
    flag.model.position.copy(clearing).add(FLAG_AT);
    landmark.position.copy(clearing).add(LANDMARK_AT);
    clouds.model.position.copy(clearing);
    model.add(landmark, flag.model, clouds.model, stars.model);
    return { landmark, flag, clouds, stars };
  });
  const [home, smoke] = [createHome(), new Smoke()];
  home.position.copy(layout.home).add(LANDMARK_AT);
  smoke.model.position.copy(home.position).add(SMOKE_AT);
  model.add(home, smoke.model);
  /** Seconds that the water has flowed. */
  let flowed = 0;
  /** Six corners draw each piece of a strip. */
  const showRoad = (i: number, share: number) =>
    strips[i]?.geometry.setDrawRange(0, Math.round(share * STRIP_PIECES) * 6);
  return {
    model,
    show: (states) => {
      for (const [i, { landmark, flag, clouds }] of marks.entries()) {
        const state = states[i];
        const share = state === 'locked' ? 0 : 1;
        flag.raise(state === 'won' ? 1 : 0);
        landmark.visible = share > 0;
        clouds.part(share);
        showRoad(i, share);
      }
      // The road to the next world comes after the places.
      if (strips.length > marks.length)
        showRoad(marks.length, (states[marks.length] ?? 'locked') === 'locked' ? 0 : 1);
    },
    unlock: (won, opens, stage) => {
      marks[won]?.flag.raise(stage.flag);
      if (opens === null) return;
      showRoad(opens, stage.road);
      const next = marks[opens];
      if (!next) return;
      next.landmark.visible = stage.clouds > 0;
      next.clouds.part(stage.clouds);
    },
    award: (earned, lands) => {
      for (const [i, { stars }] of marks.entries()) stars.show(earned[i] ?? null, i === lands);
    },
    move: (seconds) => {
      smoke.move(seconds);
      ripples?.update(seconds - flowed);
      flowed = seconds;
      for (const { flag, clouds, stars } of marks) {
        stars.move(seconds);
        flag.wave(seconds);
        clouds.move(seconds);
      }
    },
  };
}

/** The grass, and the road on its own, so that parts of it can be left out. */
function paint({ road, wildness, river, country }: TrailLayout) {
  const bank = bankOf({ river });
  const nowhere: DirtRoad = { middle: () => 9, edge: () => 9 };
  const grass = createPainting(AREA, PIXELS_PER_TILE);
  if (grass) {
    fill(grass, AREA, SPOTS_PER_TILE.grass, (x, y) =>
      waterColor(
        groundColor(nowhere, x, y, wildness(x, y), country),
        bank(x, y),
        nowhere,
        x,
        y,
        country,
      ),
    );
    const blades = {
      perTile: 60,
      width: 0.03,
      seed: 170,
      wildAt: (x: number, y: number) => (bank(x, y) < DRY ? null : wildness(x, y)),
      country,
    };
    addStrokes(grass, AREA, nowhere, blades);
  }
  const dirt = createPainting(AREA, PIXELS_PER_TILE);
  if (dirt) {
    fill(dirt, AREA, SPOTS_PER_TILE.road, (x, y) => {
      if (road.middle(x, y) > HALF_STRIP) return [0, 0, 0, 0];
      const ground = groundColor(road, x, y, 0.6, country);
      return [
        ...waterColor(ground, bank(x, y), road, x, y, country),
        255 * smooth(0.12, 0, road.edge(x, y)),
      ];
    });
  }
  return { grass: toTexture(grass), road: toTexture(dirt) };
}

/** A strip of ground along a road, with the piece of the painting that belongs there. */
function createStrip(road: RoadPiece, material: Material): Mesh {
  const [positions, normals, uv, index]: [number[], number[], number[], number[]] = [
    [],
    [],
    [],
    [],
  ];
  for (let i = 0; i <= STRIP_PIECES; i++) {
    const { x, z } = road.point(i / STRIP_PIECES);
    const along = road.direction(i / STRIP_PIECES);
    for (const side of [HALF_STRIP, -HALF_STRIP]) {
      const [left, down] = [x + along.z * side, z - along.x * side];
      positions.push(left, 0.012, down);
      normals.push(0, 1, 0);
      uv.push(
        (left - AREA.left) / (AREA.right - AREA.left),
        1 - (down - AREA.top) / (AREA.bottom - AREA.top),
      );
    }
    const k = 2 * i;
    if (i < STRIP_PIECES) index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const shape = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('normal', new Float32BufferAttribute(normals, 3))
    .setAttribute('uv', new Float32BufferAttribute(uv, 2))
    .setIndex(index);
  const strip = new Mesh(shape, material);
  strip.receiveShadow = true;
  return strip;
}

function createForest({ plants, sights }: TrailLayout): Mesh[] {
  const blocks = new Blocks();
  for (const { x, z, build } of sights) blocks.add(sightShape(build), { ...WHOLE, x, z });
  const standing = [...plants, ...sights.flatMap((sight) => sight.plants ?? [])];
  // Those nearest the camera first, so that what they hide is skipped quickly.
  for (const plant of standing.sort((a, b) => b.x + b.z - a.x - a.z)) {
    const { kind, x, z, height, radius, shade, choice, y } = plant;
    const tint = new Color(shade, shade, shade);
    blocks.add(plantShape(kind, choice), { x, z, width: radius, height, tint, y });
  }
  return blocks.build();
}
