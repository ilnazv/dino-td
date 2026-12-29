import { expect, it } from 'vitest';
import { worlds } from '../../src/data/worlds';

it.each(worlds)('the balance of $id has a test file', ({ id }) => {
  const files = import.meta.glob<string>('./balance*.test.ts', {
    eager: true,
    query: '?raw',
    import: 'default',
  });
  const tested = Object.values(files).filter((text) => text.includes(`testBalance('${id}')`));
  expect(tested).toHaveLength(1);
});
