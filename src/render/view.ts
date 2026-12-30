import {
  type BufferGeometry,
  CircleGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  OrthographicCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  RingGeometry,
  type Scene,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { coldAt, warmPlaces, warmthOn } from '../sim/cold';
import { findTarget } from '../sim/combat';
import { isOnOpenBed, openBedAt } from '../sim/eruptions';
import type { GameEvent } from '../sim/events';
import { isFlooded } from '../sim/flood';
import type { Planned } from '../sim/light';
import { obstacleAt, wavesToClear } from '../sim/obstacles';
import { tileKey } from '../sim/path';
import { placeOf } from '../sim/shortcut';
import { towerStats } from '../sim/stats';
import { STEP_SECONDS } from '../sim/time';
import type { LevelDef, MapDef, PlacedObstacle, Vec2 } from '../sim/types';
import { canBuild, isFree, type Shot, towerAt, workLeft } from '../sim/world';
import type { ObstacleView, TowerView, WorldView } from '../sim/worldView';
import { Blast } from './blast';
import { Blizzard } from './blizzard';
import { IceSpikes } from './claws';
import { Darkness } from './darkness';
import { Blow, Dazed } from './dazed';
import { Burst, clearingChips, DustCloud, Effects } from './effects';
import { FALL_SECONDS } from './fallingSlab';
import { Frightened } from './fright';
import { Geysers } from './geysers';
import { createGrid, type Grid } from './grid';
import { Herd } from './herd';
import { IceBlock, IceBreath } from './ice';
import { LavaBeds } from './lavaBeds';
import { createLedges, createUsualRange, groundHeight, ledgeUnder } from './ledges';
import { MudCover, Spittle } from './mud';
import { Mushrooms } from './mushrooms';
import { Piles } from './piles';
import { Ring } from './puffs';
import type { PagePoint, Pointing, Renderer } from './renderer';
import { createSoftGround } from './softGround';
import { createStage, free, GAME_CAMERA_OFFSET, resizeRenderer, viewHeight } from './stage';
import { Swarms } from './swarms';
import { themeLook } from './themes';
import type { ClearingCrew, DrawnObstacle, Ground, RoadEnd, Theme } from './themes/look';
import { createTower, Shots, type TowerModel } from './tower';
import { headingTo } from './towers/look';
import { TrackArrows } from './trackArrows';

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 3;

/** Towers turn towards dinos this many tiles outside their range, to face them in time. */
const LOOK_AHEAD = 1.5;
/** How far towers in the water sink in, in tiles. */
const SOAKED_DEPTH = 0.14;

/** How far the dust flies in which a tower changes into its upgrade, in tiles. */
const UPGRADE_DUST = 0.5;

/** The same where an object was cleared. */
const CLEARED_DUST = 0.8;

/** How many times an object gets smaller in each wave of work. */
const STEPS_PER_WAVE = 4;

const HOVER_COLOR = 0xffffff;
const ALLOWED_COLOR = 0x4ade80;
const BLOCKED_COLOR = 0xef4444;
const tileShape = new PlaneGeometry(0.94, 0.94);

/** Draws a world with Three.js. Grid x maps to scene x, grid y to scene z; ground is y = 0. */
export class GameView implements Renderer {
  private readonly renderer: WebGLRenderer;
  private readonly scene: Scene;
  private readonly camera = new OrthographicCamera();
  private readonly cameraTarget: Vector3;
  private readonly raycaster = new Raycaster();
  private readonly ground = new Plane(new Vector3(0, 1, 0), 0);
  private readonly hoverMarker = createMarker(tileShape, HOVER_COLOR, 0.35);
  private readonly selectionMarker = createMarker(tileShape, 0xffd65c, 0.75);
  private readonly rangeMarker = createMarker(new CircleGeometry(1, 48), HOVER_COLOR, 0.25);
  /** How far the selected tower would reach with an upgrade. */
  private readonly reachMarker = createMarker(new RingGeometry(0.975, 1, 72), 0xffd84a, 0.95);
  /** How far a picked tower would reach if it did not stand on a rock. */
  private readonly usualMarker = createUsualRange();
  private readonly ledges: readonly Mesh[];
  private readonly geysers: Geysers;
  private readonly blizzard: Blizzard;
  private readonly mapGround: Ground;
  private grid: Grid;
  private readonly towers = new Map<number, TowerModel>();
  /** What each tower on screen is drawn as, by its id. An upgrade changes it. */
  private readonly forms = new Map<number, string>();
  /** The objects on screen, by their ids in the world. */
  private readonly obstacles = new Map<number, Object3D>();
  /** The share of each object that is drawn, by its id. */
  private readonly drawnShares = new Map<number, number>();
  private readonly look: Theme;
  private readonly effects = new Effects();
  /** Seconds until what a dino has just lost lands on its tile, by the id of the object. */
  private readonly falling = new Map<number, number>();
  /** What sticks to towers, by the id of the tower. */
  private readonly mud = new Map<number, MudCover>();
  /** What shows that a blow or a roar has stopped a tower, by the id of the tower. */
  private readonly dazed = new Map<number, Dazed | Frightened>();
  /** The warm places when the grid was made, as text. */
  private gridWarmth = '';
  /** The ice around towers that are frozen, by the id of the tower. */
  private readonly ice = new Map<number, IceBlock>();
  /** How far the river was over its banks when the grid was made. */
  private gridFlood = 0;
  /** The latest wave when it was made, which decides on which lava beds a tower can stand. */
  private gridWave = 0;
  private readonly lavaBeds: LavaBeds;
  private readonly trackArrows: TrackArrows;
  /** Seconds since the last rings around a tower in the water. */
  private sinceRings = 0;
  private readonly shots = new Shots();
  private readonly herd: Herd;
  private readonly swarms = new Swarms();
  private readonly piles: Piles;
  private readonly darkness: Darkness | null;
  private readonly mushrooms: Mushrooms;
  private readonly roadEnd: RoadEnd;
  private readonly crew: ClearingCrew;
  private readonly canvas = document.createElement('canvas');
  private readonly resizing = new ResizeObserver(() => this.resize());
  private readonly map: MapDef;

  constructor(host: HTMLElement, { map, theme }: LevelDef) {
    this.map = map;
    const look = themeLook(theme);
    this.look = look;
    // Sized here, so that the canvas fills its host on any page.
    this.canvas.style.cssText = 'display: block; width: 100%; height: 100%';
    host.append(this.canvas);
    this.mapGround = look.createGround(map);
    const { renderer, scene, centre } = createStage(this.canvas, map, this.mapGround.model);
    this.renderer = renderer;
    this.scene = scene;
    this.cameraTarget = centre.clone();
    this.camera.near = 0.1;
    this.camera.far = 100;

    this.scene.background = look.background;
    this.grid = createGrid(map);
    this.scene.add(
      look.createScenery(map),
      this.grid,
      this.hoverMarker,
      this.selectionMarker,
      this.rangeMarker,
      this.reachMarker,
      this.usualMarker,
    );
    this.lavaBeds = new LavaBeds(map);
    this.trackArrows = new TrackArrows(map);
    this.scene.add(this.lavaBeds.model, this.trackArrows.model);
    this.ledges = createLedges(map, look.ledgeTops);
    for (const ledge of this.ledges) this.scene.add(ledge);
    this.geysers = new Geysers(map, this.effects);
    this.blizzard = new Blizzard(map);
    this.scene.add(this.geysers.model, this.blizzard.model);
    this.coverGround([]);
    this.placeCamera();
    this.roadEnd = look.createRoadEnd(map, this.effects);
    this.herd = new Herd(
      map.path,
      this.effects,
      this.camera.quaternion,
      this.roadEnd,
      look.dinos,
      map,
    );
    this.crew = look.createCrew(map, this.effects);
    this.scene.add(this.crew.model, this.roadEnd.model, this.effects.model, this.swarms.model);
    this.scene.add(this.shots.model);
    this.piles = new Piles(map.path, this.effects);
    this.darkness = map.dark ? new Darkness(map, map.dark) : null;
    if (this.darkness) this.scene.add(this.darkness.model);
    this.mushrooms = new Mushrooms(map);
    for (const model of this.mushrooms.models) this.scene.add(model);
    this.scene.add(this.herd.model, this.herd.fumes.model, this.herd.bones.model, this.piles.model);
    this.scene.add(this.herd.earth.model);
    if (map.softGround) this.scene.add(createSoftGround(map));
    this.resize();
    this.resizing.observe(this.canvas);
  }

  pan(right: number, up: number): void {
    // The camera looks along (-1, -1), so screen right is (1, -1) on the ground.
    this.moveCamera((right - up) * Math.SQRT1_2, -(right + up) * Math.SQRT1_2);
  }

  drag(from: PagePoint, to: PagePoint): void {
    const start = this.groundAt(from.clientX, from.clientY);
    const end = this.groundAt(to.clientX, to.clientY);
    if (start && end) this.moveCamera(start.x - end.x, start.z - end.z);
  }

  zoomBy(factor: number): void {
    this.camera.zoom = MathUtils.clamp(this.camera.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    this.camera.updateProjectionMatrix();
  }

  tileAt(clientX: number, clientY: number): Vec2 | null {
    const hit = this.groundAt(clientX, clientY);
    const ledge = ledgeUnder(this.ledges, this.raycaster);
    if (ledge) return ledge;
    if (!hit) return null;
    const x = Math.round(hit.x);
    const y = Math.round(hit.z);
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return null;
    // Adding 0 turns -0 into 0.
    return { x: x + 0, y: y + 0 };
  }

  towerOrTileAt(clientX: number, clientY: number): Vec2 | null {
    this.aimRaycaster(clientX, clientY);
    const models = [
      ...[...this.towers.values()].map(({ model }) => model),
      ...this.obstacles.values(),
      ...this.ledges,
      ...this.mushrooms.models,
    ];
    let part = this.raycaster.intersectObjects(models)[0]?.object;
    while (part?.parent && part.parent !== this.scene) part = part.parent;
    // The middle of a large object can lie between tiles.
    if (part) return { x: Math.floor(part.position.x), y: Math.floor(part.position.z) };
    return this.tileAt(clientX, clientY);
  }

  reset(): void {
    this.herd.clear();
    this.lavaBeds.reset();
    this.piles.clear();
    this.geysers.clear();
    this.swarms.clear();
    this.roadEnd.reset();
    this.crew.reset();
    for (const [id, { model }] of this.towers) {
      this.scene.remove(model);
      this.uncover(id);
      this.wake(id);
      this.melt(id);
    }
    this.towers.clear();
    this.coverGround([]);
    for (const model of this.obstacles.values()) {
      this.scene.remove(model);
      freeShapes(model);
    }
    this.obstacles.clear();
    this.falling.clear();
    this.drawnShares.clear();
    this.effects.clear();
    this.shots.clear();
  }

  dispose(): void {
    this.resizing.disconnect();
    // Some shapes and materials are shared with later views, which upload them again.
    this.scene.traverse(free);
    // Also frees the shapes and textures of what has already left the scene.
    this.renderer.dispose();
    // Browsers allow only a few drawing contexts at once, so give this one back now.
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }

  render(
    world: WorldView,
    blend: number,
    elapsed: number,
    pointing: Pointing,
    events: readonly GameEvent[],
  ): void {
    // Nothing in the world moves between waves, but towers and effects finish what they were doing.
    const seconds = world.paused ? 0 : elapsed;
    this.mapGround.update(seconds, world.flood);
    this.dropSlabs(events);
    this.lavaBeds.update(world, seconds);
    this.updateObstacles(world);
    this.landSlabs(seconds);
    this.crew.update(seconds, world, this.drawnFor(world.crew?.obstacle));
    this.updateMarkers(world, pointing);
    // They move while the game is paused too, as they only explain.
    this.trackArrows.update(world, openBedAt(world, pointing.hovered), elapsed);
    this.updateTowers(world, seconds);
    this.lightUp(world, seconds, pointing);
    this.mushrooms.update(world, seconds);
    this.herd.update(world, blend, seconds);
    this.piles.update(world);
    this.geysers.update(world, seconds, events);
    this.blizzard.update(world, seconds);
    this.swarms.update(world, seconds);
    this.effects.update(seconds);
    this.shots.update(seconds);
    this.roadEnd.update(seconds, this.herd.nearestToEnd());
    this.launchShots(world, blend, events);
    this.strikeShields(world, events);
    this.spitMud(world, events);
    this.showBlows(world, events);
    this.showBursts(events);
    this.breatheIce(world, events);
    this.renderer.render(this.scene, this.camera);
  }

  pageAt(spot: Vec2): PagePoint {
    const { x, y } = spot;
    const bounds = this.canvas.getBoundingClientRect();
    const shown = new Vector3(x, groundHeight(this.map, spot), y).project(this.camera);
    return {
      clientX: bounds.left + ((shown.x + 1) / 2) * bounds.width,
      clientY: bounds.top + ((1 - shown.y) / 2) * bounds.height,
    };
  }

  /** The point on the ground under a point of the page, also off the map. */
  private groundAt(clientX: number, clientY: number): Vector3 | null {
    this.aimRaycaster(clientX, clientY);
    return this.raycaster.ray.intersectPlane(this.ground, new Vector3());
  }

  private aimRaycaster(clientX: number, clientY: number): void {
    const bounds = this.canvas.getBoundingClientRect();
    const pointer = new Vector2(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((clientY - bounds.top) / bounds.height) * 2,
    );
    this.raycaster.setFromCamera(pointer, this.camera);
  }

  private updateMarkers(world: WorldView, { hovered, selected, picked, upgrade }: Pointing): void {
    this.grid.visible = picked !== null && selected === null;
    const obstacle = hovered && obstacleAt(world, hovered);
    // A tower needs one tile, but pointing at an object means all of it.
    this.markTile(world, this.hoverMarker, hovered, picked === null);
    // The colour of the hovered tile says whether the tower can go there, so nothing lies over it.
    this.markTile(world, this.selectionMarker, picked ? null : selected, true);
    // Red must show even where an object covers the ground.
    this.hoverMarker.material.depthTest = !(picked && obstacle);
    const tower = selected && towerAt(world, selected);
    placeMarker(this.rangeMarker, picked ? hovered : (tower?.tile ?? null));
    const onLedge = picked && hovered && groundHeight(this.map, hovered) > 0;
    placeMarker(this.usualMarker, onLedge ? hovered : null);
    if (tower) this.rangeMarker.scale.setScalar(towerStats(world, tower).range);
    placeMarker(this.reachMarker, (upgrade && tower?.tile) ?? null);
    if (upgrade && tower) {
      const { range } = towerStats(world, { def: upgrade, tile: tower.tile });
      this.reachMarker.scale.setScalar(range);
    }
    let color = HOVER_COLOR;
    if (picked && hovered) {
      color = canBuild(world, picked.id, hovered) ? ALLOWED_COLOR : BLOCKED_COLOR;
      this.rangeMarker.scale.setScalar(towerStats(world, { def: picked, tile: hovered }).range);
      this.usualMarker.scale.setScalar(towerStats(world, { def: picked, tile: null }).range);
    }
    this.hoverMarker.material.color.set(color);
    this.hoverMarker.material.opacity = picked ? 0.7 : 0.35;
    this.rangeMarker.material.color.set(color);
  }

  /** On a dark map, shows the light of a tower about to be built, and where on the road it or the selected one works. */
  private lightUp(world: WorldView, seconds: number, pointing: Pointing): void {
    if (!this.darkness) return;
    const { hovered, selected, picked, upgrade } = pointing;
    const tower = (selected && towerAt(world, selected)) ?? null;
    let planned: Planned | null = null;
    if (picked && hovered && isFree(world, hovered)) planned = { def: picked, tile: hovered };
    else if (tower && upgrade) planned = { def: upgrade, tile: tower.tile };
    this.darkness.update(
      world,
      seconds,
      planned,
      planned ?? (picked ? null : tower),
      picked ? null : hovered,
    );
  }

  private markTile(world: WorldView, marker: Mesh, tile: Vec2 | null, whole: boolean): void {
    const obstacle = whole && tile ? obstacleAt(world, tile) : undefined;
    const { x, y, width, depth } = obstacle
      ? areaOf(obstacle)
      : { x: tile?.x ?? 0, y: tile?.y ?? 0, width: 1, depth: 1 };
    placeMarker(marker, tile && { x, y }, tile ? groundHeight(this.map, tile) : 0);
    marker.scale.set(width, depth, 1);
  }

  /** How much of an object to draw, in steps and never nothing while it still blocks building. */
  private shareToDraw(world: WorldView, obstacle: ObstacleView): number {
    const steps = Math.max(1, Math.ceil(workLeft(world, obstacle) * STEPS_PER_WAVE));
    const share = steps / (wavesToClear(obstacle.def) * STEPS_PER_WAVE);
    // Another wave brings new dinos, but what the crew has taken away does not grow back.
    const drawn = world.crew?.obstacle === obstacle.id ? this.drawnShares.get(obstacle.id) : 1;
    return Math.min(share, drawn ?? 1);
  }

  private drawnFor(id: number | undefined): DrawnObstacle | null {
    if (id === undefined) return null;
    const model = this.obstacles.get(id);
    return model ? { model, share: this.drawnShares.get(id) ?? 1 } : null;
  }

  /** Puts up the objects of a new game, and takes away what was cleared of them. */
  private updateObstacles(world: WorldView): void {
    const { obstacles } = world;
    const standing = new Map(obstacles.map((obstacle) => [obstacle.id, obstacle]));
    let changed = false;
    for (const [id, obstacle] of standing) {
      const old = this.obstacles.get(id);
      const share = this.shareToDraw(world, obstacle);
      if (old && share === this.drawnShares.get(id)) continue;
      const model = this.look.createObstacle(obstacle.def, share);
      const { x, y } = areaOf(obstacle);
      model.position.set(x, 0, y);
      this.obstacles.set(id, model);
      this.drawnShares.set(id, share);
      this.scene.add(model);
      if (old) {
        this.scene.remove(old);
        freeShapes(old);
        this.effects.add(new Burst(new Vector3(x, 0.3, y), clearingChips));
      } else changed = true;
    }
    for (const [id, model] of this.obstacles) {
      if (standing.has(id)) continue;
      this.scene.remove(model);
      freeShapes(model);
      this.obstacles.delete(id);
      this.drawnShares.delete(id);
      this.effects.add(new DustCloud(model.position.clone(), CLEARED_DUST));
      changed = true;
    }
    const places = warmPlaces(world);
    const warmth = places.map(tileKey).join(' ');
    if (warmth !== this.gridWarmth) {
      this.gridWarmth = warmth;
      this.mapGround.warm(places);
      changed = true;
    }
    if (this.map.lavaBeds && world.wave !== this.gridWave) changed = true;
    if (!changed && world.flood === this.gridFlood) return;
    this.gridFlood = world.flood;
    this.gridWave = world.wave;
    // The outlined tiles are those that a tower can stand on.
    this.scene.remove(this.grid);
    this.grid.geometry.dispose();
    this.grid.material.dispose();
    this.grid.dispose();
    this.grid = createGrid(
      this.map,
      obstacles,
      world.flood,
      (tile) => isOnOpenBed(world, tile),
      (tile) => coldAt(world, tile) === null,
      warmthOn(world),
    );
    this.scene.add(this.grid);
  }

  private updateTowers(world: WorldView, seconds: number): void {
    const standing = new Set<number>();
    let changed = false;
    for (const tower of world.towers) {
      const { id, def, tile } = tower;
      const height = groundHeight(this.map, tile);
      standing.add(id);
      let drawn = this.towers.get(id);
      if (!drawn || this.forms.get(id) !== def.id) {
        if (drawn) {
          this.scene.remove(drawn.model);
          this.effects.add(new DustCloud(new Vector3(tile.x, height, tile.y), UPGRADE_DUST));
        }
        this.forms.set(id, def.id);
        drawn = createTower(def.id, { ...towerStats(world, { def, tile }), height });
        drawn.model.position.set(tile.x, height, tile.y);
        this.towers.set(id, drawn);
        this.scene.add(drawn.model);
        changed = true;
      }
      const target = findTarget(world, tower);
      // Without one, it turns to a dino that is about to come in range.
      const next = target ?? findTarget(world, tower, towerStats(world, tower).range + LOOK_AHEAD);
      const heading = next && headingTo(tile, placeOf(world, next));
      // Nothing on a tower moves while it is stopped.
      drawn.update(heading, tower.stopped ? 0 : seconds, target !== null);
      this.soak(world, tower, drawn.model, seconds);
      this.cover(world, tower, seconds);
      this.daze(tower, drawn, seconds);
      this.encase(tower, seconds);
    }
    for (const [id, tower] of this.towers) {
      if (standing.has(id)) continue;
      this.scene.remove(tower.model);
      this.towers.delete(id);
      this.forms.delete(id);
      this.uncover(id);
      this.wake(id);
      this.melt(id);
      changed = true;
    }
    if (changed) this.coverGround(world.towers.map(({ tile }) => tile));
  }

  /** Clears small things off the ground under towers on these tiles, under rocks and in lava beds. */
  private coverGround(tiles: readonly Vec2[]): void {
    const { ledges, lavaBeds = [] } = this.map;
    const always = [ledges, ...lavaBeds].flatMap((each) => each?.tiles ?? []);
    this.mapGround.cover([...tiles, ...always]);
  }

  /** Lets a tower that stands in the water sink in a little, with rings around it, and rise again once it is dry. */
  private soak(world: WorldView, tower: TowerView, model: Object3D, seconds: number): void {
    const wet = isFlooded(world, tower);
    const dry = groundHeight(this.map, tower.tile);
    if (!wet && model.position.y === dry) return;
    const goal = wet ? dry - SOAKED_DEPTH : dry;
    const before = model.position.y;
    const step = seconds * SOAKED_DEPTH;
    model.position.y = wet ? Math.max(goal, before - step) : Math.min(goal, before + step);
    this.sinceRings += seconds;
    if (!wet || this.sinceRings < 1.1 / world.towers.length) return;
    this.sinceRings = 0;
    const { x, z } = model.position;
    this.effects.add(new Ring(new Vector3(x, 0.02, z), 0.62, 1.1, 0xe6faf6));
  }

  /** Shows the mud on a tower, and how far the tower still sees. */
  private cover(world: WorldView, tower: TowerView, seconds: number): void {
    const { id, mud, tile } = tower;
    if (!mud) {
      this.uncover(id);
      return;
    }
    let cover = this.mud.get(id);
    if (!cover) {
      cover = new MudCover(tile, groundHeight(this.map, tile));
      this.mud.set(id, cover);
      this.scene.add(cover.model);
    }
    cover.update(seconds, towerStats(world, tower).range, mud.stepsLeft * STEP_SECONDS);
  }

  private uncover(id: number): void {
    const cover = this.mud.get(id);
    if (cover) this.scene.remove(cover.model);
    this.mud.delete(id);
  }

  /** Lets a tower that a blow has stopped lean, with stars over it, and people duck whom a roar has frightened. */
  private daze({ id, stopped, tile }: TowerView, tower: TowerModel, seconds: number): void {
    // Ice shows in its own way.
    const Stopped = stopped && { blow: Dazed, fright: Frightened, ice: undefined }[stopped.by];
    let dazed = this.dazed.get(id);
    if (dazed && !(Stopped && dazed instanceof Stopped)) {
      this.wake(id);
      dazed = undefined;
    }
    if (!Stopped) return;
    if (!dazed) {
      dazed = new Stopped(tile, groundHeight(this.map, tile));
      this.dazed.set(id, dazed);
      this.scene.add(dazed.model);
    }
    const left = stopped.stepsLeft * STEP_SECONDS;
    if (dazed instanceof Dazed) dazed.update(seconds, tower.model, left);
    else dazed.update(seconds, tower, left);
  }

  private wake(id: number): void {
    const dazed = this.dazed.get(id);
    if (!dazed) return;
    this.scene.remove(dazed.model);
    this.dazed.delete(id);
    const tower = this.towers.get(id);
    if (!tower) return;
    tower.model.rotation.z = 0;
    tower.duck?.(0);
  }

  /** Lets slabs of cliff fly from the back of a dino to where they block a tile. */
  private dropSlabs(events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type !== 'slabFell') continue;
      const { enemy, obstacle } = event;
      this.herd.expectSlab(enemy.id, obstacle?.tile ?? null);
      if (obstacle) this.falling.set(obstacle.id, FALL_SECONDS);
    }
  }

  /** Shows what is left of a slab only once it has landed. */
  private landSlabs(seconds: number): void {
    for (const [id, left] of this.falling) {
      const landed = left <= seconds;
      const model = this.obstacles.get(id);
      if (model) model.visible = landed;
      if (landed) this.falling.delete(id);
      else this.falling.set(id, left - seconds);
    }
  }

  private showBursts(events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type !== 'dinoBurst') continue;
      this.effects.add(new Blast(event.at, event.enemy.def.bursts?.radius ?? 0));
    }
  }

  private showBlows(world: WorldView, events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type !== 'towerClubbed') continue;
      const tower = world.towers.find(({ id }) => id === event.tower.id);
      if (tower) this.effects.add(new Blow(tower.tile, groundHeight(this.map, tower.tile)));
    }
  }

  /** Shows what is thrown straight breaking on the shields of dinos that guard others. */
  private strikeShields(world: WorldView, events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type !== 'dinoHit') continue;
      if (towerStats(world, { def: event.tower.def, tile: null }).attack.kind !== 'direct')
        continue;
      this.herd.strikeShield(event.enemy.id);
    }
  }

  /** Shows the ice around a tower that is frozen, which breaks when it is free again. */
  private encase({ id, stopped, tile }: TowerView, seconds: number): void {
    let ice = this.ice.get(id);
    if (stopped?.by !== 'ice') {
      if (ice) this.effects.add(ice.breaks());
      this.melt(id);
      return;
    }
    if (!ice) {
      ice = new IceBlock(tile);
      this.ice.set(id, ice);
      this.scene.add(ice.model);
    }
    const chips = ice.chip(stopped.clicks ?? 0);
    if (chips) this.effects.add(chips);
    ice.update(seconds, stopped.stepsLeft * STEP_SECONDS);
  }

  private melt(id: number): void {
    const ice = this.ice.get(id);
    if (ice) this.scene.remove(ice.model);
    this.ice.delete(id);
  }

  /** Lets icy breath stream from the mouths of dinos to the towers they freeze, and spikes run there. */
  private breatheIce(world: WorldView, events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type === 'spikesSent')
        this.effects.add(new IceSpikes(event.from, event.to, event.seconds));
      if (event.type !== 'towerFrozen' || !event.enemy.def.freezes) continue;
      const from = this.herd.mouthOf(event.enemy.id);
      const tower = world.towers.find(({ id }) => id === event.tower.id);
      if (from && tower) this.effects.add(new IceBreath(from, tower.tile));
    }
  }

  /** Lets new mud fly from the mouths of dinos to towers. */
  private spitMud(world: WorldView, events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type !== 'mudSpat') continue;
      const from = this.herd.mouthOf(event.enemy.id);
      const tower = world.towers.find(({ id }) => id === event.tower.id);
      if (from && tower)
        this.effects.add(new Spittle(from, tower.tile, groundHeight(this.map, tower.tile)));
    }
  }

  /** Shows towers attacking, and sends their new shots on their way. */
  private launchShots(world: WorldView, blend: number, events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type !== 'shotFired') continue;
      const { def, towerId, thrower, from, to, targetId, splashRadius, line } = event.shot;
      // A tower sold since it fired has no model any more.
      this.towers.get(towerId)?.fire(headingTo(from, to), thrower);
      this.shots.launch(def.id, {
        thrower,
        from: { ...from, height: groundHeight(this.map, from) },
        to,
        duration: secondsToLand(world, event.shot, blend),
        splashRadius: splashRadius ?? 0,
        lineLength: line?.length ?? 0,
        follow: () => this.herd.positionOf(targetId),
      });
    }
  }

  /** Moves the camera along the ground, but never past the edge of the map. */
  private moveCamera(x: number, z: number): void {
    const { cameraTarget, map } = this;
    cameraTarget.x = MathUtils.clamp(cameraTarget.x + x, 0, map.width - 1);
    cameraTarget.z = MathUtils.clamp(cameraTarget.z + z, 0, map.height - 1);
    this.placeCamera();
  }

  private placeCamera(): void {
    this.camera.position.copy(this.cameraTarget).add(GAME_CAMERA_OFFSET);
    this.camera.lookAt(this.cameraTarget);
    this.camera.updateMatrixWorld();
  }

  private resize(): void {
    const aspect = resizeRenderer(this.renderer, this.canvas);
    if (aspect === null) return;
    const halfHeight = viewHeight(this.map, aspect) / 2;
    const halfWidth = halfHeight * aspect;
    this.camera.left = -halfWidth;
    this.camera.right = halfWidth;
    this.camera.top = halfHeight;
    this.camera.bottom = -halfHeight;
    this.camera.updateProjectionMatrix();
  }
}

