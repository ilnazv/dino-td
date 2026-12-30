import { readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { describe, expect, it } from 'vitest';

// The code map in AGENTS.md as a test. See docs/decisions/0002-separate-simulation.md and
// 0004-renderer-contract.md.
const mayImport: Readonly<Record<string, readonly string[]>> = {
  sim: ['sim', 'data'],
  data: ['data', 'sim', 'audio'], // Only types from `sim` and `audio`, checked below.
  audio: ['audio', 'sim'],
  sound: ['sound', 'audio', 'sim'],
  render: ['render', 'sim', 'three'],
  // Only the interface from `render`, checked below.
  render2d: ['render2d', 'sim', 'render'],
  input: ['input'],
  ui: ['ui', 'sim'],
  playground: ['playground', 'sim', 'data', 'render', 'input', 'ui', 'gates', 'three'],
  'gates.ts': ['sim'],
  'progress.ts': ['sim'],
  'main.ts': ['progress', 'gates', 'sim', 'data', 'render', 'render2d', 'input', 'ui', 'sound'],
};

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map((name) => name.replaceAll('\\', '/'))
  .filter((name) => name.endsWith('.ts'))
  .map((name) => `src/${name}`);

const read = (file: string) => readFileSync(file, 'utf8');
/** The folder under `src/` that holds a file, or the file's own name if it is not in one. */
const areaOf = (file: string) => file.split('/')[1] ?? '';

/** What a file imports: the area of one of our files, or the name of a package. */
function importsOf(file: string) {
  const statements = read(file).matchAll(
    /(?:^(?:import|export)\s+(type\s)?(?:[^'";]*?\bfrom\s*)?|\bimport\s*\(\s*)['"]([^'"]+)['"]/gm,
  );
  return [...statements].map(([, type, target = '']) => {
    const local = target.startsWith('.') ? posix.join(posix.dirname(file), target) : null;
    return {
      typeOnly: type !== undefined,
      path: local ?? target,
      area: local ? areaOf(local) : (target.split('/')[0] ?? ''),
    };
  });
}

const inAreas = (...areas: string[]) => files.filter((file) => areas.includes(areaOf(file)));

const stat = '(cost|range|attack|speed|health|armor|reward|livesLost)';
/** `def.range`, or `{ range } = tower.def`. */
const readsStatFromDef = new RegExp(
  `\\bdef\\??\\.${stat}\\b|\\{[^{}]*\\b${stat}\\b[^{}]*\\}\\s*=\\s*(\\w+\\.)*def\\b`,
);

describe('import boundaries', () => {
  it('has a rule for every part of the source', () => {
    expect(new Set(files.map(areaOf))).toEqual(new Set(Object.keys(mayImport)));
  });

  it.each(files)('%s imports only what it may', (file) => {
    for (const { area } of importsOf(file)) expect(mayImport[areaOf(file)]).toContain(area);
  });

  it.each(inAreas('data'))('%s takes only types from other folders', (file) => {
    for (const { area, typeOnly } of importsOf(file))
      expect(area === 'data' || typeOnly).toBe(true);
  });

  it.each(inAreas('render', 'render2d', 'ui', 'sound'))('%s does not change the world', (file) => {
    expect(read(file)).not.toMatch(/\b(applyCommand|stepWorld|createWorld|GameSession)\b/);
  });

  it.each(inAreas('render2d'))('%s takes only the interface from the Three.js renderer', (file) => {
    for (const { area, path, typeOnly } of importsOf(file)) {
      if (area === 'render')
        expect({ path, typeOnly }).toEqual({ path: 'src/render/renderer', typeOnly: true });
    }
  });

  it('keeps the renderer interface free of Three.js', () => {
    const areas = importsOf('src/render/renderer.ts').map(({ area }) => area);
    expect(new Set(areas)).toEqual(new Set(['sim']));
  });

  // The Playground shows models with no game around them, so it reads definitions.
  const playsGames = [
    ...inAreas('sim', 'render', 'render2d', 'ui', 'main.ts'),
    'scripts/balance/play.ts',
  ];
  it.each(playsGames.filter((file) => file !== 'src/sim/stats.ts'))(
    '%s takes the numbers of towers and dinos from stats.ts',
    (file) => {
      expect(read(file)).not.toMatch(readsStatFromDef);
    },
  );

  it.each(inAreas('sim', 'data', 'audio'))(
    '%s avoids real time and unseeded randomness',
    (file) => {
      expect(read(file)).not.toMatch(/Math\.random|Date\.now|new Date|performance\./);
    },
  );
});
