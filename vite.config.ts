import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import type { Connect, Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const pages = ['index.html', 'playground.html'];
const betaPages = pages.map((page) => `beta/${page}`);
const fileOf = (page: string) => resolve(import.meta.dirname, page).replaceAll('\\', '/');

function partsOf(url = ''): { path: string; search: string } {
  const [path = '', query] = url.split('?');
  return { path, search: query === undefined ? '' : `?${query}` };
}

/** As GitHub Pages does for folders. */
const addSlash: Connect.NextHandleFunction = (request, response, next) => {
  const { path, search } = partsOf(request.url);
  if (path === '/beta') response.writeHead(302, { location: `/beta/${search}` }).end();
  else next();
};

/**
 * Serves the same pages under `/beta/` too, with a mark by which `src/gates.ts` knows them. There are no files for them, so
 * the two versions cannot drift apart.
 */
const beta: Plugin = {
  name: 'beta-pages',
  enforce: 'pre',
  resolveId: (id) => {
    const page = betaPages.find((one) => id.replaceAll('\\', '/').endsWith(one));
    return page && fileOf(page);
  },
  load: (id) =>
    betaPages.some((page) => id === fileOf(page))
      ? readFile(fileOf(basename(id)), 'utf8')
      : undefined,
  configurePreviewServer: ({ middlewares }) => {
    middlewares.use(addSlash);
  },
  configureServer: ({ middlewares }) => {
    middlewares.use(addSlash);
    middlewares.use((request, _, next) => {
      const { path, search } = partsOf(request.url);
      if (path === '/beta/') request.url = `/index.html${search}`;
      else if (betaPages.includes(path.slice(1))) request.url = path.slice('/beta'.length) + search;
      next();
    });
  },
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { path, originalUrl }) => {
      if (!(originalUrl ?? path).startsWith('/beta/')) return html;
      return html
        .replace('<html ', '<html data-version="beta" ')
        .replace('<title>', '<meta name="robots" content="noindex" />\n    <title>Beta: ');
    },
  },
};

export default defineConfig(({ command }) => ({
  // Relative paths, because GitHub Pages serves the game from a folder, /dino-td/.
  base: './',
  plugins: [beta],
  build: {
    // Vite builds only index.html unless told about the other pages. The development server would look for files.
    rolldownOptions: { input: command === 'build' ? [...pages, ...betaPages] : pages },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    // Many tests work out a lot, which takes longer while the computer is busy.
    testTimeout: 20_000,
  },
}));
