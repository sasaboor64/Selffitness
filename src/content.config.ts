import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { modules, type ModuleId } from './config/modules';
import { poses } from './lib/figures';

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase words joined by hyphens');

const question = z
  .object({
    id,
    prompt: z.string(),
    options: z.array(z.string()).min(3).max(4),
    answer: z.number().int().min(0),
    explain: z.string(),
  })
  .refine((q) => q.answer < q.options.length, 'The answer must point at one of the options');

const moduleId = z.enum(modules.map((module) => module.id) as [ModuleId, ...ModuleId[]]);

const lessons = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/lessons' }),
  schema: z.object({
    title: z.string(),
    module: moduleId,
    order: z.number().int().positive(),
    outcome: z.string(),
    minutes: z.number().int().min(3).max(10),
    quiz: z.array(question).min(3).max(5),
    task: z.object({ id, title: z.string(), detail: z.string() }),
  }),
});

const figure = z.enum(Object.keys(poses) as [keyof typeof poses, ...(keyof typeof poses)[]]);

const exercises = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/exercises' }),
  schema: z.object({
    name: z.string(),
    order: z.number().int().positive(),
    figure,
    equipment: z.enum(['No equipment', 'Dumbbells', 'Barbell', 'Machine']),
    summary: z.string(),
    mainMuscle: z.string(),
    alsoWorks: z.array(z.string()).min(1),
    bodyweight: z.boolean().default(false),
    setup: z.array(z.string()).min(2),
    steps: z.array(z.string()).min(3),
    mistakes: z.array(z.object({ error: z.string(), fix: z.string() })).length(3),
    easier: z.object({ text: z.string(), exercise: reference('exercises').optional() }),
    harder: z.object({ text: z.string(), exercise: reference('exercises').optional() }),
    stopIf: z.string(),
  }),
});

export const collections = { lessons, exercises };
