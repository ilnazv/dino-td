import { parentPort, workerData } from 'node:worker_threads';

// Started by `workers.ts`, with the address of the bundled code.
const { work } = await import(workerData);
parentPort.on('message', (job) => parentPort.postMessage(work(job)));
