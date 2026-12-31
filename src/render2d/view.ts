import type { PagePoint, Pointing, Renderer } from '../render/renderer';
import { isInAir } from '../sim/air';
import { coldAt, warmthAt } from '../sim/cold';
import { isDiving, isOnMap } from '../sim/combat';
import { isBelow, tunnelsOf } from '../sim/dig';
import { type BedState, bedAt, bedInWave, isUnderLava, routeIn } from '../sim/eruptions';
import { geyserState } from '../sim/geysers';
import { ledgeAt } from '../sim/ledges';
import { pointAt, tileKey } from '../sim/path';
import { placeOf } from '../sim/shortcut';
import { isSeen } from '../sim/sight';
import { dinoStats, towerStats } from '../sim/stats';
import { isStopped } from '../sim/stopped';
import { toSteps } from '../sim/time';
import type { LevelDef, MapDef, RiverDef, Vec2 } from '../sim/types';
import { canBuild, towerAt } from '../sim/world';
import type { EnemyView, WorldView } from '../sim/worldView';
import { FlatCamera } from './camera';

/**
 * Draws a world flat, seen from straight above, to show developers what the rules are doing. Everything
 * is drawn anew each frame, in units of one tile.
 */
export class FlatView implements Renderer {
  private readonly canvas = document.createElement('canvas');
  private readonly context: CanvasRenderingContext2D;
  private readonly camera: FlatCamera;

  constructor(host: HTMLElement, { map }: LevelDef) {
    this.camera = new FlatCamera(map);
    this.canvas.style.cssText = 'display: block; width: 100%; height: 100%';
    host.append(this.canvas);
    const context = this.canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot draw in 2D');
    this.context = context;
  }

  pan(right: number, up: number): void {
    this.camera.pan(right, up);
  }

  drag(from: PagePoint, to: PagePoint): void {
    const scale = this.camera.scale(this.canvas.getBoundingClientRect());
    this.camera.pan((from.clientX - to.clientX) / scale, (to.clientY - from.clientY) / scale);
  }

  zoomBy(factor: number): void {
    this.camera.zoomBy(factor);
  }

  tileAt(clientX: number, clientY: number): Vec2 | null {
    const bounds = this.canvas.getBoundingClientRect();
    return this.camera.tileAt(bounds, { x: clientX - bounds.left, y: clientY - bounds.top });
  }

  /** Seen from above, a tower covers only its own tile. */
  towerOrTileAt(clientX: number, clientY: number): Vec2 | null {
    return this.tileAt(clientX, clientY);
  }

  pageAt(spot: Vec2): PagePoint {
    const bounds = this.canvas.getBoundingClientRect();
    const origin = this.camera.origin(bounds);
    const scale = this.camera.scale(bounds);
    return {
      clientX: bounds.left + origin.x + spot.x * scale,
      clientY: bounds.top + origin.y + spot.y * scale,
    };
  }

  /** Nothing is kept from one frame to the next. */
  reset(): void {}

  dispose(): void {
    this.canvas.remove();
  }

  render(world: WorldView, blend: number, _elapsed: number, pointing: Pointing): void {
    this.clear();
    this.drawMap(world);
    this.drawGeysers(world);
    this.drawPointing(world, pointing);
    for (const tower of world.towers) {
      // Faded while it does nothing.
      this.context.globalAlpha = isStopped(world, tower) ? 0.4 : 1;
      this.drawTower(tower.def, tower.tile);
      this.context.globalAlpha = 1;
    }
    for (const enemy of world.enemies) {
      this.drawRoar(world, enemy);
      this.drawDino(world, enemy, blend);
    }
    for (const { at, swarm } of world.swarms) {
      this.drawCircle(at, swarm.radius, '#ffc81f40');
      this.stroke('#ffc81f', 0.04);
    }
    for (const pile of world.piles) {
      const { lays } = dinoStats(world, pile);
      const share = lays ? pile.health / lays.pileHealth : 1;
      this.drawCircle(pointAt(world.level.map.path, pile.distance), 0.2 + 0.3 * share, '#e8e4d0');
      this.stroke('#4b1a1c', 0.05);
    }
    for (const bones of world.bones) {
      this.drawCircle(placeOf(world, bones), 0.12, '#f4ecd6');
      this.stroke('#3a3034', 0.03);
    }
    // Between waves no steps are taken, so shots still in the air would hang there.
    if (world.status === 'wave') this.drawShots(world, blend);
  }

