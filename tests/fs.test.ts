import { describe, expect, it } from 'vitest';
import { conflictFileName } from '../src/fs';

describe('conflictFileName', () => {
  it('suit le format index.conflit-AAAAMMJJ-HHMM.md', () => {
    expect(conflictFileName(new Date(2026, 0, 5, 9, 7))).toBe('index.conflit-20260105-0907.md');
  });
});
