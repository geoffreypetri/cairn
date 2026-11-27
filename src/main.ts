import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-400-italic.css';
import '@fontsource/ibm-plex-mono/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-700-italic.css';
import './style.css';

import {
  hasPermission,
  isSupported,
  pickDirectory,
  readIndex,
  requestPermission,
  writeIndex,
} from './fs';
import { loadLastId, loadProjects, saveLastId, saveProjects, type Project } from './store';
import { createPicker } from './picker';
import { createTemplate } from './template';
import { createEditor, replaceContent } from './editor/setup';
import { FileSync } from './sync';
import type { EditorView } from '@codemirror/view';

const app = document.getElementById('app')!;

let projects: Project[] = [];
let current: Project | null = null;
let view: EditorView | null = null;
let sync: FileSync | null = null;

async function start() {
  if (!isSupported()) {
    showMessage('Cairn requires Chrome or Edge on desktop.');
    return;
  }
  projects = await loadProjects();
  const lastId = await loadLastId();
  const last = projects.find((p) => p.id === lastId) ?? projects[0];
  if (last) await resume(last);
  else showChoose();
}

/** Reopens a stored project, asking for permission again if needed. */
async function resume(project: Project) {
  if (await hasPermission(project.handle)) {
    await openProject(project);
    return;
  }
  showLink(`resume ${project.name}`, async () => {
    if (await requestPermission(project.handle)) await openProject(project);
  });
}

async function chooseDirectory() {
  const dir = await pickDirectory();
  if (!dir) return;
  let project: Project | undefined;
  for (const p of projects) {
    if (await p.handle.isSameEntry(dir)) project = p;
  }
  if (!project) {
    project = { id: crypto.randomUUID(), name: dir.name, handle: dir };
    projects.push(project);
    await saveProjects(projects);
  }
  await openProject(project);
}

/** Switches to another project from the picker. */
async function switchTo(project: Project) {
  if (project === current) {
    view?.focus();
    return;
  }
  const granted =
    (await hasPermission(project.handle)) || (await requestPermission(project.handle));
  if (granted) await openProject(project);
  else await resume(project);
}

/** Removes a project from the list, without touching the disk. */
async function removeProject(project: Project) {
  projects = projects.filter((p) => p !== project);
  await saveProjects(projects);
  if (project !== current) {
    renderPicker();
    return;
  }
  await closeProject();
  if (projects[0]) await resume(projects[0]);
  else showChoose();
}

async function closeProject() {
  await sync?.flush();
  sync = null;
  view?.destroy();
  view = null;
  current = null;
}

async function openProject(project: Project) {
  // Save the current project first.
  await sync?.flush();
  let text: string | null;
  let cursor = 0;
  try {
    text = await readIndex(project.handle);
    if (text === null) {
      const template = createTemplate(project.name);
      await writeIndex(project.handle, template.content);
      text = template.content;
      cursor = template.cursor;
    }
  } catch {
    // Folder missing or unreadable: go back to choosing a folder.
    showChoose();
    return;
  }
  current = project;
  await saveLastId(project.id);
  showEditor(text, cursor);
}

function showEditor(text: string, cursor: number) {
  const project = current!;
  view?.destroy();
  const container = document.createElement('div');
  container.className = 'editor';
  app.replaceChildren(container);
  renderPicker();
  view = createEditor(container, text, cursor, () => sync?.schedule());
  const editor = view;
  sync = new FileSync(
    project.handle,
    text,
    () => editor.state.doc.toString(),
    (diskText) => replaceContent(editor, diskText),
  );
}

function renderPicker() {
  if (!current) return;
  const picker = createPicker({
    projects,
    current,
    onSelect: switchTo,
    onRemove: removeProject,
    onOpenFolder: chooseDirectory,
  });
  app.querySelector('.picker')?.remove();
  app.append(picker);
}

// Save as soon as the page loses focus or closes.
window.addEventListener('blur', () => sync?.flush());
window.addEventListener('pagehide', () => sync?.flush());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') sync?.flush();
  else sync?.checkDisk();
});

// Pick up changes made in another tool.
window.addEventListener('focus', () => sync?.checkDisk());

function showChoose() {
  showLink('select a folder', chooseDirectory);
}

function showLink(label: string, onClick: () => void) {
  const button = document.createElement('button');
  button.className = 'link';
  button.textContent = label;
  button.addEventListener('click', onClick);
  app.replaceChildren(centered(button));
}

function showMessage(text: string) {
  const p = document.createElement('p');
  p.textContent = text;
  app.replaceChildren(centered(p));
}

function centered(child: HTMLElement): HTMLElement {
  const div = document.createElement('div');
  div.className = 'center';
  div.append(child);
  return div;
}

start();
