import { getCollection } from 'astro:content';
import { modules, type Module } from '../config/modules';

/** Every module with its lessons, both in teaching order. */
export async function getCourse() {
  const lessons = await getCollection('lessons');
  return modules.map((module: Module) => ({
    ...module,
    lessons: lessons
      .filter((lesson) => lesson.data.module === module.id)
      .sort((a, b) => a.data.order - b.data.order),
  }));
}
