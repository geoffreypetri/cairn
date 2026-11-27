import { readIndex, writeConflict, writeIndex } from './fs';

const DELAY = 500;

/**
 * Garde index.md et l'éditeur synchronisés :
 * enregistre 500 ms après la dernière frappe, recharge les modifications
 * faites par un autre outil, et met de côté la version du disque en cas de conflit.
 */
export class FileSync {
  /** Dernier contenu connu sur le disque. */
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

  /** Enregistre tout de suite si le texte a changé. */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    return this.enqueue(() => this.save());
  }

  /** Relit index.md et reprend les modifications faites ailleurs. */
  checkDisk(): Promise<void> {
    return this.enqueue(() => this.check());
  }

  // Les accès au disque sont faits l'un après l'autre.
  private enqueue(task: () => Promise<void>): Promise<void> {
    this.queue = this.queue.then(task).catch((e) => console.error(e));
    return this.queue;
  }

  private async save() {
    const text = this.getText();
    if (text === this.diskText) return;
    const disk = await readIndex(this.dir);
    if (disk !== null && disk !== this.diskText && disk !== text) {
      // Le fichier a changé sur le disque pendant qu'on éditait : on garde la version locale.
      await writeConflict(this.dir, disk);
    }
    await writeIndex(this.dir, text);
    this.diskText = text;
  }

  private async check() {
    const disk = await readIndex(this.dir);
    if (disk === null || disk === this.diskText) return;
    if (this.getText() !== this.diskText) {
      await this.save(); // modification locale en attente : conflit
      return;
    }
    this.diskText = disk;
    this.onReload(disk);
  }
}
