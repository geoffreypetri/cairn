import { syntaxTree } from '@codemirror/language';
import type { EditorState, TransactionSpec } from '@codemirror/state';

/** `[ ]` devient `[x]`, `[x]` ou `[X]` devient `[ ]`. */
export function toggleMarker(marker: string): string {
  return marker === '[ ]' ? '[x]' : '[ ]';
}

/** Transaction qui bascule la case à cocher située à `pos`, ou null s'il n'y en a pas. */
export function toggleTaskAt(state: EditorState, pos: number): TransactionSpec | null {
  const node = syntaxTree(state).resolveInner(pos, 1);
  if (node.name !== 'TaskMarker') return null;
  const marker = state.sliceDoc(node.from, node.to);
  return { changes: { from: node.from, to: node.to, insert: toggleMarker(marker) } };
}
