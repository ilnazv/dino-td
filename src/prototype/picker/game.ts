import {
  Box3,
  Group,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  RingGeometry,
  type Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { createLight, GAME_CAMERA_OFFSET } from '../../render/stage';
import type { TowerModel } from '../../render/tower';
import type { GameView } from '../../render/view';
import { pointAt } from '../../sim/path';
import type { GameSession } from '../../sim/session';
import type { TowerDef } from '../../sim/types';
import type { Tower as BuiltTower, World } from '../../sim/world';
import type { WorldView } from '../../sim/worldView';
import { Battle, type Fighter, Foe } from '../battle';
import { towers } from '../upgrades';
import { type Build, freshBuild, rulesFor } from './facts';

/** What this page needs from inside the game's view. The real upgrades will not reach in like this. */
interface Inside {
  readonly scene: Scene;
  readonly camera: OrthographicCamera;
  readonly towers: Map<number, TowerModel>;
}

/** The fight around one upgraded tower: its own effects, but the dinos of the game. */
class Surroundings extends Battle {
  private readonly known = new Map<number, Foe>();

  constructor(
    private readonly fighter: Fighter,
    private readonly tile: { readonly x: number; readonly y: number },
  ) {
    super([fighter], [], 0);
  }

  /** The dinos within reach that are furthest along. The one below would only look along a straight road. */
  override inRange(range: number, from = { x: 0, y: 0 }): Foe[] {
    return this.foes.filter((f) => Math.hypot(f.x - from.x, f.lane - from.y) <= range);
  }

  follow(world: WorldView, seconds: number): void {
    const there = [...world.enemies].sort((a, b) => b.distance - a.distance);
    this.foes = there
      .filter(({ distance }) => distance > 0)
      .map(({ id, def, distance }) => {
        // Without its model, as the game draws it.
        const foe: Foe = this.known.get(id) ?? Object.create(Foe.prototype);
        this.known.set(id, foe);
        const at = pointAt(world.level.map.path, distance);
        // The game does the harm, so nothing that is done to this one counts.
        return Object.assign(foe, {
          def,
          x: at.x - this.tile.x,
          lane: at.y - this.tile.y,
          health: 1e9,
          armorLeft: 1,
          poison: null,
        });
      });
    this.fighter.update(this, seconds);
    this.effects.update(seconds);
    for (const motes of [this.fire, this.fumes, this.magic]) motes.update(seconds);
  }
}

/** Buys upgrades in a running game, and shows them. */
export class UpgradeStage {
  private readonly builds = new Map<number, Build>();
  private readonly fights = new Map<number, Surroundings>();
  private readonly inside: Inside;
  private readonly ring = new Mesh(
    new RingGeometry(0.975, 1, 72),
    new MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.95, depthWrite: false }),
  );

  constructor(
    view: GameView,
    private readonly session: () => GameSession,
  ) {
    this.inside = view as unknown as Inside;
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.visible = false;
    this.inside.scene.add(this.ring);
  }

  private get world(): World {
    return this.session().world as World;
  }

  buildOf(tower: { readonly id: number; readonly def: TowerDef }): Build {
    return this.builds.get(tower.id) ?? freshBuild(tower.def);
  }

  /** Whether this tower shows its own shots, so the game must not. */
  drawsShots(id: number): boolean {
    return this.fights.has(id);
  }

  upgrade(id: number, build: Build, price: number): void {
    const tower = this.world.towers.find((each) => each.id === id);
    if (!tower) return;
    this.world.money -= price;
    this.builds.set(id, build);
    (tower as { def: TowerDef } & Omit<BuiltTower, 'def'>).def = rulesFor(build);
    const fighter = build.branch?.levels[build.level === 2 ? 0 : 1].create();
    if (!fighter) return;
    const fight = new Surroundings(fighter, tower.tile);
    this.fights.set(id, fight);
    fight.model.position.set(tower.tile.x, 0, tower.tile.y);
    const old = this.inside.towers.get(id);
    if (old) this.inside.scene.remove(old.model);
    this.inside.scene.add(fight.model);
    this.inside.towers.set(id, {
      model: fight.model,
      update: (_heading, seconds) => fight.follow(this.world, seconds),
      fire: () => {},
    });
  }

  clear(): void {
    this.builds.clear();
    this.fights.clear();
  }

  /** Shows how far a tower would reach. */
  showReach(tile: { readonly x: number; readonly y: number } | null, range: number): void {
    this.ring.visible = tile !== null;
    if (!tile) return;
    this.ring.position.set(tile.x, 0.05, tile.y);
    this.ring.scale.setScalar(range);
  }

  /** Where the middle of a tower is on the page. */
  onPage({ x, y }: { readonly x: number; readonly y: number }): { x: number; y: number } {
    const { camera } = this.inside;
    const at = new Vector3(x, 0.45, y).project(camera);
    return { x: ((at.x + 1) / 2) * innerWidth, y: ((1 - at.y) / 2) * innerHeight };
  }

  /** How many pixels a tile is wide on the page. */
  get tileSize(): number {
    const { top, bottom, zoom } = this.inside.camera;
    return (innerHeight * zoom) / (top - bottom);
  }
}

/** Pictures of all upgrades, by name, taken like those of the towers. */
export function takeUpgradePictures(): ReadonlyMap<string, string> {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(192, 192, false);
  const scene = createLight();
  const camera = new OrthographicCamera(-1, 1, 1, -1, -100, 100);
  camera.position.copy(GAME_CAMERA_OFFSET);
  camera.lookAt(0, 0, 0);
  const holder = new Group();
  scene.add(holder);
  const nobody = new Battle([], [], 0);
  const pictures = new Map<string, string>();
  for (const { create, name } of towers.flatMap((t) => t.branches.flatMap((b) => b.levels))) {
    const fighter = create();
    fighter.update(nobody, 1 / 60);
    holder.clear();
    holder.add(fighter.model);
    holder.quaternion.copy(camera.quaternion).invert();
    holder.updateMatrixWorld(true);
    const box = new Box3().setFromObject(holder, true);
    holder.quaternion.identity();
    const middle = box.getCenter(new Vector3());
    const { x, y } = box.getSize(new Vector3());
    const half = Math.max(x, y) / 2;
    camera.position.set(middle.x, middle.y, 0).applyQuaternion(camera.quaternion);
    camera.left = camera.bottom = -half;
    camera.right = camera.top = half;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    pictures.set(name, renderer.domElement.toDataURL());
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return pictures;
}
