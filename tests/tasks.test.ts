import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { ensureSyntaxTree } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { toggleMarker, toggleTaskAt } from '../src/editor/tasks';

function stateOf(doc: string) {
  const state = EditorState.create({ doc, extensions: markdown({ base: markdownLanguage }) });
  ensureSyntaxTree(state, doc.length, 5000);
  return state;
}

function toggle(doc: string, pos: number): string | null {
  const state = stateOf(doc);
  const spec = toggleTaskAt(state, pos);
  return spec ? state.update(spec).state.doc.toString() : null;
}

describe('toggleMarker', () => {
  it('checks and unchecks', () => {
    expect(toggleMarker('[ ]')).toBe('[x]');
    expect(toggleMarker('[x]')).toBe('[ ]');
    expect(toggleMarker('[X]')).toBe('[ ]');
  });
});

describe('toggleTaskAt', () => {
  it('checks a task', () => {
    expect(toggle('- [ ] buy bread\n', 3)).toBe('- [x] buy bread\n');
  });

  it('unchecks a task', () => {
    expect(toggle('- [x] done\n', 3)).toBe('- [ ] done\n');
  });

  it('only touches the targeted task', () => {
    expect(toggle('- [ ] one\n- [ ] two\n', 12)).toBe('- [ ] one\n- [x] two\n');
  });

  it('ignores a position outside a checkbox', () => {
    expect(toggle('- [ ] one\n', 7)).toBeNull();
    expect(toggle('plain [ ] text\n', 7)).toBeNull();
  });
});
