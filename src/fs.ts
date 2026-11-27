const INDEX = 'index.md';
const MODE = { mode: 'readwrite' } as const;

export function isSupported(): boolean {
  return 'showDirectoryPicker' in window;
}

export async function pickDirectory(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return await window.showDirectoryPicker(MODE);
  } catch {
    return null; // picker cancelled
  }
}

export async function hasPermission(dir: FileSystemDirectoryHandle): Promise<boolean> {
  return (await dir.queryPermission(MODE)) === 'granted';
}

export async function requestPermission(dir: FileSystemDirectoryHandle): Promise<boolean> {
  return (await dir.requestPermission(MODE)) === 'granted';
}

/** Content of index.md, or null if it does not exist. */
export async function readIndex(dir: FileSystemDirectoryHandle): Promise<string | null> {
  try {
    const handle = await dir.getFileHandle(INDEX);
    return await (await handle.getFile()).text();
  } catch (e) {
    if ((e as DOMException).name === 'NotFoundError') return null;
    throw e;
  }
}

export async function writeIndex(dir: FileSystemDirectoryHandle, text: string): Promise<void> {
  await writeFile(dir, INDEX, text);
}

export async function writeConflict(dir: FileSystemDirectoryHandle, text: string): Promise<void> {
  await writeFile(dir, conflictFileName(new Date()), text);
}

export function conflictFileName(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const day = `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}`;
  return `index.conflict-${day}-${p(date.getHours())}${p(date.getMinutes())}.md`;
}

async function writeFile(dir: FileSystemDirectoryHandle, name: string, text: string) {
  const handle = await dir.getFileHandle(name, { create: true });
  const stream = await handle.createWritable();
  await stream.write(text);
  await stream.close();
}
