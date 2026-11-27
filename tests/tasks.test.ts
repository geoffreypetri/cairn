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
  it('coche et décoche', () => {
    expect(toggleMarker('[ ]')).toBe('[x]');
    expect(toggleMarker('[x]')).toBe('[ ]');
    expect(toggleMarker('[X]')).toBe('[ ]');
  });
});

describe('toggleTaskAt', () => {
  it('coche une tâche', () => {
    expect(toggle('- [ ] acheter du pain\n', 3)).toBe('- [x] acheter du pain\n');
  });

  it('décoche une tâche', () => {
    expect(toggle('- [x] fait\n', 3)).toBe('- [ ] fait\n');
  });

  it('ne touche qu’à la tâche visée', () => {
    expect(toggle('- [ ] un\n- [ ] deux\n', 12)).toBe('- [ ] un\n- [x] deux\n');
  });

  it('ignore une position hors case', () => {
    expect(toggle('- [ ] un\n', 7)).toBeNull();
    expect(toggle('texte [ ] libre\n', 7)).toBeNull();
  });
});
