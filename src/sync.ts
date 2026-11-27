import { writeIndex } from './fs';

const DELAY = 500;

/** Enregistre le texte de l'éditeur dans index.md, 500 ms après la dernière frappe. */
export class FileSync {
  /** Dernier contenu connu sur le disque. */
  private diskText: string;
  private timer: number | undefined;
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private dir: FileSystemDirectoryHandle,
    initialText: string,
    private getText: () => string,
  ) {
    this.diskText = initialText;
  }

  schedule() {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.flush(), DELAY);
  }

  /** Enregistre tout de suite si le texte a changé. Les écritures sont faites l'une après l'autre. */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    this.queue = this.queue.then(() => this.save()).catch(() => {});
    return this.queue;
  }

  private async save() {
    const text = this.getText();
    if (text === this.diskText) return;
    await writeIndex(this.dir, text);
    this.diskText = text;
  }
}
