import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EXAMS } from '@content/exams/exams';
import { TASK_TYPES } from '@content/exams/task-types';
import { LABS } from '@content/labs';
import { DRILLS } from '@kernel/drills';
import { routes } from './app.routes';
import { LocalStorageProgressStore } from './services/local-storage-progress-store.service';
import { PROGRESS_STORE } from './services/progress-store';

/** Renders every page once: catches runtime template errors that the compiler cannot. */
const URLS = [
  '/',
  '/exams',
  ...EXAMS.map((e) => `/exams/${e.id}`),
  '/tasks',
  ...TASK_TYPES.map((t) => `/tasks/${t.id}`),
  '/map',
  '/map?c=thm-5.8',
  '/topics',
  '/topics/3.5',
  '/topics/6.5',
  '/practice',
  ...DRILLS.map((d) => `/practice?drill=${d.id}&seed=3`),
  '/labs',
  ...LABS.map((l) => `/labs/${l.id}`),
  '/materials',
  '/about',
  '/does-not-exist',
];

describe('every route renders', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        { provide: PROGRESS_STORE, useExisting: LocalStorageProgressStore },
      ],
    });
  });

  it.each(URLS)('%s', async (url) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    harness.detectChanges();
    const h1 = (harness.routeNativeElement as HTMLElement).querySelector('h1');
    expect(h1?.textContent?.trim().length ?? 0).toBeGreaterThan(0);
  });
});
