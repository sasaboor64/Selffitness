import { expect, test, type Page } from '@playwright/test';

async function passQuiz(page: Page) {
  await page.locator('form[data-question]').first().waitFor();
  for (const form of await page.locator('form[data-question]').all()) {
    const answer = await form.getAttribute('data-answer');
    await form.locator(`input[value="${answer}"]`).check();
    await form.getByRole('button').click();
  }
  await expect(page.getByRole('heading', { name: /Lesson finished/ })).toBeVisible();
}

async function logWorkout(page: Page, exercise: string, sets: [weight: string, reps: string][]) {
  await page.getByLabel('Exercise').fill(exercise);
  for (const [index, [weight, reps]] of sets.entries()) {
    await page.getByLabel(`Set ${index + 1} weight in kilograms`).fill(weight);
    await page.getByLabel(`Set ${index + 1} reps`).fill(reps);
  }
  await page.getByRole('button', { name: 'Save workout' }).click();
  await expect(page.getByText(`${exercise} saved.`)).toBeVisible();
}

test('a wrong answer explains itself and can be retried', async ({ page }) => {
  await page.goto('lessons/sets-reps-and-rest/');
  const form = page.locator('form[data-question="srr-read-plan"]');
  await form.getByLabel('10 sets of 3 reps').check();
  await form.getByRole('button', { name: 'Check answer' }).click();
  await expect(form.getByText('Not quite.')).toBeVisible();
  await form.getByLabel('3 sets of 10 reps').check();
  await form.getByRole('button', { name: 'Try again' }).click();
  await expect(form.getByText('Correct.', { exact: true })).toBeVisible();
  await expect(page.locator('#finish')).toBeHidden();
});

test('finishing a lesson loads a plate and moves on to the next lesson', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Start lesson 1' }).click();
  await passQuiz(page);
  await page.getByLabel('I did this').check();
  await expect(page.getByText('Saved to your progress.')).toBeVisible();
  await page.goto('./');
  await expect(page.getByText('Training basics: 1 of 3 lessons finished')).toBeVisible();
  await expect(page.locator('.hero .loaded')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Start lesson 2' })).toBeVisible();
  await page.goto('lessons/sets-reps-and-rest/');
  await expect(page.getByLabel('I did this')).toBeChecked();
});

test('finishing a module moves the home page on to nutrition', async ({ page }) => {
  for (const id of ['sets-reps-and-rest', 'choose-the-right-weight', 'progress-from-your-log']) {
    await page.goto(`lessons/${id}/`);
    await passQuiz(page);
  }
  await page.getByRole('link', { name: 'Next: What food does for training' }).click();
  await expect(page.getByText('This is general advice for healthy adults.')).toBeVisible();
  await page.goto('./');
  await expect(page.getByText('Eating for training: 0 of 6 lessons finished')).toBeVisible();
  await expect(page.locator('.hero .bar:visible')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Start lesson 1' })).toHaveAttribute('href', /what-food-does/);
});

test('the protein calculator turns body weight into a daily range', async ({ page }) => {
  await page.goto('lessons/set-your-protein/');
  await page.getByLabel('Your body weight, kg').fill('70');
  await page.getByRole('button', { name: 'Show my range' }).click();
  await expect(page.getByText('Aim for 100 to 140 g of protein a day.')).toBeVisible();
});

test('the log remembers last time and says what to do next', async ({ page }) => {
  await page.goto('log/');
  await logWorkout(page, 'Machine chest press', [['20', '12'], ['20', '12']]);
  await page.getByLabel('Exercise').fill('machine chest press');
  await expect(page.locator('#last-time')).toContainText('20 kg × 12, 20 kg × 12');
  await expect(page.locator('#last-time')).toContainText('Add the smallest weight');
});

test('a deleted workout can be brought back', async ({ page }) => {
  await page.goto('log/');
  await logWorkout(page, '<b>Cable row</b>', [['12.5', '10'], ['12.5', '9']]);
  await page.getByRole('button', { name: /^Delete/ }).click();
  await expect(page.getByText('Nothing here yet')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#history')).toContainText('<b>Cable row</b>');
});

test('a backup restores fully in a second browser', async ({ page, browser }) => {
  await page.goto('lessons/choose-the-right-weight/');
  await passQuiz(page);
  await page.goto('log/');
  await logWorkout(page, 'Push-up', [['0', '12'], ['0', '10']]);
  await page.goto('progress/');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save a backup' }).click();
  const path = await (await download).path();

  const context = await browser.newContext();
  const second = await context.newPage();
  await second.goto(page.url());
  await second.getByLabel('Choose a backup file').setInputFiles(path);
  await expect(second.locator('#contents')).toHaveText(
    'This backup has 1 finished lesson, 0 gym tasks and 1 logged exercise.',
  );
  await second.getByRole('button', { name: 'Replace my progress' }).click();
  await expect(second.getByText('Backup restored.')).toBeVisible();
  await expect(second.getByText('1 of 9 lessons finished')).toBeVisible();
  await expect(second.getByText('1 exercise logged')).toBeVisible();
  await context.close();
});

test('a file that is not a backup is refused', async ({ page }) => {
  await page.goto('progress/');
  await page.getByLabel('Choose a backup file').setInputFiles({
    name: 'photo.json',
    mimeType: 'application/json',
    buffer: Buffer.from('nope'),
  });
  await expect(page.getByRole('alert')).toContainText('not a backup');
});

test('the whole app works with no signal', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve));
    }
  });
  await context.setOffline(true);
  await page.getByRole('link', { name: 'Start lesson 1' }).click();
  await passQuiz(page);
  await page.goto('exercises/push-up/');
  await page.getByRole('link', { name: 'Log this exercise' }).click();
  await expect(page.getByLabel('Exercise')).toHaveValue('Push-up');
  await page.getByLabel('Set 1 reps').fill('10');
  await page.getByLabel('Set 2 reps').fill('9');
  await page.getByRole('button', { name: 'Save workout' }).click();
  await expect(page.getByText('Push-up saved.')).toBeVisible();
  await page.reload();
  await expect(page.locator('#history')).toContainText('Push-up');
});

test('the readiness check sends a yes to a doctor', async ({ page }) => {
  await page.goto('ready/');
  const questions = await page.locator('#ready fieldset').all();
  for (const question of questions) await question.getByLabel('No').check();
  await page.getByRole('button', { name: 'See my result' }).click();
  await expect(page.locator('#go-ahead')).toBeVisible();
  await questions[1].getByLabel('Yes').check();
  await expect(page.locator('#go-ahead')).toBeHidden();
  await page.getByRole('button', { name: 'See my result' }).click();
  await expect(page.locator('#see-doctor')).toBeVisible();
});

test('every page fits a small phone and has no broken links', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const queue = [baseURL!];
  const seen = new Set(queue);
  for (const address of queue) {
    const response = await page.goto(address);
    expect(response!.status(), address).toBe(200);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(extra, `${address} is wider than the screen`).toBeLessThanOrEqual(0);
    for (const href of await page.locator('a').evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href))) {
      const clean = href.split('#')[0];
      if (!seen.has(clean)) {
        seen.add(clean);
        queue.push(clean);
      }
    }
  }
  expect(queue.length).toBeGreaterThan(18);
  expect(errors).toEqual([]);
});
