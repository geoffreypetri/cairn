import { describe, expect, it } from 'vitest';
import { conflictFileName } from '../src/fs';

describe('conflictFileName', () => {
  it('follows the index.conflict-YYYYMMDD-HHMM.md format', () => {
    expect(conflictFileName(new Date(2026, 0, 5, 9, 7))).toBe('index.conflict-20260105-0907.md');
  });
});
