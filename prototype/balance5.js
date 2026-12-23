import { runnerImport } from 'vite';
const { module } = await runnerImport('./prototype/balance5.ts');
console.log(module.run(Number(process.argv[2])));
