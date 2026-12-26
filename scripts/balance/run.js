import { startWorkers } from './workers.ts';

const pool = await startWorkers();
try {
  const { report } = await import(pool.file);
  await report(process.argv.slice(2), pool.workAll);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.stop();
}
