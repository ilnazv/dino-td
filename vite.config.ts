import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, because GitHub Pages serves the game from a folder, /dino-td/.
  base: './',
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
