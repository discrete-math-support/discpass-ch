import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  ancestorsOf,
  CHAPTER_BY_N,
  CHAPTERS,
  CONCEPT_BY_ID,
  CONCEPTS,
  descendantsOf,
  TOPICS,
} from '@content/course';
import { computeLayout, NODE_H, NODE_W } from '@content/course/map-layout';
import type { Concept } from '@content/course/model';
import { conceptRelevance, topicRelevance, typeStats } from '@content/exams/analytics';
import { ChapterChip } from '../../ui/chapter-chip/chapter-chip';
import { RichText } from '../../ui/rich-text/rich-text';

type View = 'map' | 'outline';

@Component({
  selector: 'app-concept-map',
  imports: [RouterLink, ChapterChip, RichText],
  templateUrl: './concept-map.html',
})
export class ConceptMap {
  /** `?c=def-3.23` selects a concept. */
  readonly c = input<string>();
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly layout = computeLayout();
  protected readonly concepts = CONCEPTS;
  protected readonly chapters = CHAPTERS;
  protected readonly chapterByN = CHAPTER_BY_N;
  protected readonly nodeW = NODE_W;
  protected readonly nodeH = NODE_H;
  protected readonly relevance = conceptRelevance();
  protected readonly topicHeat = topicRelevance();
  protected readonly maxTopicHeat = Math.max(...this.topicHeat.values());
  private readonly stats = typeStats();

  protected readonly view = signal<View>('map');
  protected readonly zoom = signal(1);
  protected readonly heat = signal(true);
  protected readonly query = signal('');
  protected readonly selectedId = signal<string | undefined>(undefined);

  constructor() {
    effect(() => {
      const id = this.c();
      untracked(() => this.selectedId.set(id && CONCEPT_BY_ID.has(id) ? id : undefined));
    });
  }

  protected readonly selected = computed(() => {
    const id = this.selectedId();
    return id ? CONCEPT_BY_ID.get(id) : undefined;
  });
  protected readonly ancestors = computed(
    () => new Set(this.selectedId() ? ancestorsOf(this.selectedId() as string) : []),
  );
  protected readonly descendants = computed(
    () => new Set(this.selectedId() ? descendantsOf(this.selectedId() as string) : []),
  );

  protected readonly edges = computed(() => {
    const sel = this.selected();
    if (!sel) return [];
    const L = this.layout.nodes;
    const mk = (from: string, to: string, kind: 'dep' | 'use') => {
      const a = L.get(from);
      const b = L.get(to);
      if (!a || !b) return undefined;
      const x1 = a.x + NODE_W / 2,
        y1 = a.y + NODE_H / 2,
        x2 = b.x + NODE_W / 2,
        y2 = b.y + NODE_H / 2;
      const dx = Math.abs(x2 - x1);
      const bend = Math.max(30, dx * 0.35);
      return {
        d: `M${x1},${y1} C${x1 + (x2 >= x1 ? bend : -bend) * 0.3},${y1 - bend * 0.4} ${x2 - (x2 >= x1 ? bend : -bend) * 0.3},${y2 - bend * 0.4} ${x2},${y2}`,
        kind,
      };
    };
    return [
      ...sel.deps.map((d) => mk(d, sel.id, 'dep')),
      ...sel.usedBy.map((u) => mk(sel.id, u, 'use')),
    ].filter((e) => e !== undefined);
  });

  protected readonly matches = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (q.length < 2) return [];
    return CONCEPTS.filter((c) =>
      `${c.citation} ${c.number} ${c.label}`.toLowerCase().includes(q),
    ).slice(0, 8);
  });

  protected readonly selectedTypes = computed(() => {
    const id = this.selectedId();
    return id ? this.stats.filter((s) => s.type.concepts.includes(id)) : [];
  });

  protected readonly outline = computed(() =>
    CHAPTERS.map((ch) => ({
      ch,
      topics: TOPICS.filter((t) => t.chapter === ch.n && t.concepts.length > 0),
    })),
  );

  protected select(id: string | undefined): void {
    void this.router.navigate([], { queryParams: { c: id ?? null }, replaceUrl: true });
    this.selectedId.set(id);
    this.query.set('');
    if (id) {
      // Bring the node into view inside the scrollable map (no-op off-browser).
      afterNextRender(
        () => {
          const node = this.host.nativeElement.querySelector?.(`[data-concept="${id}"]`);
          (node as Element | null)?.scrollIntoView?.({
            block: 'nearest',
            inline: 'center',
            behavior: 'smooth',
          });
        },
        { injector: this.injector },
      );
    }
  }

  protected nodeState(c: Concept): 'selected' | 'ancestor' | 'descendant' | 'dim' | 'normal' {
    const sel = this.selectedId();
    if (!sel) return 'normal';
    if (c.id === sel) return 'selected';
    if (this.ancestors().has(c.id)) return 'ancestor';
    if (this.descendants().has(c.id)) return 'descendant';
    return 'dim';
  }

  protected heatOpacity(c: Concept): number {
    const r = this.relevance.get(c.id) ?? 0;
    return r === 0 ? 0 : Math.min(1, 0.35 + r / 12);
  }

  protected topicFill(id: string): string {
    if (!this.heat()) return 'var(--surface)';
    const h = this.topicHeat.get(id) ?? 0;
    const step = h === 0 ? 0 : Math.min(3, 1 + Math.floor((h / this.maxTopicHeat) * 3));
    return `var(--seq-${step})`;
  }

  protected topicInk(id: string): string {
    const h = this.topicHeat.get(id) ?? 0;
    return this.heat() && h / this.maxTopicHeat > 0.66 ? 'var(--ink)' : 'var(--ink)';
  }

  protected kindShort(c: Concept): string {
    return c.kind === 'definition'
      ? 'D'
      : c.kind === 'theorem'
        ? 'T'
        : c.kind === 'lemma'
          ? 'L'
          : 'C';
  }

  protected conceptLabel(id: string): string {
    const c = CONCEPT_BY_ID.get(id);
    return c ? `${c.citation} · ${c.label}` : id;
  }

  protected onKey(event: KeyboardEvent, id: string): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.select(id);
    }
  }
}
