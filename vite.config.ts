import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, because GitHub Pages serves the game from a folder, /dino-td/.
  base: './',
  build: {
    // Vite builds only index.html unless told about the other pages.
    rolldownOptions: { input: ['index.html', 'playground.html'] },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    // Many tests work out a lot, which takes longer while the computer is busy.
    testTimeout: 20_000,
  },
});
