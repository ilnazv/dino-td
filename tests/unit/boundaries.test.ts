import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Keeps game rules free of graphics, browser code and hidden randomness.
// See docs/decisions/0002-separate-simulation.md.
const files = ['src/sim', 'src/data'].flatMap((folder) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.ts'))
    .map((name) => join(folder, name)),
);

describe('simulation boundaries', () => {
  it('finds files to check', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)('%s imports only simulation and data files', (file) => {
    const source = readFileSync(file, 'utf8');
    const imports = [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)];
    for (const [, target] of imports) {
      expect(target).toMatch(/^(\.\/|\.\.\/(sim|data)\/)/);
    }
  });

  it.each(files)('%s avoids real time and unseeded randomness', (file) => {
    expect(readFileSync(file, 'utf8')).not.toMatch(/Math\.random|Date\.now|new Date|performance\./);
  });
});
