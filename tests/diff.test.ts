import { describe, expect, it } from 'vitest';
import { minimalChange } from '../src/diff';

function apply(a: string, b: string) {
  const { from, to, insert } = minimalChange(a, b);
  return a.slice(0, from) + insert + a.slice(to);
}

describe('minimalChange', () => {
  it('ne remplace que la partie modifiée', () => {
    expect(minimalChange('abcdef', 'abXYef')).toEqual({ from: 2, to: 4, insert: 'XY' });
  });

  it('transforme toujours a en b', () => {
    const cases = [['', 'x'], ['x', ''], ['aaa', 'aa'], ['aa', 'aaa'], ['abc', 'abc'], ['ab', 'ba']];
    for (const [a, b] of cases) expect(apply(a, b)).toBe(b);
  });
});
