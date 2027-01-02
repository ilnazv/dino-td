import { runnerImport } from 'vite';

const { module } = await runnerImport('./scripts/tune/arrange.ts');
module.themes();