/**
 * Seconds from the moment being drawn until a new shot lands. A frame comes part of a step after the
 * latest one, and may cover several, so a shot drawn for its whole flight would arrive after its hit.
 */
function secondsToLand(world: WorldView, { id, duration }: Shot, blend: number): number {
  // One that has already left the world has landed.
  const age = world.shots.find((shot) => shot.id === id)?.age ?? duration;
  // Never nothing, so that it is still seen.
  return Math.max(1, duration - age - blend) * STEP_SECONDS;
}

/** The middle and size of the tiles an object stands on. */
function areaOf({ def: { width, depth }, tile }: PlacedObstacle) {
  return { x: tile.x + (width - 1) / 2, y: tile.y + (depth - 1) / 2, width, depth };
}

/** Frees the shapes of something that is not drawn any more. Its materials may be in use elsewhere. */
function freeShapes(object: Object3D): void {
  object.traverse((part) => {
    if (part instanceof Mesh) part.geometry.dispose();
  });
}

type Marker = Mesh<BufferGeometry, MeshBasicMaterial>;

function createMarker(shape: BufferGeometry, color: number, opacity: number): Marker {
  const marker = new Mesh(
    shape,
    new MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  return marker;
}

function placeMarker(marker: Mesh, tile: Vec2 | null, height = 0): void {
  marker.visible = tile !== null;
  if (tile) marker.position.set(tile.x, height + 0.02, tile.y);
}
