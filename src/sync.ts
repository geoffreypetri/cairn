import { readIndex, writeConflict, writeIndex } from './fs';

const DELAY = 500;

/**
 * Keeps index.md and the editor in sync: saves 500 ms after the last
 * keystroke, reloads changes made by another tool, and sets the disk
 * version aside when there is a conflict.
 */
export class FileSync {
  /** Last known content on disk. */
  private diskText: string;
  private timer: number | undefined;
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private dir: FileSystemDirectoryHandle,
    initialText: string,
    private getText: () => string,
    private onReload: (text: string) => void,
  ) {
    this.diskText = initialText;
  }

  schedule() {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.flush(), DELAY);
  }

  /** Saves right away if the text has changed. */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    return this.enqueue(() => this.save());
  }

  /** Re-reads index.md and picks up changes made elsewhere. */
  checkDisk(): Promise<void> {
    return this.enqueue(() => this.check());
  }

  // Disk accesses run one after another.
  private enqueue(task: () => Promise<void>): Promise<void> {
    this.queue = this.queue.then(task).catch((e) => console.error(e));
    return this.queue;
  }

  private async save() {
    const text = this.getText();
    if (text === this.diskText) return;
    const disk = await readIndex(this.dir);
    if (disk !== null && disk !== this.diskText && disk !== text) {
      // The file changed on disk while editing: keep the local version.
      await writeConflict(this.dir, disk);
    }
    await writeIndex(this.dir, text);
    this.diskText = text;
  }

  private async check() {
    const disk = await readIndex(this.dir);
    if (disk === null || disk === this.diskText) return;
    if (this.getText() !== this.diskText) {
      await this.save(); // pending local change: conflict
      return;
    }
    this.diskText = disk;
    this.onReload(disk);
  }
}
