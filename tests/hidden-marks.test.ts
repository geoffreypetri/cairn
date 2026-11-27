import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { ensureSyntaxTree } from '@codemirror/language';
import { EditorSelection, EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { hiddenMarks } from '../src/editor/hidden-marks';

/** Texte visible quand les marqueurs masqués sont retirés. */
function visible(doc: string, anchor: number, head = anchor): string {
  const state = EditorState.create({
    doc,
    selection: EditorSelection.single(anchor, head),
    extensions: markdown({ base: markdownLanguage }),
  });
  ensureSyntaxTree(state, doc.length, 5000);
  let out = '';
  let pos = 0;
  for (const { from, to } of hiddenMarks(state)) {
    out += doc.slice(pos, from);
    pos = to;
  }
  return out + doc.slice(pos);
}

const doc = 'un **gras** et _italique_ fin';
//           0123456789012345678901234567

describe('hiddenMarks', () => {
  it('masque tous les marqueurs quand le curseur est ailleurs', () => {
    expect(visible(doc, 0)).toBe('un gras et italique fin');
  });

  it('montre les marqueurs du mot où se trouve le curseur', () => {
    expect(visible(doc, 6)).toBe('un **gras** et italique fin');
    expect(visible(doc, 18)).toBe('un gras et _italique_ fin');
  });

  it('montre les marqueurs quand le curseur touche le bord du passage', () => {
    expect(visible(doc, 3)).toBe('un **gras** et italique fin');
    expect(visible(doc, 11)).toBe('un **gras** et italique fin');
    expect(visible(doc, 15)).toBe('un gras et _italique_ fin');
  });

  it('remasque dès que le curseur sort du passage', () => {
    expect(visible(doc, 12)).toBe('un gras et italique fin');
    expect(visible(doc, 2)).toBe('un gras et italique fin');
  });

  it('montre les marqueurs touchés par une sélection', () => {
    expect(visible(doc, 0, 20)).toBe(doc);
  });

  it('gère __ et * ', () => {
    expect(visible('a __b__ *c* d', 0)).toBe('a b c d');
    expect(visible('a __b__ *c* d', 4)).toBe('a __b__ c d');
  });

  it('traite séparément un italique imbriqué dans un gras', () => {
    const nested = 'x **a _b_ c** y';
    expect(visible(nested, 0)).toBe('x a b c y');
    expect(visible(nested, 4)).toBe('x **a b c** y');
    expect(visible(nested, 7)).toBe('x **a _b_ c** y');
  });

  it('ne touche pas aux puces de liste', () => {
    expect(visible('* item\n', 7)).toBe('* item\n');
  });
});
