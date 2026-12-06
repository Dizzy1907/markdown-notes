import { extOf, fileName } from './formats';
import { withImages } from './images';
import { acceptList, buildBackup, fileToNotes, mergeBackup, parseBackup } from './importExport';
import { typeOf, uid } from './notes';
import { KEYS, store } from './storage';
import { renderAll } from './render';
import { $, note, save, state } from './state';

function download(name: string, content: string, type: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function initFiles(): void {
  const file = $<HTMLInputElement>('file');
  file.accept = acceptList();
  $('download').onclick = () => {
    const n = note(),
      ext = extOf(n);
    download(
      `${fileName(n)}.${ext}`,
      typeOf(n) === 'md' ? withImages(n.text, state.images) : n.text,
      ext === 'html' ? 'text/html' : 'text/plain',
    );
  };

  $('backup-menu').onclick = (e) => {
    const kind = (e.target as HTMLElement).closest<HTMLElement>('[data-backup]')?.dataset.backup as
      'json' | 'txt' | 'md' | undefined;
    if (!kind) return;
    const { content, mime } = buildBackup(kind, state.notes, state.images);
    download(`notes-backup-${new Date().toISOString().slice(0, 10)}.${kind}`, content, mime);
    $('backup-menu').hidePopover();
  };

  $('import').onclick = () => file.click();
  file.onchange = async () => {
    let added = 0;
    for (const f of file.files ?? []) {
      const text = await f.text();
      if (text.includes('\0')) {
        alert(`${f.name}: not a text file, skipped`);
        continue;
      }
      const backup = /\.json$/i.test(f.name) ? parseBackup(text) : null;
      if (!backup) {
        // any other text: plain notes or a code block
        for (const n of fileToNotes(f.name, text)) {
          state.notes.push({ id: uid(), updated: Date.now(), ...n });
          added++;
        }
        continue;
      }
      added += mergeBackup(state.notes, state.images, backup);
      if (!store(localStorage, KEYS.images, state.images)) alert('Storage full: some images not imported.');
    }
    file.value = '';
    save();
    renderAll();
    $('status').textContent = `Imported ${added} note(s)`;
  };
}
