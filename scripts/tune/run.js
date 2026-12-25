import { runnerImport } from 'vite';

// Vite loads the TypeScript the same way as it does for the game.
const { module } = await runnerImport('./scripts/tune/report.ts');
try {
  module.report(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
