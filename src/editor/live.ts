import { syntaxTree } from '@codemirror/language';
import type { Range } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  ViewPlugin,
  type DecorationSet,
  type ViewUpdate,
} from '@codemirror/view';
import { hiddenMarks } from './hidden-marks';
import { toggleTaskAt } from './tasks';

const syntax = Decoration.mark({ class: 'cm-md-syntax' });
const marks: Record<string, Decoration> = {
  ATXHeading1: Decoration.mark({ class: 'cm-md-h1' }),
  SetextHeading1: Decoration.mark({ class: 'cm-md-h1' }),
  ATXHeading2: Decoration.mark({ class: 'cm-md-h2' }),
  SetextHeading2: Decoration.mark({ class: 'cm-md-h2' }),
  ATXHeading3: Decoration.mark({ class: 'cm-md-h3' }),
  ATXHeading4: Decoration.mark({ class: 'cm-md-h3' }),
  ATXHeading5: Decoration.mark({ class: 'cm-md-h3' }),
  ATXHeading6: Decoration.mark({ class: 'cm-md-h3' }),
  StrongEmphasis: Decoration.mark({ class: 'cm-md-strong' }),
  Emphasis: Decoration.mark({ class: 'cm-md-em' }),
  InlineCode: Decoration.mark({ class: 'cm-md-code' }),
};
const syntaxNodes = new Set([
  'HeaderMark',
  'ListMark',
  'QuoteMark',
  'CodeMark',
  'CodeInfo',
  'EmphasisMark',
]);
const taskMarker = Decoration.mark({ class: 'cm-md-syntax cm-md-task' });
const taskDone = Decoration.mark({ class: 'cm-md-done' });
const hidden = Decoration.replace({});

function build(view: EditorView): DecorationSet {
  const ranges: Range<Decoration>[] = [];
  const { state } = view;
  for (const { from, to } of view.visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter(node) {
        const mark = marks[node.name];
        if (mark) ranges.push(mark.range(node.from, node.to));
        else if (syntaxNodes.has(node.name)) ranges.push(syntax.range(node.from, node.to));
        else if (node.name === 'TaskMarker') {
          ranges.push(taskMarker.range(node.from, node.to));
          const checked = state.sliceDoc(node.from, node.to) !== '[ ]';
          const task = node.node.parent;
          if (checked && task && task.to > node.to) ranges.push(taskDone.range(node.to, task.to));
        }
      },
    });
    for (const mark of hiddenMarks(state, from, to)) ranges.push(hidden.range(mark.from, mark.to));
  }
  return Decoration.set(ranges, true);
}

const decorations = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = build(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.selectionSet || update.viewportChanged || syntaxTree(update.startState) !== syntaxTree(update.state))
        this.decorations = build(update.view);
    }
  },
  { decorations: (v) => v.decorations },
);

const taskClick = EditorView.domEventHandlers({
  mousedown(event, view) {
    const target = event.target as HTMLElement;
    if (!target.closest('.cm-md-task')) return false;
    const pos = view.posAtDOM(target);
    const spec = toggleTaskAt(view.state, pos);
    if (!spec) return false;
    view.dispatch(spec);
    event.preventDefault();
    return true;
  },
});

const theme = EditorView.theme({
  '.cm-md-syntax': { color: 'var(--syntax)' },
  '.cm-md-h1': { fontSize: '24px', fontWeight: '700', color: 'var(--strong)' },
  '.cm-md-h2': { fontSize: '17px', fontWeight: '700', color: 'var(--strong)' },
  '.cm-md-h3': { fontWeight: '700', color: 'var(--strong)' },
  '.cm-md-strong': { fontWeight: '700', color: 'var(--strong)' },
  '.cm-md-em': { fontStyle: 'italic' },
  '.cm-md-code': { backgroundColor: 'var(--code-bg)', borderRadius: '2px' },
  '.cm-md-task': { cursor: 'pointer' },
  '.cm-md-task:hover': { color: 'var(--accent)' },
  '.cm-md-done': { textDecoration: 'line-through', color: 'var(--muted)' },
});

export const live = [decorations, taskClick, theme];
