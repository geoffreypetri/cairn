import type { Project } from './store';

export interface PickerOptions {
  projects: Project[];
  current: Project;
  onSelect: (project: Project) => void;
  onRemove: (project: Project) => void;
  onOpenFolder: () => void;
}

const chevron =
  '<svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

/** Sélecteur de projet en haut à gauche : nom du projet courant et menu. */
export function createPicker(options: PickerOptions): HTMLElement {
  const root = document.createElement('div');
  root.className = 'picker';

  const toggle = document.createElement('button');
  toggle.className = 'picker-toggle';
  toggle.setAttribute('aria-haspopup', 'menu');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.append(options.current.name, ' ');
  toggle.insertAdjacentHTML('beforeend', chevron);

  const menu = document.createElement('ul');
  menu.className = 'picker-menu';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;

  const items: HTMLElement[] = [];
  const addItem = (label: string, action: () => void, checked = false) => {
    const li = document.createElement('li');
    li.className = 'picker-item';
    li.setAttribute('role', 'menuitem');
    li.tabIndex = -1;
    const check = document.createElement('span');
    check.className = 'picker-check';
    check.textContent = checked ? '✓' : '';
    const name = document.createElement('span');
    name.className = 'picker-name';
    name.textContent = label;
    li.append(check, name);
    li.addEventListener('click', () => {
      close(false);
      action();
    });
    menu.append(li);
    items.push(li);
    return li;
  };

  for (const project of options.projects) {
    const li = addItem(project.name, () => options.onSelect(project), project === options.current);
    const remove = document.createElement('button');
    remove.className = 'picker-remove';
    remove.tabIndex = -1;
    remove.setAttribute('aria-label', `retirer ${project.name}`);
    remove.textContent = '×';
    remove.addEventListener('click', (event) => {
      event.stopPropagation();
      close(false);
      options.onRemove(project);
    });
    li.append(remove);
  }
  const separator = document.createElement('li');
  separator.className = 'picker-separator';
  separator.setAttribute('role', 'separator');
  menu.append(separator);
  addItem('ouvrir un dossier…', options.onOpenFolder);

  const onOutside = (event: MouseEvent) => {
    if (!root.contains(event.target as Node)) close(false);
  };

  function open() {
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    document.addEventListener('mousedown', onOutside);
    const index = options.projects.indexOf(options.current);
    items[Math.max(index, 0)].focus();
  }

  function close(focusToggle: boolean) {
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    document.removeEventListener('mousedown', onOutside);
    if (focusToggle) toggle.focus();
  }

  toggle.addEventListener('click', () => (menu.hidden ? open() : close(true)));
  toggle.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' && menu.hidden) {
      event.preventDefault();
      open();
    }
  });

  menu.addEventListener('keydown', (event) => {
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const step = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length].focus();
    } else if (event.key === 'Enter') {
      items[index]?.click();
    } else if (event.key === 'Escape') {
      close(true);
    } else return;
    event.preventDefault();
  });

  root.append(toggle, menu);
  return root;
}
