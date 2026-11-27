import { describe, expect, it } from 'vitest';
import { isEmptyListItem } from '../src/editor/lists';

describe('isEmptyListItem', () => {
  it('detects empty items and tasks', () => {
    for (const text of ['- ', '-', '* ', '+ ', '1. ', '12) ', '- [ ] ', '- [x]', '  - [ ] '])
      expect(isEmptyListItem(text)).toBe(true);
  });

  it('ignores items with content and plain text', () => {
    for (const text of ['- one', '- [ ] one', '1. one', '', 'text', '-- ', '[ ] '])
      expect(isEmptyListItem(text)).toBe(false);
  });
});
