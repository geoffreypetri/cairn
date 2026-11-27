import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { EditorState, Transaction } from '@codemirror/state';
import { drawSelection, EditorView, keymap } from '@codemirror/view';
import { minimalChange } from '../diff';
import { listKeymap } from './lists';
import { live } from './live';

const theme = EditorView.theme({
  '&': { height: '100%', color: 'var(--text)', backgroundColor: 'var(--bg)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'inherit', lineHeight: '1.85', padding: '0 24px' },
  '.cm-content': {
    width: '100%',
    maxWidth: '680px',
    margin: '0 auto',
    padding: '120px 0 40vh',
    caretColor: 'var(--accent)',
  },
  '.cm-line': { padding: '0' },
  '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--accent)', borderRadius: '1px' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
    { backgroundColor: 'var(--selection)' },
});

export function createEditor(
  parent: HTMLElement,
  text: string,
  cursor: number,
  onChange: () => void,
): EditorView {
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: text,
      selection: { anchor: cursor },
      extensions: [
        history(),
        drawSelection(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        listKeymap,
        markdown({ base: markdownLanguage }),
        live,
        EditorView.lineWrapping,
        theme,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChange();
        }),
      ],
    }),
  });
  view.focus();
  return view;
}

/** Replaces the editor content, keeping the cursor in place when possible. */
export function replaceContent(view: EditorView, text: string) {
  view.dispatch({
    changes: minimalChange(view.state.doc.toString(), text),
    annotations: Transaction.addToHistory.of(false),
  });
}
