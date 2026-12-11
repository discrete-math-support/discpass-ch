import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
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
import type { Concept } from '@content/course/model';
import { conceptRelevance, topicRelevance, typeStats } from '@content/exams/analytics';
import { ChapterChip } from '../../ui/chapter-chip/chapter-chip';
import { RichText } from '../../ui/rich-text/rich-text';

type NodeState = 'selected' | 'ancestor' | 'descendant' | 'dim' | 'normal';

interface GraphNode {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly label: string;
  readonly chapter: number;
  readonly kind: Concept['kind'];
}

const COL_X = [36, 116, 196, 276];
const ROW_H = 32;
const CAP = 7;

@Component({
  selector: 'app-concept-map',
  imports: [RouterLink, ChapterChip, RichText],
  templateUrl: './concept-map.html',
  styles: `
    .map-wide {
      width: min(calc(100vw - 2rem), 96rem);
      margin-left: calc((100% - min(calc(100vw - 2rem), 96rem)) / 2);
    }
    .map-columns {
      columns: 14.5rem;
      column-gap: 1rem;
    }
    .map-chapter {
      break-inside: avoid;
      break-after: avoid;
      border-top: 4px solid var(--chapter);
      padding-top: 0.4rem;
      margin-bottom: 0.6rem;
    }
    .map-topic {
      break-inside: avoid;
      margin-bottom: 0.75rem;
      border: 1px solid var(--line);
      border-left: 3px solid var(--chapter);
      border-radius: 0.75rem;
      background: var(--surface);
      padding: 0.6rem 0.7rem 0.7rem;
    }
    .map-topic + .map-chapter {
      margin-top: 1.25rem;
    }
    .concept-chip {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      min-height: 26px;
      padding: 0 0.42rem;
      font-size: 0.72rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      border: 1.5px solid var(--chapter);
      border-radius: 0.375rem;
      background: var(--surface);
      color: var(--ink);
      transition: opacity 120ms;
    }
    .concept-chip[data-kind='definition'] {
      border-radius: 999px;
      background: color-mix(in oklab, var(--chapter) 18%, var(--surface));
    }
    .concept-chip[data-state='selected'] {
      background: var(--ink);
      border-color: var(--ink);
      color: var(--paper);
    }
    .concept-chip[data-state='ancestor'] {
      box-shadow: 0 0 0 2.5px var(--ch4);
    }
    .concept-chip[data-state='descendant'] {
      box-shadow: 0 0 0 2.5px var(--ch3);
    }
    .concept-chip[data-state='dim'] {
      opacity: 0.35;
    }
    .concept-chip:hover {
      border-color: var(--ink);
    }
    .concept-chip:focus-visible,
    .graph-node:focus-visible {
      outline: 2px solid var(--brand);
      outline-offset: 2px;
    }
    .heat-dot {
      display: inline-block;
      width: 5px;
      height: 5px;
      border-radius: 999px;
      background: var(--seq-5);
    }
    .chip-demo {
      display: inline-block;
      width: 22px;
      height: 13px;
      border: 1.5px solid var(--muted);
      background: color-mix(in oklab, var(--muted) 18%, var(--surface));
    }
    .detail-panel {
      border: 1px solid var(--line);
      border-radius: 0.75rem;
      background: var(--surface);
      padding: 1rem;
    }
    @media (max-width: 1023.98px) {
      .detail-panel {
        display: none;
      }
      .detail-panel.is-open {
        display: block;
        position: fixed;
        inset-inline: 0;
        bottom: 0;
        z-index: 40;
        max-height: 62vh;
        overflow-y: auto;
        border-radius: 1rem 1rem 0 0;
        box-shadow: 0 -12px 32px rgb(0 0 0 / 0.18);
      }
    }
    @media (min-width: 1024px) {
      .detail-panel {
        position: sticky;
        top: 5rem;
        max-height: calc(100vh - 6rem);
        overflow-y: auto;
      }
    }
  `,
})
export class ConceptMap {
  /** `?c=def-3.23` selects a concept. */
  readonly c = input<string>();
  private readonly router = inject(Router);

