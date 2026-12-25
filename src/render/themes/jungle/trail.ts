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
import { Clouds, Flag, Smoke } from '../../placeMarks';
import type { UnlockStage } from '../../unlock';
import type { DirtRoad } from './dirtRoad';
import type { Area } from './jungleLayout';
import { createHome, createLandmark } from './landmarks';
import { addStrokes, groundColor } from './paintedGround';
import { createPainting, fill, layDown, toTexture } from './painting';
import { plantShape } from './plants';
import { layTrail, type RoadPiece, type TrailLayout } from './trailLayout';

/** The painted ground. Plants hide nearly everything further out. */
const AREA: Area = { left: -18, right: 18, top: -18, bottom: 18 };
const PIXELS_PER_TILE = 44;
/** Grass changes slowly, so fewer of its colours are worked out than of the road's. */
const SPOTS_PER_TILE = { grass: 12, road: 22 } as const;
/** From the middle of the road to the edge of the strip it is drawn on. */
const HALF_STRIP = 0.75;
const STRIP_PIECES = 80;
const FLAG_AT = new Vector3(1.55, 0, -0.55);
/** Landmarks stand a little back, so that the road passes in front of them. */
const LANDMARK_AT = new Vector3(-0.15, 0, -0.15);
/** Over the roof of a hut, from the middle of the village. */
const SMOKE_AT = new Vector3(-0.8, 1.1, -0.6);

/** The jungle's map of levels. */
export interface Trail {
  readonly model: Group;
  /** Shows how far the player is, in the order of the places. */
  show(states: readonly PlaceState[]): void;
  /** Shows a moment of a place being won, and of the place it opens, if any. Call after `show`. */
  unlock(won: number, opens: number | null, stage: UnlockStage): void;
  /** Moves flags, clouds and smoke to where they are after this many seconds. */
  move(seconds: number): void;
}

/** A road through the rainforest, with a clearing for each level. */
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

  const marks = layout.clearings.map((clearing, i) => {
    const [flag, clouds] = [new Flag(), new Clouds(i + 1)];
    const landmark = createLandmark(region.places[i]?.level.id ?? '');
    flag.model.position.copy(clearing).add(FLAG_AT);
    landmark.position.copy(clearing).add(LANDMARK_AT);
    clouds.model.position.copy(clearing);
    model.add(landmark, flag.model, clouds.model);
    return { landmark, flag, clouds };
  });
  const [home, smoke] = [createHome(), new Smoke()];
  home.position.copy(layout.home).add(LANDMARK_AT);
  smoke.model.position.copy(home.position).add(SMOKE_AT);
  model.add(home, smoke.model);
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
    },
    unlock: (won, opens, stage) => {
      marks[won]?.flag.raise(stage.flag);
      const next = opens === null ? undefined : marks[opens];
      if (opens === null || !next) return;
      showRoad(opens, stage.road);
      next.landmark.visible = stage.clouds > 0;
      next.clouds.part(stage.clouds);
    },
    move: (seconds) => {
      smoke.move(seconds);
      for (const { flag, clouds } of marks) {
        flag.wave(seconds);
        clouds.move(seconds);
      }
    },
  };
}

/** The grass, and the road on its own, so that parts of it can be left out. */
function paint({ road, wildness }: TrailLayout) {
  const nowhere: DirtRoad = { middle: () => 9, edge: () => 9 };
  const grass = createPainting(AREA, PIXELS_PER_TILE);
  if (grass) {
    fill(grass, AREA, SPOTS_PER_TILE.grass, (x, y) => [
      ...groundColor(nowhere, x, y, wildness(x, y)),
      255,
    ]);
    const blades = { perTile: 60, width: 0.03, seed: 170, wildAt: wildness };
    addStrokes(grass, AREA, nowhere, blades);
  }
  const dirt = createPainting(AREA, PIXELS_PER_TILE);
  if (dirt) {
    fill(dirt, AREA, SPOTS_PER_TILE.road, (x, y) => {
      if (road.middle(x, y) > HALF_STRIP) return [0, 0, 0, 0];
      return [...groundColor(road, x, y, 0.6), 255 * smooth(0.12, 0, road.edge(x, y))];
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

function createForest({ plants }: TrailLayout): Mesh[] {
  const blocks = new Blocks();
  // Those nearest the camera first, so that what they hide is skipped quickly.
  for (const plant of [...plants].sort((a, b) => b.x + b.z - a.x - a.z)) {
    const { kind, x, z, height, radius, shade, choice } = plant;
    const tint = new Color(shade, shade, shade);
    blocks.add(plantShape(kind, choice), { x, z, width: radius, height, tint });
  }
  return blocks.build();
}
