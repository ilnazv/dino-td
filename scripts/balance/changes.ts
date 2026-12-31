import { dinosOf } from '../../src/sim/eggs';
import { formsOf } from '../../src/sim/forms';
import type { EnemyDef, LevelDef, TowerDef } from '../../src/sim/types';

/**
 * A number to try instead of the game's own, such as `triceratops.health=200`. The health of a dino is that in
 * the first wave with one.
 */
export interface Change {
  /** The id of a dino, tower or upgrade, or `level`. */
  readonly target: string;
  /** `damage`, or `poison.seconds` for a number of a part of an attack. */
  readonly field: string;
  readonly value: number;
}

const LEVEL_FIELDS = [
  'startingMoney',
  'startingLives',
  'waveBreakSeconds',
  'startWaitSeconds',
  'earlyStartBonus',
  'lateStartBonus',
];

/** Reads changes as typed on the command line. Throws a message for the reader if one makes no sense. */
export function parseChanges(texts: readonly string[], level: LevelDef): Change[] {
  return texts.map((text) => {
    const [, target = '', field = '', digits = ''] =
      /^(\w+)\.(\w+(?:\.\w+)?)=([\d.]+)$/.exec(text) ?? [];
    if (!target) throw new Error(`'${text}' should look like triceratops.health=200`);
    const numbers = numbersOf(level, target);
    if (!numbers) throw new Error(`'${target}' is not one of ${targetsOf(level).join(', ')}`);
    if (!(field in numbers)) {
      const known = Object.keys(numbers).join(', ');
      throw new Error(`'${target}' has no number '${field}'. It has ${known}`);
    }
    const value = Number(digits);
    // Dinos that stand still would never let a game end.
    const tooLow = field === 'armor' ? value < 0 : value <= 0;
    if (Number.isNaN(value) || tooLow || (field === 'slowPercent' && value >= 100)) {
      throw new Error(`${target}.${field} cannot be ${digits}`);
    }
    return { target, field, value };
  });
}

/** The same level, played by the changed numbers. */
export function withChanges(level: LevelDef, changes: readonly Change[]): LevelDef {
  if (!changes.length) return level;
  // dinosOf counts kinds by identity, including those that arrive in several waves.
  const kinds = new Map<EnemyDef, EnemyDef>();
  const dino = (def: EnemyDef): EnemyDef => {
    const known = kinds.get(def);
    if (known) return known;
    const values = valuesFor(changes, def.id);
    const own = Object.entries(values).filter(([field]) => field in def);
    const changed = withParts({ ...def, ...Object.fromEntries(own) }, values);
    const { lays, carries } = changed;
    // The same dino hatches or is carried as comes in the waves.
    const broods = lays?.broods.map((brood) =>
      brood.map((group) => ({ ...group, enemy: dino(group.enemy) })),
    );
    const result = {
      ...changed,
      ...(lays && broods && { lays: { ...lays, broods } }),
      ...(carries && { carries: { ...carries, enemy: dino(carries.enemy) } }),
    };
    kinds.set(def, result);
    return result;
  };
  const tower = (def: TowerDef): TowerDef => {
    const values = valuesFor(changes, def.id);
    const inAttack = Object.entries(values).filter(([field]) => field in def.attack);
    const inTower = Object.entries(values).filter(([field]) => field in def);
    return {
      ...def,
      ...Object.fromEntries(inTower),
      attack: withParts({ ...def.attack, ...Object.fromEntries(inAttack) }, values),
      ...(def.upgrades && { upgrades: def.upgrades.map(tower) }),
    };
  };
  return {
    ...level,
    ...valuesFor(changes, 'level'),
    towers: level.towers.map(tower),
    waves: level.waves.map((wave) => wave.map((group) => ({ ...group, enemy: dino(group.enemy) }))),
  };
}

/** An attack or dino with the changed numbers of its parts, such as `poison.seconds`. */
function withParts<A extends object>(whole: A, values: Record<string, number>): A {
  const parts = partsOf(whole).map(([name, part]) => {
    const own = Object.keys(part).filter((field) => `${name}.${field}` in values);
    const changed = Object.fromEntries(own.map((field) => [field, values[`${name}.${field}`]]));
    return [name, { ...part, ...changed }];
  });
  return { ...whole, ...Object.fromEntries(parts) };
}

/** The parts of an attack or dino that have numbers of their own, such as its poison or its charge. */
const partsOf = (whole: object) =>
  Object.entries(whole).filter(([, part]) => typeof part === 'object');

/** Its own numbers, and those of its parts. */
function numbersIn(whole: object): Record<string, number> {
  const parts = partsOf(whole).flatMap(([name, part]) =>
    Object.entries(onlyNumbers(part)).map(([field, value]) => [`${name}.${field}`, value]),
  );
  return { ...onlyNumbers(whole), ...Object.fromEntries(parts) };
}

function valuesFor(changes: readonly Change[], target: string): Record<string, number> {
  const own = changes.filter((change) => change.target === target);
  return Object.fromEntries(own.map(({ field, value }) => [field, value]));
}

const formsIn = (level: LevelDef) => level.towers.flatMap(formsOf);

function targetsOf(level: LevelDef): string[] {
  return [...new Set([...dinosOf(level), ...formsIn(level)].map(({ id }) => id)), 'level'];
}

/** The numbers of a dino, a tower or upgrade with its attack, or the level that can be changed. */
function numbersOf(level: LevelDef, target: string): Record<string, number> | null {
  if (target === 'level') return onlyNumbers(level, LEVEL_FIELDS);
  const tower = formsIn(level).find(({ id }) => id === target);
  if (tower) return { ...onlyNumbers(tower), ...numbersIn(tower.attack) };
  const dino = dinosOf(level).find(({ id }) => id === target);
  return dino ? numbersIn(dino) : null;
}

function onlyNumbers(def: object, fields = Object.keys(def)): Record<string, number> {
  const entries = Object.entries(def).filter(
    ([field, value]) => typeof value === 'number' && fields.includes(field),
  );
  return Object.fromEntries(entries);
}