  protected readonly concepts = CONCEPTS;
  protected readonly chapterByN = CHAPTER_BY_N;
  private readonly relevance = conceptRelevance();
  private readonly topicHeat = topicRelevance();
  private readonly maxTopicHeat = Math.max(...this.topicHeat.values());
  private readonly maxConceptHeat = Math.max(...this.relevance.values());
  private readonly stats = typeStats();

  /** Chapters with their topics (only topics that have numbered concepts). */
  protected readonly groups = CHAPTERS.map((ch) => ({
    ch,
    topics: TOPICS.filter((t) => t.chapter === ch.n && t.concepts.length > 0).map((t) => ({
      ...t,
      heat: (this.topicHeat.get(t.id) ?? 0) / this.maxTopicHeat,
    })),
  }));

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
  private readonly ancestors = computed(
    () => new Set(this.selectedId() ? ancestorsOf(this.selectedId() as string) : []),
  );
  private readonly descendants = computed(
    () => new Set(this.selectedId() ? descendantsOf(this.selectedId() as string) : []),
  );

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

  /**
   * The neighbourhood of the selection as a small layered graph:
   * prerequisites of prerequisites → prerequisites → selection → direct uses.
   */
  protected readonly graph = computed(() => {
    const sel = this.selected();
    if (!sel) return undefined;
    const deps1 = sel.deps.slice(0, CAP);
    const deps2 = [...new Set(deps1.flatMap((d) => CONCEPT_BY_ID.get(d)?.deps ?? []))].filter(
      (d) => !deps1.includes(d) && d !== sel.id,
    );
    const cols = [deps2.slice(0, CAP), deps1, [sel.id], sel.usedBy.slice(0, CAP)];
    const extra = [
      deps2.length - cols[0].length,
      sel.deps.length - deps1.length,
      0,
      sel.usedBy.length - cols[3].length,
    ];
    const rows = Math.max(1, ...cols.map((c) => c.length));
    const height = rows * ROW_H + 16;
    const nodes = new Map<string, GraphNode>();
    cols.forEach((col, ci) => {
      const top = (height - col.length * ROW_H) / 2 + ROW_H / 2;
      col.forEach((id, k) => {
        const c = CONCEPT_BY_ID.get(id);
        if (!c || nodes.has(id)) return;
        nodes.set(id, {
          id,
          x: COL_X[ci],
          y: top + k * ROW_H,
          label: `${this.kindShort(c)}${c.number}`,
          chapter: c.chapter,
          kind: c.kind,
        });
      });
    });
    const edges: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const link = (from: string, to: string) => {
      const a = nodes.get(from);
      const b = nodes.get(to);
      if (a && b && a.x < b.x) edges.push({ x1: a.x + 33, y1: a.y, x2: b.x - 33, y2: b.y });
    };
    for (const d of cols[1]) {
      link(d, sel.id);
      for (const dd of CONCEPT_BY_ID.get(d)?.deps ?? []) link(dd, d);
    }
    for (const u of cols[3]) link(sel.id, u);
    return { nodes: [...nodes.values()], edges, height, extra };
  });

  protected select(id: string | undefined): void {
    void this.router.navigate([], { queryParams: { c: id ?? null }, replaceUrl: true });
    this.selectedId.set(id);
    this.query.set('');
  }

  protected nodeState(id: string): NodeState {
    const sel = this.selectedId();
    if (!sel) return 'normal';
    if (id === sel) return 'selected';
    if (this.ancestors().has(id)) return 'ancestor';
    if (this.descendants().has(id)) return 'descendant';
    return 'dim';
  }

  /** 0–3 dots of exam relevance. */
  protected heatLevel(c: Concept): number {
    const r = this.relevance.get(c.id) ?? 0;
    return r === 0 ? 0 : Math.max(1, Math.ceil((r / this.maxConceptHeat) * 3));
  }

  protected heatDots(c: Concept): readonly number[] {
    return Array.from({ length: this.heatLevel(c) }, (_, i) => i);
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

  protected chapterColor(n: number): string {
    return this.chapterByN.get(n as Concept['chapter'])?.color ?? 'var(--brand)';
  }
}
