import { describe, expect, it } from 'vitest';
import { createTemplate } from '../src/template';

describe('createTemplate', () => {
  it('uses the folder name as title', () => {
    const { content } = createTemplate('suivi-pv');
    expect(content).toBe('# suivi-pv\n\n**Status**: active\n**Description**: \n');
  });

  it('puts the cursor at the end of the Description line', () => {
    const { content, cursor } = createTemplate('suivi-pv');
    expect(content.slice(0, cursor).endsWith('**Description**: ')).toBe(true);
    expect(content[cursor]).toBe('\n');
  });
});
