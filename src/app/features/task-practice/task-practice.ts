import { Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TASK_TYPE_BY_ID } from '@content/exams/task-types';
import { makeTask, TASK_GENERATOR_BY_ID } from '@kernel/tasks';
import { ChapterChip } from '../../ui/chapter-chip/chapter-chip';
import { RichText } from '../../ui/rich-text/rich-text';
import { TaskBlocks } from '../../ui/task-blocks/task-blocks';

/** A new random seed; the app may use Math.random, the kernel never does. */
export function freshSeed(): number {
  return 1 + Math.floor(Math.random() * 2147483646);
}

/** One generated exam-style task with per-part worked solutions. */
@Component({
  selector: 'app-task-practice',
  imports: [RouterLink, ChapterChip, RichText, TaskBlocks],
  styles: ``,
  templateUrl: './task-practice.html',
})
export class TaskPractice {
  /** Route param and query param (router input binding). */
  readonly id = input.required<string>();
  readonly seed = input<string>();

  private readonly router = inject(Router);

  protected readonly generator = computed(() => TASK_GENERATOR_BY_ID.get(this.id()));
  /** The seed in use: the query param if valid, otherwise one drawn once per generator. */
  private readonly fallbackSeed = linkedSignal({ source: this.id, computation: () => freshSeed() });
  protected readonly activeSeed = computed(() => {
    const s = Number(this.seed());
    return Number.isInteger(s) && s > 0 ? s : this.fallbackSeed();
  });
  protected readonly task = computed(() => {
    const g = this.generator();
    return g ? makeTask(g.id, this.activeSeed()) : undefined;
  });
  protected readonly taskTypes = computed(
    () =>
      this.generator()
        ?.taskTypes.map((t) => TASK_TYPE_BY_ID.get(t))
        .filter((t) => t !== undefined) ?? [],
  );

  /** Labels of the parts whose solution is open; reset for every new task. */
  protected readonly open = linkedSignal<number, ReadonlySet<string>>({
    source: this.activeSeed,
    computation: () => new Set(),
  });
  protected readonly allOpen = computed(
    () =>
      (this.task()?.parts.length ?? 0) > 0 &&
      this.task()?.parts.every((p) => this.open().has(p.label)),
  );

  constructor() {
    // Put the seed into the URL so the task can be shared and reloaded.
    effect(() => {
      const valid = Number.isInteger(Number(this.seed())) && Number(this.seed()) > 0;
      const id = this.id();
      if (valid || !TASK_GENERATOR_BY_ID.has(id)) return;
      const seed = untracked(() => this.fallbackSeed());
      void this.router.navigate(['/practice/tasks', id], {
        queryParams: { seed },
        replaceUrl: true,
      });
    });
  }

  protected toggle(label: string): void {
    this.open.update((s) => {
      const next = new Set(s);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  protected toggleAll(): void {
    const parts = this.task()?.parts ?? [];
    this.open.set(this.allOpen() ? new Set() : new Set(parts.map((p) => p.label)));
  }

  protected next(): void {
    void this.router.navigate(['/practice/tasks', this.id()], {
      queryParams: { seed: freshSeed() },
    });
  }
}
