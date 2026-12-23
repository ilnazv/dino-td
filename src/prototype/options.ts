import { compies } from './compies';
import { compyDefeats, type Defeat, raptorDefeats, triceratopsDefeats } from './defeats';
import { triceratopses } from './horned';
import { raptors } from './raptors';
import type { RigSpec, Walk } from './rig';
import { compyWalks, raptorWalks, triceratopsWalks } from './walks';

export interface ModelOption {
  readonly name: string;
  readonly note: string;
  readonly build: () => RigSpec;
}
export interface Options {
  readonly model: readonly ModelOption[];
  readonly walk: readonly Walk[];
  readonly defeat: readonly Defeat[];
}
export type Part = keyof Options;

export const options: Readonly<Record<string, Options>> = {
  compy: { model: compies, walk: compyWalks, defeat: compyDefeats },
  raptor: { model: raptors, walk: raptorWalks, defeat: raptorDefeats },
  triceratops: { model: triceratopses, walk: triceratopsWalks, defeat: triceratopsDefeats },
};

const built = new Map<ModelOption, RigSpec>();
export function specOf(option: ModelOption): RigSpec {
  const spec = built.get(option) ?? option.build();
  built.set(option, spec);
  return spec;
}

export type Pick = Record<Part, number>;
const KEY = 'dino-looks';

/** What was picked for each dino. Anything not picked yet is the first option. */
export function readPicks(): Record<string, Pick> {
  let saved: Record<string, Partial<Pick>> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {}
  return Object.fromEntries(
    Object.keys(options).map((id) => [id, { model: 0, walk: 0, defeat: 0, ...saved[id] }]),
  );
}

export function savePicks(picks: Record<string, Pick>): void {
  localStorage.setItem(KEY, JSON.stringify(picks));
}