  /** Empties the canvas and moves to the map's grid, sharp on any screen and at any size. */
  private clear(): void {
    const { canvas, context } = this;
    const size = { width: canvas.clientWidth, height: canvas.clientHeight };
    const width = Math.round(size.width * devicePixelRatio);
    const height = Math.round(size.height * devicePixelRatio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    context.fillStyle = '#26332c';
    context.fillRect(0, 0, size.width, size.height);
    const origin = this.camera.origin(size);
    const scale = this.camera.scale(size);
    context.translate(origin.x, origin.y);
    context.scale(scale, scale);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
  }

  private drawMap(world: WorldView): void {
    const { level, pathTiles, obstacles, crew, flood } = world;
    const { width, height, path, river } = level.map;
    const tileColor = (tile: Vec2) => {
      if (isUnderLava(world, tile)) return '#ff7a1f';
      if (pathTiles.has(tileKey(tile))) return '#d9bd8b';
      const bed = bedColor(world, tile);
      if (bed) return bed;
      if (warmthAt(world, tile)) return '#ff8a2a';
      if (ledgeAt(level.map, tile)) return '#b0573a';
      if (level.map.cold) return coldAt(world, tile) ? '#cfe0ee' : '#c07a56';
      return '#7fae62';
    };
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) {
        this.drawSquare({ x, y }, 0.96, tileColor({ x, y }));
      }
    }
    const { context } = this;
    if (river) this.drawRiver(level.map, river, flood);
    for (const { id, def, tile, wavesLeft } of obstacles) {
      context.fillStyle = crew?.obstacle === id ? '#a8682a' : '#5b6b52';
      context.fillRect(tile.x - 0.46, tile.y - 0.46, def.width - 0.08, def.depth - 0.08);
      const middle = { x: tile.x + (def.width - 1) / 2, y: tile.y + (def.depth - 1) / 2 };
      this.drawLetter(def.name, middle, 0.5);
      this.drawLetter(String(wavesLeft), { x: middle.x + 0.3, y: middle.y + 0.3 }, 0.25);
    }
    // Where the ground is soft.
    for (const { starts, ends } of tunnelsOf(level.map))
      for (let along = starts; along <= ends; along += 0.25)
        this.drawCircle(pointAt(path, along), 0.12, '#7a4a2a');
    for (const { x, y } of level.map.flight ?? []) this.drawCircle({ x, y }, 0.12, '#ffffff');
    // The ways that no dino takes now are faint.
    for (const { sideTrack } of level.map.lavaBeds ?? []) this.drawWay(sideTrack, '#8a6f4550');
    this.drawWay([pointAt(path, -level.approach), ...path], '#8a6f4550');
    // From where dinos first appear.
    const route = routeIn(level, world.wave);
    this.drawWay([pointAt(route, -level.approach), ...route], '#8a6f45');
  }

  private drawWay(corners: readonly Vec2[], color: string): void {
    const { context } = this;
    context.beginPath();
    for (const { x, y } of corners) context.lineTo(x, y);
    context.setLineDash([0.15, 0.15]);
    this.stroke(color, 0.05);
    context.setLineDash([]);
  }

  /** As large as the area it throws dinos back from. The water rises in it until it blows. */
  private drawGeysers(world: WorldView): void {
    const { places = [], radius = 0 } = world.level.map.geysers ?? {};
    for (const geyser of places) {
      const { stage, share } = geyserState(world, geyser);
      this.drawCircle(geyser.tile, radius, '#e8c79a');
      const filled =
        stage === 'calm' ? 0.15 : stage === 'bubbles' ? 0.15 + 0.35 * share : 0.5 + 0.5 * share;
      this.drawCircle(geyser.tile, radius * filled, stage === 'steams' ? '#ffffff' : '#3fb3b0');
    }
  }

  /** As wide as it is now, and only on the map. */
  private drawRiver({ width, height }: MapDef, river: RiverDef, flood: number): void {
    const { context } = this;
    context.save();
    context.beginPath();
    context.rect(-0.5, -0.5, width, height);
    context.clip();
    context.lineJoin = 'round';
    context.beginPath();
    for (const line of [river.line, river.arm ?? []])
      line.forEach(({ x, y }, i) => {
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
    this.stroke('#2f9fc4b0', river.width + 2 * flood);
    context.restore();
  }

  private drawPointing(world: WorldView, { hovered, selected, picked, upgrade }: Pointing): void {
    const tower = selected && towerAt(world, selected);
    let color = '#ffffff';
    if (picked && hovered) {
      color = canBuild(world, picked.id, hovered) ? '#22c55e' : '#ef4444';
      this.drawRange(hovered, towerStats(world, { def: picked, tile: hovered }).range, color);
    } else if (!picked && tower) {
      this.drawRange(tower.tile, towerStats(world, tower).range, color);
      if (upgrade)
        this.drawRange(
          tower.tile,
          towerStats(world, { def: upgrade, tile: tower.tile }).range,
          '#ffd84a',
        );
    }
    if (hovered) this.drawSquare(hovered, 0.96, `${color}80`);
    if (selected) this.drawSquare(selected, 0.96, '#ffd65c');
  }

  private drawRange({ x, y }: Vec2, range: number, color: string): void {
    this.drawCircle({ x, y }, range, `${color}30`);
    this.stroke(color, 0.04);
  }

  private drawTower(
    { id, name }: { readonly id: string; readonly name: string },
    tile: Vec2,
  ): void {
    this.drawSquare(tile, 0.72, colorOf(id));
    this.context.strokeStyle = '#ffffff';
    this.context.lineWidth = 0.05;
    this.context.strokeRect(tile.x - 0.36, tile.y - 0.36, 0.72, 0.72);
    this.drawLetter(name, tile, 0.5);
  }

  private drawDino(world: WorldView, enemy: EnemyView, blend: number): void {
    const { context } = this;
    const { def, previousDistance, distance, sideTrack } = enemy;
    const walked = previousDistance + (distance - previousDistance) * blend;
    const place = placeOf(world, { def, sideTrack, distance: walked });
    // In the air it is drawn above its shadow.
    const isFlying = isInAir(world, enemy);
    if (isFlying) this.drawCircle(place, 0.2, '#00000050');
    const [x, y] = [place.x, place.y - (isFlying ? 0.5 : 0)];
    const { health, warms, takesWing } = dinoStats(world, enemy);
    const landing = world.level.map.flight?.at(-1);
    if (isFlying && takesWing && landing) {
      this.drawCircle(landing, 0.7, '#64ceda44');
      this.stroke('#b9fff5', 0.08);
    }
    // Tougher kinds are bigger.
    const radius = Math.min(0.4, 0.16 + Math.sqrt(health) / 100);

    // Faded where no tower can reach it: before the map, under water and below ground.
    if (warms) this.drawCircle({ x, y }, warms.radius, '#ff9a3a30');
    const isOpen =
      isOnMap(enemy) && !isDiving(world, enemy) && isSeen(world, enemy) && !isBelow(world, enemy);
    context.globalAlpha = isOpen ? 1 : 0.4;
    this.drawCircle({ x, y }, radius, colorOf(def.id));
    // Tar leaves a thick black rim.
    const slowed = enemy.slowPercent > 0;
    this.stroke(slowed ? '#000000' : '#ffffff', slowed ? 0.09 : 0.03);
    this.drawLetter(def.id, { x, y }, radius * 1.4);
    // No wider than the dino, so that bars stay apart in a crowd.
    const left = x - radius;
    const top = y - radius - 0.17;
    context.fillStyle = '#111111';
    context.fillRect(left - 0.02, top - 0.02, 2 * radius + 0.04, 0.13);
    context.fillStyle = '#dc2626';
    context.fillRect(left, top, 2 * radius, 0.09);
    context.fillStyle = '#4ade80';
    context.fillRect(left, top, 2 * radius * Math.max(0, enemy.health / health), 0.09);
    context.globalAlpha = 1;
  }

  /** Where a dino is about to roar. */
  private drawRoar(world: WorldView, enemy: EnemyView): void {
    const { terrifies } = dinoStats(world, enemy);
    if (!terrifies || enemy.roaring <= toSteps(terrifies.standsSeconds - terrifies.warnsSeconds))
      return;
    const { x, y } = placeOf(world, enemy);
    const half = (terrifies.spreadDegrees * Math.PI) / 360;
    const { context } = this;
    context.beginPath();
    context.moveTo(x, y);
    context.arc(x, y, terrifies.radius, enemy.roarsTo - half, enemy.roarsTo + half);
    context.closePath();
    context.fillStyle = '#ff5a1a40';
    context.fill();
    this.stroke('#ff5a1a', 0.05);
  }

  /** A dot on its way. A shot with a splash also shows the ground it will hit. */
  private drawShots(world: WorldView, blend: number): void {
    const { shots, enemies } = world;
    for (const { def, from, to, targetId, age, duration, splashRadius } of shots) {
      // Without a splash it hits its target wherever that is, so it heads there.
      const target = splashRadius === null && enemies.find(({ id }) => id === targetId);
      const end = target ? placeOf(world, target) : to;
      // Between the previous step and the latest, like the dinos.
      const flown = Math.min(1, Math.max(0, age - 1 + blend) / duration);
      const at = { x: from.x + (end.x - from.x) * flown, y: from.y + (end.y - from.y) * flown };
      if (splashRadius !== null) {
        this.drawCircle(to, splashRadius, '#00000018');
        this.stroke(colorOf(def.id), 0.04);
      }
      // A trail back to the tower shows who is shooting.
      this.context.beginPath();
      this.context.moveTo(from.x, from.y);
      this.context.lineTo(at.x, at.y);
      this.stroke('#ffffff', 0.03);
      this.drawCircle(at, splashRadius === null ? 0.1 : 0.16, colorOf(def.id));
      this.stroke('#ffffff', 0.04);
    }
  }

  private drawSquare({ x, y }: Vec2, side: number, color: string): void {
    this.context.fillStyle = color;
    this.context.fillRect(x - side / 2, y - side / 2, side, side);
  }

  /** Leaves the circle as the current shape, so that it can be outlined too. */
  private drawCircle({ x, y }: Vec2, radius: number, color: string): void {
    this.context.beginPath();
    this.context.arc(x, y, radius, 0, 2 * Math.PI);
    this.context.fillStyle = color;
    this.context.fill();
  }

  private stroke(color: string, width: number): void {
    this.context.strokeStyle = color;
    this.context.lineWidth = width;
    this.context.stroke();
  }

  private drawLetter(word: string, { x, y }: Vec2, size: number): void {
    this.context.font = `bold ${size}px system-ui, sans-serif`;
    this.context.fillStyle = '#ffffff';
    this.context.fillText(word.charAt(0).toUpperCase(), x, y);
  }
}

const bedColors: Readonly<Record<BedState, string>> = {
  quiet: '#7d6a62',
  glows: '#a8532a',
  lava: '#ff7a1f',
  rock: '#4a4346',
};

/** The colour of a tile in a lava bed, or null for others. */
function bedColor({ level, wave }: WorldView, tile: Vec2): string | null {
  const bed = bedAt(level.map, tile);
  return bed === null ? null : bedColors[bedInWave(level, bed, wave)];
}

/** A colour of its own for any id, so that a new dino or tower needs nothing here. */
function colorOf(id: string): string {
  // The FNV-1a hash, which spreads even short, similar words far apart.
  let hash = 2166136261;
  for (const letter of id) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0;
  return `hsl(${hash % 360} 65% 38%)`;
}
