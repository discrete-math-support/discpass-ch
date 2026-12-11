/**
 * Registry of exam-style task generators. Ordered by exam relevance within
 * each chapter.
 */
import { createRng } from '../core';
import { factorTask, fieldTask, structureTask, unitGroupTask } from './algebra';
import { calculusTask, normalFormTask, prenexTask, resolutionTask } from './logic';
import type { GeneratedTask, TaskGenerator } from './model';
import { crtTask, numberComputationTask, rsaTask } from './number';
import { posetTask, relationTask } from './relations';

export type { Block, ChainLine, GeneratedTask, TaskGenerator, TaskPart } from './model';

export const TASK_GENERATORS: readonly TaskGenerator[] = [
  relationTask,
  posetTask,
  numberComputationTask,
  crtTask,
  rsaTask,
  unitGroupTask,
  fieldTask,
  factorTask,
  structureTask,
  resolutionTask,
  calculusTask,
  prenexTask,
  normalFormTask,
];

export const TASK_GENERATOR_BY_ID: ReadonlyMap<string, TaskGenerator> = new Map(
  TASK_GENERATORS.map((g) => [g.id, g]),
);

export function makeTask(id: string, seed: number): GeneratedTask {
  const g = TASK_GENERATOR_BY_ID.get(id);
  if (!g) throw new Error(`Unknown task generator ${id}`);
  return g.generate(createRng(seed), seed);
}
