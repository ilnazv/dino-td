import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { runnerImport } from 'vite';

// Vite loads the TypeScript the same way as it does for the game.
const { module } = await runnerImport('./scripts/balance/report.ts');

if (isMainThread) {
  try {
    await module.report(process.argv.slice(2), playAll);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else {
  parentPort.on('message', (job) => parentPort.postMessage(module.playJob(job)));
}

/** Plays the jobs on most of the processor's cores. The results are in the order of the jobs. */
async function playAll(jobs) {
  const results = [];
  let next = 0;
  const runWorker = () =>
    new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url));
      let index = next++;
      const giveJob = () => {
        if (index < jobs.length) worker.postMessage(jobs[index]);
        else worker.terminate().then(resolve, reject);
      };
      worker.on('message', (result) => {
        results[index] = result;
        index = next++;
        giveJob();
      });
      worker.on('error', reject);
      giveJob();
    });
  const count = Math.min(jobs.length, Math.max(1, availableParallelism() - 2));
  await Promise.all(Array.from({ length: count }, runWorker));
  return results;
}
