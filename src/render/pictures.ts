import { Box3, Group, OrthographicCamera, Vector3, WebGLRenderer } from 'three';
import { formsOf } from '../sim/forms';
import { towerStats } from '../sim/stats';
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

/** Takes pictures of the towers, their upgrades and the dinos of a level, from their models and seen as in the game. */
export function takePictures(world: WorldView): Pictures {
  const { theme, towers, waves } = world.level;
  const { dinos } = themeLook(theme);
  const studio = new Studio();
  const pictures = {
    towers: new Map(
      towers
        .flatMap(formsOf)
        .map((def) => [
          def.id,
          studio.photograph(createTower(def.id, towerStats(world, { def })).model),
        ]),
    ),
    dinos: new Map(
      [...new Set(waves.flat().map(({ enemy }) => enemy.id))].map((id) => [
        id,
        studio.photograph(new DinoModel(id, dinos[id]).model),
      ]),
    ),
  };
  studio.close();
  return pictures;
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
