import { localDay, plural, showDay } from '../lib/format';
import { progress } from '../lib/progress';
import { BackupError, createBackup, readBackup } from '../lib/progress/backup';
import type { ProgressData } from '../lib/progress/types';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const lessonTotal = Number($('.totals').dataset.lessons);
const file = $<HTMLInputElement>('#file');

let pending: ProgressData | null = null;

async function refresh() {
  const data = await progress.exportAll();
  $('#lessons-done').textContent = data.lessons.length
    ? `${data.lessons.length} of ${lessonTotal} lessons finished`
    : 'No lessons finished yet';
  $('#tasks-done').textContent = data.tasks.length
    ? `${plural(data.tasks.length, 'gym task')} done`
    : 'No gym tasks done yet';
  $('#workouts-done').textContent = data.workouts.length
    ? `${plural(data.workouts.length, 'exercise')} logged`
    : 'No workouts logged yet';
  const lastBackup = await progress.lastBackup();
  if (lastBackup) {
    $('#last-backup').textContent = `Last backup: ${showDay(localDay(new Date(lastBackup)))}`;
  }
}

$('#save').addEventListener('click', async () => {
  const contents = createBackup(await progress.exportAll());
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  link.download = `selffitness-backup-${localDay()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  await progress.markBackup();
  await refresh();
});

function closeConfirm() {
  pending = null;
  file.value = '';
  $('#confirm').hidden = true;
}

file.addEventListener('change', async () => {
  const chosen = file.files?.[0];
  if (!chosen) return;
  const contents = await chosen.text();
  closeConfirm();
  $('#problem').hidden = true;
  $('#restored').textContent = '';
  try {
    pending = readBackup(contents);
    $('#contents').textContent =
      `This backup has ${plural(pending.lessons.length, 'finished lesson')}, ` +
      `${plural(pending.tasks.length, 'gym task')} and ${plural(pending.workouts.length, 'logged exercise')}.`;
    $('#confirm').hidden = false;
    $('#confirm').focus();
  } catch (error) {
    if (!(error instanceof BackupError)) throw error;
    $('#problem').textContent = error.message;
    $('#problem').hidden = false;
  }
});

$('#cancel').addEventListener('click', closeConfirm);
$('#replace').addEventListener('click', async () => {
  if (!pending) return;
  await progress.replaceAll(pending);
  closeConfirm();
  $('#restored').textContent = 'Backup restored.';
  await refresh();
});

await refresh();
