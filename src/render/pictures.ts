import { Box3, Group, OrthographicCamera, Vector3, WebGLRenderer } from 'three';
import { dinosOf } from '../sim/eggs';
import { formsOf } from '../sim/forms';
import { towerStats } from '../sim/stats';
import type { TowerDef } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { DinoModel } from './dino';
import { createLight, free, GAME_CAMERA_OFFSET } from './stage';
import { themeLook } from './themes';
import { createTower } from './tower';

/** Width and height in pixels, enough to stay sharp on screens that pack them closely. */
const SIZE = 128;

/** Addresses of small pictures with nothing behind them, by the id of what they show. */
export interface Pictures {
  readonly towers: ReadonlyMap<string, string>;
  readonly dinos: ReadonlyMap<string, string>;
}

/** A picture that is still to be taken. */
interface Order {
  readonly key: string;
  readonly create: () => Group;
}

/**
 * Pictures of the towers, their upgrades and the dinos of levels, from their models and seen as in the
 * game. Each is taken once.
 */
export class Album {
  private readonly taken = new Map<string, string>();

  /** Those of a level. What is missing is taken now. */
  picturesOf(world: WorldView): Pictures {
    const missing = this.missing(world);
    if (missing.length > 0) {
      const studio = new Studio();
      for (const order of missing) this.take(studio, order);
      studio.close();
    }
    const find = (kind: Kind, ids: readonly string[]) =>
      new Map(ids.map((id) => [id, this.taken.get(keyOf(world, kind, id)) ?? '']));
    return {
      towers: find(
        'tower',
        formsIn(world).map(({ id }) => id),
      ),
      dinos: find('dino', dinosIn(world)),
    };
  }

  /** Takes those of a level one by one while nothing else happens, so that the level opens sooner. */
  async prepare(world: WorldView): Promise<void> {
    if (this.missing(world).length === 0) return;
    const studio = new Studio();
    // The first picture waits for the graphics card to learn how to draw it. This does not stop the page.
    for (const { create } of this.missing(world)) await studio.learn(create());
    for (;;) {
      await quietMoment();
      // The level may have been opened in the meantime, which took them all.
      const next = this.missing(world)[0];
      if (!next) break;
      this.take(studio, next);
    }
    studio.close();
  }

  private take(studio: Studio, { key, create }: Order): void {
    this.taken.set(key, studio.photograph(create()));
  }

  private missing(world: WorldView): Order[] {
    const { dinos } = themeLook(world.level.theme);
    return [
      ...formsIn(world).map((def) => ({
        key: keyOf(world, 'tower', def.id),
        create: () => createTower(def.id, towerStats(world, { def, tile: null })).model,
      })),
      ...dinosIn(world).map((id) => ({
        key: keyOf(world, 'dino', id),
        create: () => new DinoModel(id, dinos[id]).model,
      })),
    ].filter(({ key }) => !this.taken.has(key));
  }
}

type Kind = 'tower' | 'dino';

/** Each theme has its own dinos. */
function keyOf({ level }: WorldView, kind: Kind, id: string): string {
  return `${level.theme} ${kind} ${id}`;
}

function formsIn({ level }: WorldView): TowerDef[] {
  return level.towers.flatMap(formsOf);
}

function dinosIn({ level }: WorldView): string[] {
  return [...new Set(dinosOf(level).map(({ id }) => id))];
}

/** Resolves when the page has time to spare. */
function quietMoment(): Promise<void> {
  return new Promise((resolve) => {
    // Safari does not have the first one.
    if (window.requestIdleCallback) window.requestIdleCallback(() => resolve(), { timeout: 500 });
    else setTimeout(resolve, 30);
  });
}

class Studio {
  private readonly renderer = new WebGLRenderer({ alpha: true, antialias: true });
  private readonly scene = createLight();
  private readonly camera = new OrthographicCamera();
  private readonly holder = new Group();

  constructor() {
    this.renderer.setSize(SIZE, SIZE, false);
    this.camera.position.copy(GAME_CAMERA_OFFSET);
    this.camera.lookAt(0, 0, 0);
    this.camera.near = -100;
    this.camera.far = 100;
    this.scene.add(this.holder);
  }

  /** Prepares the graphics card for a model, without waiting for it. */
  async learn(model: Group): Promise<void> {
    this.holder.clear();
    this.holder.add(model);
    await this.renderer.compileAsync(this.scene, this.camera);
  }

  /** Fills the picture with the model, and returns the address of the picture. */
  photograph(model: Group): string {
    this.holder.clear();
    this.holder.add(model);
    // Turned the way the camera sees it, its box is what the picture has to show.
    this.holder.quaternion.copy(this.camera.quaternion).invert();
    this.holder.updateMatrixWorld(true);
    const box = new Box3().setFromObject(this.holder, true);
    this.holder.quaternion.identity();
    const middle = box.getCenter(new Vector3());
    const { x, y } = box.getSize(new Vector3());
    const half = Math.max(x, y) / 2;
    this.camera.position.set(middle.x, middle.y, 0).applyQuaternion(this.camera.quaternion);
    this.camera.left = this.camera.bottom = -half;
    this.camera.right = this.camera.top = half;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL();
  }

  close(): void {
    // Dinos share their shapes with the game's view, which uploads them again.
    this.scene.traverse(free);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
