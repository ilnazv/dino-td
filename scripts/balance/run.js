import { once } from 'node:events';
import { rmSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { build } from 'vite';

// The workers load what the main thread has bundled.
const file = isMainThread ? await bundle() : workerData;
const module = await import(file);

const workers = [];

if (isMainThread) {
  try {
    await module.report(process.argv.slice(2), workAll);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    for (const worker of workers) await worker.terminate();
  }
} else {
  parentPort.on('message', (job) => parentPort.postMessage(module.work(job)));
}

/** Bundles the TypeScript into one file, which runs much faster than modules that Vite loads one by one. */
async function bundle() {
  // A folder for each process, so that two of them can run at once.
  const outDir = resolve('node_modules/.cache/balance', String(process.pid));
  await build({
    configFile: false,
    logLevel: 'error',
    build: {
      ssr: 'scripts/balance/report.ts',
      outDir,
      minify: false,
      rolldownOptions: { output: { entryFileNames: 'report.mjs' } },
    },
  });
  process.on('exit', () => rmSync(outDir, { recursive: true, force: true }));
  return pathToFileURL(resolve(outDir, 'report.mjs')).href;
}

/** Works on the jobs on most of the processor's cores. Hands over each result with the job's place in the list. */
async function workAll(jobs, onResult) {
  let next = 0;
  const runWorker = async (worker) => {
    while (next < jobs.length) {
      const index = next++;
      worker.postMessage(jobs[index]);
      // Rejects if the worker fails.
      const [result] = await once(worker, 'message');
      onResult(index, result);
    }
  };
  const count = Math.min(jobs.length, Math.max(1, availableParallelism() - 2));
  // They stay for the next jobs, as starting them takes a while.
  while (workers.length < count)
    workers.push(new Worker(new URL(import.meta.url), { workerData: file }));
  await Promise.all(workers.slice(0, count).map(runWorker));
}
