import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  chapterOfTaskTitle,
  chapterShares,
  examTotal,
  EXAMS_CHRONO,
  modeShares,
} from '@content/exams/analytics';
import { TASK_TYPE_BY_ID } from '@content/exams/task-types';
import { ChapterChip } from '../../ui/chapter-chip/chapter-chip';
import { formatIsoDate } from '../../ui/format';
import { RichText } from '../../ui/rich-text/rich-text';
import { VisLink } from '../../ui/vis-link/vis-link';

@Component({
  selector: 'app-exam-detail',
  imports: [RouterLink, ChapterChip, RichText, VisLink],
  templateUrl: './exam-detail.html',
})
export class ExamDetail {
  readonly id = input.required<string>();
  protected readonly exam = computed(() =>
    EXAMS_CHRONO.find((e) => e.id === this.id().toUpperCase()),
  );
  protected readonly index = computed(() =>
    EXAMS_CHRONO.findIndex((e) => e.id === this.exam()?.id),
  );
  protected readonly prev = computed(() => EXAMS_CHRONO[this.index() - 1]);
  protected readonly next = computed(() => EXAMS_CHRONO[this.index() + 1]);
  protected readonly shares = computed(() => {
    const exam = this.exam();
    return exam ? chapterShares(exam).filter((s) => s.points > 0) : [];
  });
  protected readonly modes = computed(() => {
    const exam = this.exam();
    return exam ? modeShares(exam) : undefined;
  });
  protected readonly total = computed(() => {
    const exam = this.exam();
    return exam ? examTotal(exam) : 0;
  });
  protected readonly format = formatIsoDate;
  protected readonly chapterOf = chapterOfTaskTitle;

  protected typeTitle(id: string): string {
    return TASK_TYPE_BY_ID.get(id)?.title ?? id;
  }

  protected starText(stars: number): string {
    return stars > 0 ? '★'.repeat(stars) : '';
  }
}
