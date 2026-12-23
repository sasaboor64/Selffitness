import { localDay, showDay, showSet } from '../lib/format';
import { keepProgress, progress } from '../lib/progress';
import type { Workout, WorkoutSet } from '../lib/progress/types';
import { nextStep, nextStepAdvice } from '../lib/progression';

interface ExerciseOption {
  id: string;
  name: string;
  bodyweight: boolean;
}

/** Ask for a backup once this many workouts exist only on this device. */
const UNSAVED_LIMIT = 5;

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const form = $<HTMLFormElement>('#log');
const exerciseInput = $<HTMLInputElement>('#exercise');
const dateInput = $<HTMLInputElement>('#date');
const setList = $<HTMLOListElement>('#sets');
const removeButton = $<HTMLButtonElement>('#remove-set');
const history = $<HTMLUListElement>('#history');
const options: ExerciseOption[] = JSON.parse(form.dataset.exercises!);

let workouts: Workout[] = [];

const typedName = () => exerciseInput.value.trim();
const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const findOption = () => options.find((option) => sameName(option.name, typedName()));
const rowInputs = (row: Element) => [...row.querySelectorAll('input')] as [HTMLInputElement, HTMLInputElement, HTMLInputElement];

function addRow(values?: { weight: string; reps: string }) {
  const row = $<HTMLTemplateElement>('#set-row').content.cloneNode(true) as DocumentFragment;
  const number = setList.children.length + 1;
  row.querySelector('.number')!.textContent = String(number);
  const [weight, reps, left] = rowInputs(row.firstElementChild!);
  weight.setAttribute('aria-label', `Set ${number} weight in kilograms`);
  reps.setAttribute('aria-label', `Set ${number} reps`);
  left.setAttribute('aria-label', `Set ${number} good reps left, optional`);
  if (values) {
    weight.value = values.weight;
    reps.value = values.reps;
  }
  setList.append(row);
  removeButton.hidden = setList.children.length < 2;
}

function resetRows() {
  setList.replaceChildren();
  const weight = findOption()?.bodyweight ? '0' : '';
  addRow({ weight, reps: '' });
  addRow({ weight, reps: '' });
}

function readSets(): WorkoutSet[] {
  return [...setList.children].map((row) => {
    const [weight, reps, left] = rowInputs(row);
    return {
      weightKg: weight.valueAsNumber,
      reps: reps.valueAsNumber,
      repsLeft: left.value === '' ? null : left.valueAsNumber,
    };
  });
}

function showLastTime() {
  const last = workouts.find((workout) => sameName(workout.exerciseName, typedName()));
  $('#last-time').hidden = !last;
  if (!last) return;
  $('#last-sets').textContent = `${last.sets.map(showSet).join(', ')} (${showDay(last.date)})`;
  const step = nextStep(last.sets);
  $('#advice').textContent = step ? nextStepAdvice[step] : '';
}

function exerciseChanged() {
  showLastTime();
  // Prefill bodyweight exercises, but never overwrite something the user typed.
  const bodyweight = findOption()?.bodyweight;
  for (const row of setList.children) {
    const [weight] = rowInputs(row);
    if (bodyweight && weight.value === '') weight.value = '0';
  }
}

function historyItem(workout: Workout): HTMLLIElement {
  const item = document.createElement('li');
  const title = document.createElement('p');
  const name = document.createElement('strong');
  name.textContent = workout.exerciseName;
  title.append(name, `, ${showDay(workout.date)}`);
  const sets = document.createElement('p');
  sets.className = 'soft';
  sets.textContent = workout.sets.map(showSet).join(', ');
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'link-button';
  remove.textContent = 'Delete';
  remove.setAttribute('aria-label', `Delete ${workout.exerciseName}, ${showDay(workout.date)}`);
  remove.addEventListener('click', () => deleteWorkout(workout));
  item.append(title, sets, remove);
  return item;
}

async function refresh() {
  workouts = (await progress.workouts()).sort(
    (a, b) => b.date.localeCompare(a.date) || b.loggedAt.localeCompare(a.loggedAt),
  );
  history.replaceChildren(...workouts.map(historyItem));
  $('#empty').hidden = workouts.length > 0;
  const lastBackup = await progress.lastBackup();
  const unsaved = workouts.filter((workout) => !lastBackup || workout.loggedAt > lastBackup);
  $('#backup-note').hidden = unsaved.length < UNSAVED_LIMIT;
  showLastTime();
}

async function deleteWorkout(workout: Workout) {
  await progress.deleteWorkout(workout.id);
  await refresh();
  const undo = document.createElement('button');
  undo.type = 'button';
  undo.className = 'link-button';
  undo.textContent = 'Undo';
  undo.addEventListener('click', async () => {
    await progress.saveWorkout(workout);
    $('#undo').replaceChildren();
    await refresh();
  });
  $('#undo').replaceChildren(`${workout.exerciseName} deleted. `, undo);
  undo.focus();
}

exerciseInput.addEventListener('input', exerciseChanged);
$('#add-set').addEventListener('click', () => {
  const lastRow = setList.lastElementChild;
  const [weight, reps] = lastRow ? rowInputs(lastRow) : [];
  addRow({ weight: weight?.value ?? '', reps: reps?.value ?? '' });
});
removeButton.addEventListener('click', () => {
  setList.lastElementChild?.remove();
  removeButton.hidden = setList.children.length < 2;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const option = findOption();
  const exerciseName = option?.name ?? typedName();
  if (!exerciseName) {
    exerciseInput.value = '';
    exerciseInput.reportValidity();
    return;
  }
  await progress.saveWorkout({
    id: crypto.randomUUID(),
    date: dateInput.value,
    loggedAt: new Date().toISOString(),
    exerciseId: option?.id ?? null,
    exerciseName,
    sets: readSets(),
  });
  exerciseInput.value = '';
  resetRows();
  $('#undo').replaceChildren();
  $('#saved').textContent = `${exerciseName} saved.`;
  await refresh();
  void keepProgress();
});

const requested = new URLSearchParams(location.search).get('exercise');
exerciseInput.value = options.find((option) => option.id === requested)?.name ?? '';
dateInput.value = localDay();
dateInput.max = localDay();
resetRows();
form.querySelector<HTMLButtonElement>('[type=submit]')!.disabled = false;
await refresh();
