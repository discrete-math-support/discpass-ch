import { Component, computed, signal } from '@angular/core';
import { pred } from '@kernel/logic';
import { MathTex } from '../../../ui/math/math';

@Component({
  selector: 'app-predicate-lab',
  imports: [MathTex],
  templateUrl: './predicate-lab.html',
})
export class PredicateLab {
  protected readonly source = signal('Q(x) ∧ ∀x (P(f(f(y))) ∨ ∃y Q(y))');
  protected readonly parsed = computed(() => pred.parsePredicate(this.source()));
  protected readonly occurrences = computed(() => {
    const p = this.parsed();
    return p.ok ? pred.variableOccurrences(p.formula) : [];
  });
  protected readonly free = computed(() => {
    const p = this.parsed();
    return p.ok ? pred.freeVariables(p.formula) : [];
  });
  protected readonly tex = computed(() => {
    const p = this.parsed();
    return p.ok ? pred.predicateTex(p.formula, true) : '';
  });
  protected readonly symbols = ['∀', '∃', '¬', '∧', '∨', '→', '↔', '(', ')'];
  protected readonly examples = [
    '∀x P(f(x), y) ∧ ∃y Q(x, g(y))',
    '∃x (P(x, x) → ∀y P(x, y))',
    '∀z (P(x, z) → ∃x Q(x, z, y))',
    '∀x ∃y (P(x, y, z) ∧ ¬P(x, y, w))',
  ];
}
