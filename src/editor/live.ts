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

/**
 * Line decoration carrying the marker width (`--hang`), used for hanging indents:
 * `cm-md-indent` lines wrapped text up with the text after a list marker,
 * `cm-md-outdent` moves heading markers into the left margin on wide screens.
 */
function hangingLine(width: number, className: string) {
  return Decoration.line({ class: className, attributes: { style: `--hang: ${width}ch` } });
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
          const mark = node.node.getChild('HeaderMark');
          const className = `cm-md-h${level}`;
          if (node.name.startsWith('ATX') && mark && mark.from === line.from)
            ranges.push(hangingLine(mark.to + 1 - line.from, `${className} cm-md-outdent`).range(line.from));
          else ranges.push(Decoration.line({ class: className }).range(line.from));
        } else if (node.name === 'ListItem') {
          const line = state.doc.lineAt(node.from);
          const prefix = node.node.getChild('Task')?.getChild('TaskMarker') ?? node.node.getChild('ListMark');
          if (prefix && prefix.from >= line.from && prefix.to <= line.to)
            ranges.push(hangingLine(prefix.to + 1 - line.from, 'cm-md-indent').range(line.from));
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
  '.cm-md-h1': { fontSize: '24px', fontWeight: '700', color: 'var(--strong)' },
  '.cm-md-h2': { fontSize: '17px', fontWeight: '700', color: 'var(--strong)' },
  '.cm-md-h3': { fontWeight: '700', color: 'var(--strong)' },
  '.cm-md-h1 .cm-md-syntax, .cm-md-h2 .cm-md-syntax, .cm-md-h3 .cm-md-syntax': { fontWeight: '400' },
  '.cm-line.cm-md-indent': {
    paddingLeft: 'var(--hang)',
    textIndent: 'calc(-1 * var(--hang))',
  },
  '@media (min-width: 860px)': {
    '.cm-line.cm-md-outdent': {
      marginLeft: 'calc(-1 * var(--hang))',
      paddingLeft: 'var(--hang)',
      textIndent: 'calc(-1 * var(--hang))',
    },
  },
  '.cm-md-strong': { fontWeight: '700', color: 'var(--strong)' },
  '.cm-md-em': { fontStyle: 'italic' },
  '.cm-md-code': { backgroundColor: 'var(--code-bg)', borderRadius: '3px', padding: '1px 0' },
  '.cm-md-task': { cursor: 'pointer' },
  '.cm-md-task:hover': { color: 'var(--accent)' },
  '.cm-md-done': { textDecoration: 'line-through', color: 'var(--muted)' },
});

export const live = [decorations, taskClick, theme];
