import { runnerImport } from 'vite';
const { module } = await runnerImport('./prototype/balance.ts');
console.log(module.run(process.argv[2], process.argv[3]));
