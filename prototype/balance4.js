import { runnerImport } from 'vite';
const { module } = await runnerImport('./prototype/balance4.ts');
console.log(module.run(process.argv[2]));
