import { describe, expect, it } from 'vitest';
import * as P from '../logic/prop';
import { makeTask, TASK_GENERATORS } from './index';
import type { Block } from './model';

const texts = (blocks: readonly Block[]): string[] =>
  blocks.flatMap((b) =>
    b.kind === 'text'
      ? [b.text]
      : b.kind === 'math'
        ? [`$${b.tex}$`]
        : b.kind === 'chain'
          ? b.lines.flatMap((l) => [`$${l.tex}$`, l.why ?? ''])
          : b.kind === 'table'
            ? [...b.head, ...b.rows.flat()]
            : [],
  );

describe('task generators', () => {
  for (const g of TASK_GENERATORS) {
    it(`${g.id} is deterministic and well-formed for many seeds`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        const t = makeTask(g.id, seed);
        expect(makeTask(g.id, seed)).toEqual(t);
        expect(t.parts.length).toBeGreaterThan(0);
        for (const part of t.parts) {
          expect(part.solution.length).toBeGreaterThan(0);
          for (const s of texts([...t.intro, ...part.prompt, ...part.solution])) {
            expect((s.match(/\$/g) ?? []).length % 2, `${g.id} #${seed}: ${s}`).toBe(0);
            expect(s).not.toMatch(/undefined|NaN|\[object/);
          }
        }
      }
    });
  }

  it('different seeds give different tasks', () => {
    for (const g of TASK_GENERATORS) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 20; seed++)
        seen.add(
          JSON.stringify(makeTask(g.id, seed).intro) +
            JSON.stringify(makeTask(g.id, seed).parts.map((p) => p.prompt)),
        );
      expect(seen.size, g.id).toBeGreaterThan(12);
    }
  });
});

describe('CNF transformation', () => {
  it('produces an equivalent CNF', () => {
    for (const src of ['¬((A ∧ ¬B) ∨ (B ∧ C)) ∨ D', '(A → B) ↔ C', '¬(A → (B ∨ ¬C))', 'A ↔ ¬A']) {
      const r = P.parseFormula(src);
      if (!r.ok) throw new Error(src);
      const steps = P.cnfSteps(r.formula);
      const last = steps[steps.length - 1].formula;
      expect(P.equivalent(r.formula, last).holds, src).toBe(true);
      expect(last.kind === 'const' || P.asCnf(last) !== undefined, src).toBe(true);
    }
  });
});
