import { isOnMap } from '../sim/combat';
import type { MapDef } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import type { Layer, Layers, Request } from './ambienceWorker';
import { createBuffer } from './buffer';
import type { Output, Speakers } from './output';
import { watersOf } from './waters';

/** Off-screen bosses do not scare the birds yet. */
export function birdsAreQuiet(game: WorldView) {
  return game.enemies.some((enemy) => enemy.def.boss && isOnMap(enemy));
}

interface Playing {
  source: AudioBufferSourceNode;
  gain: AudioParam;
}

/** Keep the same loop playing from the map into a level. Only render the current world. */
export class Ambience {
  private world: string | null = null;
  private map?: MapDef;
  private waters?: ReturnType<typeof watersOf>;
  private workers = new Map<Layer, Worker>();
  private playing = new Map<Layer, Playing>();
  private volumes: Record<Layer, number> = { base: 0, birds: 0, water: 0, frogs: 0 };

  constructor(private readonly output: Output) {}

  follow(world: string | null, game?: WorldView): void {
    const speakers = this.output.speakers;
    if (!speakers) return;
    if (this.world !== world) {
      this.stop(speakers.context.currentTime);
      this.world = world;
      if (world) this.load('base', { world }, speakers);
    }
    if (!world) return;
    const map = game?.level.map;
    if (map !== this.map) {
      this.map = map;
      this.waters = map ? watersOf(map) : undefined;
    }
    const volume = game?.status === 'wave' ? 0.5 : 1;
    const boss = game && birdsAreQuiet(game);
    const water = this.waters?.water(game?.flood ?? 0) ?? (world === 'great-river' ? 1 : 0);
    this.set('base', volume, speakers);
    this.set('birds', boss ? 0 : volume, speakers);
    this.set('water', volume * water, speakers);
    this.set('frogs', volume * (this.waters?.frogs ?? 0), speakers);
  }

  private set(layer: Layer, volume: number, speakers: Speakers) {
    if (this.volumes[layer] === volume) return;
    this.volumes[layer] = volume;
    const playing = this.playing.get(layer);
    if (playing) playing.gain.setTargetAtTime(volume, speakers.context.currentTime, 0.12);
    // The Great River already includes its own stream. Other maps request water and frogs as needed.
    else if (
      volume &&
      !this.workers.has(layer) &&
      (layer === 'frogs' || (layer === 'water' && this.world !== 'great-river'))
    ) {
      this.load(layer, layer, speakers);
    }
  }

  private load(key: Layer, request: Request, { context, channels }: Speakers) {
    const worker = new Worker(new URL('./ambienceWorker.ts', import.meta.url), { type: 'module' });
    this.workers.set(key, worker);
    worker.onmessage = ({ data }: MessageEvent<Layers>) => {
      if (this.workers.get(key) !== worker) return;
      worker.terminate();
      this.workers.delete(key);
      const start = context.currentTime + 0.03;
      for (const layer of Object.keys(data) as Layer[]) {
        const sound = data[layer];
        if (!sound) continue;
        const source = new AudioBufferSourceNode(context, {
          buffer: createBuffer(sound),
          loop: true,
        });
        const node = new GainNode(context, { gain: 0 });
        source.connect(node).connect(channels.effects);
        node.gain.setTargetAtTime(this.volumes[layer], context.currentTime, 0.18);
        source.start(start);
        this.playing.set(layer, { source, gain: node.gain });
      }
    };
    worker.postMessage(request);
  }

  private stop(now: number) {
    for (const { source, gain } of this.playing.values()) {
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(0, now, 0.05);
      source.stop(now + 0.4);
    }
    this.playing.clear();
    for (const worker of this.workers.values()) worker.terminate();
    this.workers.clear();
    this.volumes = { base: 0, birds: 0, water: 0, frogs: 0 };
  }
}
