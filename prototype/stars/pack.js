// Puts the built page into one file, to show it to someone: node prototype/stars/pack.js <out.html>
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'vite';

await build({
  // Only this page, so that all of its code lands in one file.
  configFile: false,
  base: './',
  logLevel: 'warn',
  build: {
    outDir: 'dist/stars',
    modulePreload: false,
    rolldownOptions: { input: 'stars.html' },
  },
});
const read = (path) => readFileSync(`dist/stars/${path.replace('./', '')}`, 'utf8');
let script = '';
const html = read('stars.html')
  .replace(
    /<link rel="stylesheet"[^>]*href="(.*?)"[^>]*>/g,
    (_, path) => `<style>${read(path)}</style>`,
  )
  .replace(/<script type="module"[^>]*src="(.*?)"[^>]*><\/script>/, (_, path) => {
    script = read(path).replaceAll('</script', '<\\/script');
    return '';
  })
  .replace('</body>', () => `<script type="module">${script}</script></body>`);
writeFileSync(process.argv[2], html);
