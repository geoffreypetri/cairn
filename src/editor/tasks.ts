import { syntaxTree } from '@codemirror/language';
import type { EditorState, TransactionSpec } from '@codemirror/state';

/** `[ ]` becomes `[x]`; `[x]` or `[X]` becomes `[ ]`. */
export function toggleMarker(marker: string): string {
  return marker === '[ ]' ? '[x]' : '[ ]';
}

/** Transaction that toggles the checkbox at `pos`, or null if there is none. */
export function toggleTaskAt(state: EditorState, pos: number): TransactionSpec | null {
  const node = syntaxTree(state).resolveInner(pos, 1);
  if (node.name !== 'TaskMarker') return null;
  const marker = state.sliceDoc(node.from, node.to);
  return { changes: { from: node.from, to: node.to, insert: toggleMarker(marker) } };
}
