import { defineConfig, devices } from '@playwright/test';
import { GAME_VERSION } from './src/progress';

// Set E2E_PORT to run the tests from two copies of the project at once.
const port = Number(process.env.E2E_PORT ?? 4173);
const url = `http://localhost:${port}`;
// The flat renderer is not in the built game, and the boss, levels, moods, renderer, theme, upgrades and worlds tests use source
// files, so these tests need the development server.
const devTests = [
  'boss.spec.ts',
  'flat.spec.ts',
  'levels.spec.ts',
  'moods.spec.ts',
  'renderer.spec.ts',
  'theme.spec.ts',
  'upgrades.spec.ts',
  'worlds.spec.ts',
];
const devPort = port + 100;
const devUrl = `http://localhost:${devPort}`;

// Nearly all tests are about the map and the game, so the intro has played before, in this version of the game.
const playedBefore = [
  { name: 'dino-td.intro-played', value: 'yes' },
  { name: 'dino-td.game-version', value: String(GAME_VERSION) },
];

// Headless Chromium draws on the processor unless told otherwise. CI has no graphics card to use.
const useGraphicsCard = process.platform === 'win32' && !process.env.CI;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // CI draws 3D without a graphics card, which is several times slower. Taking one picture can take
  // seconds there, and a single check may need two.
  timeout: 120_000,
  expect: { timeout: 20_000 },
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: url,
    trace: 'retain-on-failure',
    storageState: {
      cookies: [],
      origins: [url, devUrl].map((origin) => ({ origin, localStorage: playedBefore })),
    },
    launchOptions: { args: useGraphicsCard ? ['--use-angle=d3d11'] : [] },
  },
  projects: [
    {
      name: 'game',
      testIgnore: devTests,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'development',
      testMatch: devTests,
      use: { ...devices['Desktop Chrome'], baseURL: devUrl },
    },
  ],
  webServer: [
    {
      command: `npm run build && npm run preview -- --port ${port} --strictPort`,
      url,
      reuseExistingServer: false,
    },
    {
      command: `npm run dev -- --port ${devPort} --strictPort`,
      url: devUrl,
      reuseExistingServer: false,
    },
  ],
});
