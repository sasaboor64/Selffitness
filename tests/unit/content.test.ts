import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const folder = new URL('../../src/content/lessons/', import.meta.url);
const lessons = readdirSync(folder)
  .filter((name) => name.endsWith('.mdx'))
  .map((name) => {
    const [, meta, ...body] = readFileSync(new URL(name, folder), 'utf8').split(/^---$/m);
    return { name, meta, body: body.join('---') };
  });

describe('lessons', () => {
  it.each(lessons)('$name is 500 to 800 words long', ({ body }) => {
    const words = body
      .replace(/^import .*$/gm, '')
      .replace(/<[^>]+>/g, '')
      .match(/[\p{L}\p{N}][\p{L}\p{N}.'’-]*/gu)!;
    expect(words.length).toBeGreaterThanOrEqual(500);
    expect(words.length).toBeLessThanOrEqual(800);
  });

  it('never reuses a question or task ID', () => {
    const ids = lessons.flatMap(({ meta }) => [...meta.matchAll(/^\s+(?:- )?id: (.+)$/gm)].map((match) => match[1]));
    expect(ids.length).toBeGreaterThan(lessons.length);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
