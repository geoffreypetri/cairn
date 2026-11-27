import { Prec } from '@codemirror/state';
import { keymap, type EditorView } from '@codemirror/view';

const EMPTY_ITEM = /^\s*([-*+]|\d+[.)])( +\[[ xX]\])?\s*$/;

/** True when the line is a list item or task with nothing after its marker. */
export function isEmptyListItem(text: string): boolean {
  return EMPTY_ITEM.test(text);
}

/** Enter on an empty list item clears its marker: the line becomes plain text. */
function exitEmptyListItem(view: EditorView): boolean {
  const { state } = view;
  if (state.selection.ranges.length > 1 || !state.selection.main.empty) return false;
  const line = state.doc.lineAt(state.selection.main.head);
  if (!isEmptyListItem(line.text)) return false;
  view.dispatch({
    changes: { from: line.from, to: line.to, insert: '' },
    selection: { anchor: line.from },
    userEvent: 'delete',
  });
  return true;
}

export const listKeymap = Prec.high(keymap.of([{ key: 'Enter', run: exitEmptyListItem }]));
