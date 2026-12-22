import { runnerImport } from 'vite';

// Vite loads the TypeScript the same way as it does for the game.
const { module } = await runnerImport('./scripts/balance/report.ts');
module.report();
