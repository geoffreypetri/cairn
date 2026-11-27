import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { ensureSyntaxTree } from '@codemirror/language';
import { EditorSelection, EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { hiddenMarks } from '../src/editor/hidden-marks';

/** Visible text once hidden markers are removed. */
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

const doc = 'an **bold** or _emphasis_ end';
//           0123456789012345678901234567

describe('hiddenMarks', () => {
  it('hides every marker when the cursor is elsewhere', () => {
    expect(visible(doc, 0)).toBe('an bold or emphasis end');
  });

  it('shows the markers of the span under the cursor', () => {
    expect(visible(doc, 6)).toBe('an **bold** or emphasis end');
    expect(visible(doc, 18)).toBe('an bold or _emphasis_ end');
  });

  it('shows the markers when the cursor touches the span edge', () => {
    expect(visible(doc, 3)).toBe('an **bold** or emphasis end');
    expect(visible(doc, 11)).toBe('an **bold** or emphasis end');
    expect(visible(doc, 15)).toBe('an bold or _emphasis_ end');
  });

  it('hides them again once the cursor leaves the span', () => {
    expect(visible(doc, 12)).toBe('an bold or emphasis end');
    expect(visible(doc, 2)).toBe('an bold or emphasis end');
  });

  it('shows the markers touched by a selection', () => {
    expect(visible(doc, 0, 20)).toBe(doc);
  });

  it('handles __ and *', () => {
    expect(visible('a __b__ *c* d', 0)).toBe('a b c d');
    expect(visible('a __b__ *c* d', 4)).toBe('a __b__ c d');
  });

  it('treats italic nested in bold separately', () => {
    const nested = 'x **a _b_ c** y';
    expect(visible(nested, 0)).toBe('x a b c y');
    expect(visible(nested, 4)).toBe('x **a b c** y');
    expect(visible(nested, 7)).toBe('x **a _b_ c** y');
  });

  it('leaves list bullets alone', () => {
    expect(visible('* item\n', 7)).toBe('* item\n');
  });
});
