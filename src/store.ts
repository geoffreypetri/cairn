import { get, set } from 'idb-keyval';

export interface Project {
  id: string;
  name: string;
  handle: FileSystemDirectoryHandle;
}

const PROJECTS = 'projects';
const LAST = 'lastProjectId';

export async function loadProjects(): Promise<Project[]> {
  return (await get<Project[]>(PROJECTS)) ?? [];
}

export async function saveProjects(projects: Project[]): Promise<void> {
  await set(PROJECTS, projects);
}

export async function loadLastId(): Promise<string | undefined> {
  return get<string>(LAST);
}

export async function saveLastId(id: string): Promise<void> {
  await set(LAST, id);
}
