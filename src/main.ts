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
import { createTemplate } from './template';

const app = document.getElementById('app')!;

let projects: Project[] = [];
let current: Project | null = null;

async function start() {
  if (!isSupported()) {
    showMessage('Cairn nécessite Chrome ou Edge sur ordinateur.');
    return;
  }
  projects = await loadProjects();
  const lastId = await loadLastId();
  const last = projects.find((p) => p.id === lastId) ?? projects[0];
  if (last) await resume(last);
  else showChoose();
}

/** Rouvre un projet mémorisé, en redemandant la permission si besoin. */
async function resume(project: Project) {
  if (await hasPermission(project.handle)) {
    await openProject(project);
    return;
  }
  showLink(`reprendre ${project.name}`, async () => {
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

async function openProject(project: Project) {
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
    // Dossier introuvable ou illisible : on revient au choix d'un dossier.
    showChoose();
    return;
  }
  current = project;
  await saveLastId(project.id);
  showEditor(text, cursor);
}

function showEditor(text: string, _cursor: number) {
  const pre = document.createElement('pre');
  pre.textContent = text;
  app.replaceChildren(pre);
  void current;
}

function showChoose() {
  showLink('sélectionner un dossier', chooseDirectory);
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
