import { describe, expect, it } from 'vitest';
import { Pace } from '../../src/render/films/pace';

function paceAfter(...waits: number[]): Pace {
  const pace = new Pace();
  for (const wait of waits) pace.add(wait);
  return pace;
}
const many = (wait: number, times = 12) => Array<number>(times).fill(wait);

describe('the pace of a film', () => {
  it('is too slow when picture after picture takes long', () => {
    expect(paceAfter(...many(0.12)).tooSlow).toBe(true);
  });

  it('is fine at 60 and at 20 pictures a second', () => {
    expect(paceAfter(...many(1 / 60)).tooSlow).toBe(false);
    expect(paceAfter(...many(1 / 20)).tooSlow).toBe(false);
  });

  it('forgives a few long waits, such as at the start or in a hidden page', () => {
    expect(paceAfter(2, ...many(1 / 60)).tooSlow).toBe(false);
    expect(paceAfter(...many(1 / 60), 60, 0.3, 0.3).tooSlow).toBe(false);
    expect(paceAfter(2, 2).tooSlow).toBe(false);
  });
});
