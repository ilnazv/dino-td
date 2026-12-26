import { once } from 'node:events';
import { rmSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { build } from 'vite';
import type { Workers } from './memory';

/** Bundled code, and workers that play games with it on most of the processor's cores. */
export interface WorkerPool {
  /** The address of the bundled `report.ts`. */
  readonly file: string;
  readonly workAll: Workers;
  stop(): Promise<void>;
}

// Node runs this file as it is, so it may import other TypeScript files only for their types.
/** Starts at most this many workers, for when other things keep the processor busy too. */
export async function startWorkers(most = Number.POSITIVE_INFINITY): Promise<WorkerPool> {
  // A folder for each process, so that two of them can run at once.
  const folder = resolve('node_modules/.cache/balance', String(process.pid));
  const removeFolder = () => rmSync(folder, { recursive: true, force: true });
  process.on('exit', removeFolder);
  const file = await bundle(folder);
  const workers: Worker[] = [];
  return {
    file,
    workAll: async (jobs, onResult) => {
      let next = 0;
      const runWorker = async (worker: Worker) => {
        while (next < jobs.length) {
          const index = next++;
          worker.postMessage(jobs[index]);
          // Rejects if the worker fails.
          const [result] = await once(worker, 'message');
          onResult(index, result);
        }
      };
      const count = Math.min(jobs.length, most, Math.max(1, availableParallelism() - 2));
      // They stay for the next jobs, as starting them takes a while.
      while (workers.length < count)
        workers.push(new Worker(new URL('./worker.js', import.meta.url), { workerData: file }));
      await Promise.all(workers.slice(0, count).map(runWorker));
    },
    stop: async () => {
      for (const worker of workers) await worker.terminate();
      process.off('exit', removeFolder);
      removeFolder();
    },
  };
}

/** Bundles the TypeScript into one file, which runs much faster than modules that Vite loads one by one. */
async function bundle(outDir: string): Promise<string> {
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
  return pathToFileURL(resolve(outDir, 'report.mjs')).href;
}
