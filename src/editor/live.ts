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
  StrongEmphasis: Decoration.mark({ class: 'cm-md-strong' }),
  Emphasis: Decoration.mark({ class: 'cm-md-em' }),
  InlineCode: Decoration.mark({ class: 'cm-md-code' }),
};
const headingLevels: Record<string, number> = {
  ATXHeading1: 1,
  ATXHeading2: 2,
  ATXHeading3: 3,
  ATXHeading4: 3,
  ATXHeading5: 3,
  ATXHeading6: 3,
  SetextHeading1: 1,
  SetextHeading2: 2,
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

const headingLines: Record<number, Decoration> = {
  1: Decoration.line({ class: 'cm-md-h1' }),
  2: Decoration.line({ class: 'cm-md-h2' }),
  3: Decoration.line({ class: 'cm-md-h3' }),
};

/** Hanging indent of `width` characters: wrapped lines align with the text after a list marker. */
function hangingLine(width: number) {
  return Decoration.line({ class: 'cm-md-indent', attributes: { style: `--hang: ${width}ch` } });
}

function build(view: EditorView): DecorationSet {
  const ranges: Range<Decoration>[] = [];
  const { state } = view;
  for (const { from, to } of view.visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter(node) {
        const level = headingLevels[node.name];
        if (level) {
          const line = state.doc.lineAt(node.from);
          ranges.push(headingLines[level].range(line.from));
        } else if (node.name === 'FencedCode') {
          const first = state.doc.lineAt(node.from).number;
          const last = state.doc.lineAt(node.to).number;
          for (let n = first; n <= last; n++) {
            const edge = n === first ? ' cm-md-block-first' : n === last ? ' cm-md-block-last' : '';
            ranges.push(Decoration.line({ class: 'cm-md-block' + edge }).range(state.doc.line(n).from));
          }
        } else if (node.name === 'ListItem') {
          const line = state.doc.lineAt(node.from);
          const prefix = node.node.getChild('Task')?.getChild('TaskMarker') ?? node.node.getChild('ListMark');
          if (prefix && prefix.from >= line.from && prefix.to <= line.to)
            ranges.push(hangingLine(prefix.to + 1 - line.from).range(line.from));
        }

        const mark = marks[node.name];
        if (mark) ranges.push(mark.range(node.from, node.to));
        else if (syntaxNodes.has(node.name)) ranges.push(syntax.range(node.from, node.to));
        else if (node.name === 'TaskMarker') {
          ranges.push(taskMarker.range(node.from, node.to));
          const checked = state.sliceDoc(node.from, node.to) !== '[ ]';
          const task = node.node.parent;
          let start = node.to;
          while (task && start < task.to && state.sliceDoc(start, start + 1) === ' ') start++;
          if (checked && task && task.to > start) ranges.push(taskDone.range(start, task.to));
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
  '.cm-md-h1': { fontSize: '24px', fontWeight: '600', color: 'var(--strong)' },
  '.cm-md-h2': { fontSize: '17px', fontWeight: '600', color: 'var(--strong)' },
  '.cm-md-h3': { fontWeight: '600', color: 'var(--strong)' },
  '.cm-md-h1 .cm-md-syntax, .cm-md-h2 .cm-md-syntax, .cm-md-h3 .cm-md-syntax': { fontWeight: '400' },
  '.cm-line.cm-md-indent': {
    paddingLeft: 'var(--hang)',
    textIndent: 'calc(-1 * var(--hang))',
  },
  '.cm-md-strong': { fontWeight: '600', color: 'var(--strong)' },
  '.cm-md-em': { fontStyle: 'italic' },
  '.cm-md-code': { backgroundColor: 'var(--code-bg)', borderRadius: '5px', padding: '2px 3px' },
  '.cm-line.cm-md-block': { backgroundColor: 'var(--code-bg)', padding: '0 14px' },
  '.cm-line.cm-md-block-first': { borderRadius: '8px 8px 0 0', paddingTop: '4px' },
  '.cm-line.cm-md-block-last': { borderRadius: '0 0 8px 8px', paddingBottom: '4px' },
  '.cm-md-task': { cursor: 'pointer', borderRadius: '4px', transition: 'color 120ms' },
  '.cm-md-task:hover': { color: 'var(--accent)' },
  '.cm-md-done': {
    textDecoration: 'line-through',
    textDecorationColor: 'var(--syntax)',
    color: 'var(--muted)',
  },
});

export const live = [decorations, taskClick, theme];
