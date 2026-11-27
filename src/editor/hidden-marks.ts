import { syntaxTree } from '@codemirror/language';
import type { EditorState } from '@codemirror/state';

export interface Span {
  from: number;
  to: number;
}

/**
 * Marqueurs de gras et d'italique (`**`, `__`, `*`, `_`) à masquer :
 * ceux des passages que ni le curseur ni la sélection ne touchent.
 */
export function hiddenMarks(state: EditorState, from = 0, to = state.doc.length): Span[] {
  const result: Span[] = [];
  const selection = state.selection.ranges;
  syntaxTree(state).iterate({
    from,
    to,
    enter(node) {
      if (node.name !== 'StrongEmphasis' && node.name !== 'Emphasis') return;
      const touched = selection.some((r) => r.from <= node.to && r.to >= node.from);
      if (touched) return;
      for (const mark of node.node.getChildren('EmphasisMark')) {
        result.push({ from: mark.from, to: mark.to });
      }
    },
  });
  return result.sort((a, b) => a.from - b.from);
}
