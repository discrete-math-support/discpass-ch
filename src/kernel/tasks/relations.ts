/**
 * Generated relation tasks (Chapter 3): properties, composition, closures,
 * equivalence classes, and posets with Hasse diagrams and bounds.
 */
import type { Rng } from '../core';
import * as R from '../relations';
import { math, table, text, type Block, type TaskGenerator } from './model';

const pairsTex = (pairs: readonly (readonly [number, number])[], label: (i: number) => string) =>
  pairs.length === 0
    ? '\\emptyset'
    : `\\{${pairs.map(([a, b]) => `(${label(a)}, ${label(b)})`).join(', ')}\\}`;
const setTex = (xs: readonly (string | number)[]) =>
  xs.length === 0 ? '\\emptyset' : `\\{${xs.join(', ')}\\}`;

function randomRelation(rng: Rng, n: number, min: number, max: number): R.Matrix {
  for (;;) {
    const m = Array.from({ length: n }, () => Array.from({ length: n }, () => rng.chance(0.3)));
    const k = R.toPairs(m).length;
    if (k >= min && k <= max) return m;
  }
}

function propertyLines(rel: R.Matrix, L: (i: number) => string): Block[] {
  const p = R.properties(rel);
  return [
    text(
      p.reflexive.holds
        ? 'Reflexive: every $(a, a)$ is in $\\rho$.'
        : `Not reflexive: $(${L(p.reflexive.witness)}, ${L(p.reflexive.witness)}) \\notin \\rho$.`,
    ),
    text(
      p.irreflexive.holds
        ? 'Irreflexive: no $(a, a)$ is in $\\rho$.'
        : `Not irreflexive: $(${L(p.irreflexive.witness)}, ${L(p.irreflexive.witness)}) \\in \\rho$.`,
    ),
    text(
      p.symmetric.holds
        ? 'Symmetric: $\\rho = \\widehat{\\rho}$.'
        : `Not symmetric: $(${L(p.symmetric.witness[0])}, ${L(p.symmetric.witness[1])}) \\in \\rho$ but $(${L(p.symmetric.witness[1])}, ${L(p.symmetric.witness[0])}) \\notin \\rho$.`,
    ),
    text(
      p.antisymmetric.holds
        ? 'Antisymmetric: no two distinct elements are related in both directions.'
        : `Not antisymmetric: $(${L(p.antisymmetric.witness[0])}, ${L(p.antisymmetric.witness[1])})$ and $(${L(p.antisymmetric.witness[1])}, ${L(p.antisymmetric.witness[0])})$ are both in $\\rho$.`,
    ),
    text(
      p.transitive.holds
        ? 'Transitive: $\\rho^2 \\subseteq \\rho$ (Lemma 3.9).'
        : `Not transitive: $(${L(p.transitive.witness[0])}, ${L(p.transitive.witness[1])}), (${L(p.transitive.witness[1])}, ${L(p.transitive.witness[2])}) \\in \\rho$ but $(${L(p.transitive.witness[0])}, ${L(p.transitive.witness[2])}) \\notin \\rho$.`,
    ),
  ];
}

export const relationTask: TaskGenerator = {
  id: 'relations',
  title: 'Relations: properties, composition, closures',
  chapter: 3,
  taskTypes: ['relation-properties', 'relation-computation', 'equivalence-relations'],
  blurb:
    'Check properties with counterexamples, compose relations, and build the transitive closure and the generated equivalence relation.',
  generate: (rng, seed) => {
    const n = 4;
    const L = (i: number) => `${i + 1}`;
    const rho = randomRelation(rng, n, 4, 6);
    const sigma = randomRelation(rng, n, 3, 5);
    const rs = R.compose(rho, sigma);
    const closure = R.transitiveClosure(rho);
    const sym = R.union(R.union(rho, R.inverse(rho)), R.identity(n));
    const theta = R.transitiveClosure(sym);
    const cls = R.classes(theta);
    const all = (m: R.Matrix) => pairsTex(R.toPairs(m), L);
    const compRows = R.toPairs(rs).map(([a, c]) => {
      const b = [0, 1, 2, 3].find((x) => rho[a][x] && sigma[x][c]) as number;
      return [`$(${L(a)}, ${L(c)})$`, `$${L(a)} \\,\\rho\\, ${L(b)} \\,\\sigma\\, ${L(c)}$`];
    });
    return {
      generator: 'relations',
      seed,
      intro: [
        text('Let $A = \\{1, 2, 3, 4\\}$ and consider the relations on $A$'),
        math(`\\rho = ${all(rho)}, \\qquad \\sigma = ${all(sigma)}`),
      ],
      parts: [
        {
          label: 'a',
          prompt: [
            text(
              'Which of the properties reflexive, irreflexive, symmetric, antisymmetric, transitive does $\\rho$ have? Give a counterexample for each property that fails.',
            ),
          ],
          solution: propertyLines(rho, L),
        },
        {
          label: 'b',
          prompt: [
            text('Compute $\\widehat{\\rho}$ and $\\rho\\sigma$ (first $\\rho$, then $\\sigma$).'),
          ],
          solution: [
            math(`\\widehat{\\rho} = ${all(R.inverse(rho))}`),
            text(
              '$(a, c) \\in \\rho\\sigma$ iff there is $b$ with $a \\,\\rho\\, b$ and $b \\,\\sigma\\, c$ (Definition 3.12):',
            ),
            ...(compRows.length ? [table(['Pair', 'Witness'], compRows)] : []),
            math(`\\rho\\sigma = ${all(rs)}`),
            text(
              'Careful: in the script, $\\rho\\sigma$ means first $\\rho$, then $\\sigma$, the reverse of function composition.',
            ),
          ],
        },
        {
          label: 'c',
          prompt: [text('Compute the transitive closure $\\rho^*$.')],
          solution: [
            text(
              '$\\rho^* = \\rho \\cup \\rho^2 \\cup \\rho^3 \\cup \\dots$ contains $(a, b)$ iff there is a walk of length $\\ge 1$ from $a$ to $b$ (Definition 3.18). Here:',
            ),
            math(`\\rho^2 = ${all(R.power(rho, 2))}`),
            math(`\\rho^* = ${all(closure)}`),
            text('Note that $(a, a) \\in \\rho^*$ only if $a$ lies on a cycle.'),
          ],
        },
        {
          label: 'd',
          prompt: [
            text(
              'Determine the smallest equivalence relation $\\theta$ on $A$ that contains $\\rho$, and the quotient set $A/\\theta$.',
            ),
          ],
          solution: [
            text(
              'Add the identity and the inverse pairs, then close transitively: $\\theta = (\\rho \\cup \\widehat{\\rho} \\cup \\mathrm{id}_A)^*$. Equivalently, the classes are the connected components of the graph of $\\rho$ with directions ignored.',
            ),
            math(`A/\\theta = \\{${cls.map((c) => setTex(c.map(L))).join(', ')}\\}`),
            text(`So $\\theta$ has $${R.toPairs(theta).length}$ pairs: all pairs within a class.`),
          ],
        },
      ],
    };
  },
};

// ───────────────────────────── posets ─────────────────────────────

const POSET_BASES: readonly (readonly number[])[] = [
  [1, 2, 3, 4, 6, 8, 12, 24],
  [1, 2, 3, 5, 6, 10, 15, 30],
  [2, 3, 4, 6, 8, 9, 12, 18, 36],
  [1, 2, 4, 5, 10, 20, 25, 50, 100],
  [2, 3, 5, 6, 10, 15, 30, 60],
  [1, 2, 3, 4, 6, 9, 12, 18, 36],
  [2, 4, 6, 8, 12, 16, 24, 48],
];

export const posetTask: TaskGenerator = {
  id: 'poset',
  title: 'Posets: Hasse diagram, bounds, lattice',
  chapter: 3,
  taskTypes: ['partial-orders', 'hasse-diagrams', 'poset-elements'],
  blurb:
    'Draw the Hasse diagram of a divisibility poset, find extremal elements and bounds, and decide whether it is a lattice.',
  generate: (rng, seed) => {
    const base = rng.pick(POSET_BASES);
    const values = rng
      .shuffle(base)
      .slice(0, rng.int(6, Math.min(8, base.length)))
      .sort((a, b) => a - b);
    const rel = R.divisibility(values);
    const L = (i: number) => `${values[i]}`;
    const edges = R.covers(rel);
    const levels = R.hasseLevels(rel);
    const mins = R.minimal(rel);
    const maxs = R.maximal(rel);
    const least = R.least(rel);
    const greatest = R.greatest(rel);
    // S: two or three incomparable-ish elements
    const S = rng
      .shuffle(values.map((_, i) => i))
      .slice(0, rng.int(2, 3))
      .sort((a, b) => a - b);
    const ub = R.upperBounds(rel, S);
    const lb = R.lowerBounds(rel, S);
    const sup = R.lub(rel, S);
    const inf = R.glb(rel, S);
    const lat = R.lattice(rel);
    const names = (xs: readonly number[]) => setTex(xs.map(L));
    return {
      generator: 'poset',
      seed,
      intro: [
        text('Consider the poset $(A; \\mid)$ where $\\mid$ is divisibility and'),
        math(`A = ${setTex(values)}`),
      ],
      parts: [
        {
          label: 'a',
          prompt: [text('Draw the Hasse diagram of $(A; \\mid)$.')],
          solution: [
            text(
              'Draw an edge from $a$ up to $b$ iff $b$ covers $a$: $a \\mid b$, $a \\neq b$, and nothing in $A$ lies strictly between (Definition 3.26).',
            ),
            { kind: 'hasse', labels: values.map(String), levels, edges },
            text(`Edges: $${edges.map(([a, b]) => `${L(a)} \\to ${L(b)}`).join(',\\ ')}$.`),
          ],
        },
        {
          label: 'b',
          prompt: [
            text(
              'Give all minimal and maximal elements, and the least and greatest element if they exist.',
            ),
          ],
          solution: [
            text(`Minimal: $${names(mins)}$. Maximal: $${names(maxs)}$.`),
            text(
              least !== undefined
                ? `Least element: $${L(least)}$ (it divides every element).`
                : `No least element: there are ${mins.length} minimal elements, and a least element would be the only minimal one.`,
            ),
            text(
              greatest !== undefined
                ? `Greatest element: $${L(greatest)}$.`
                : `No greatest element: there are ${maxs.length} maximal elements.`,
            ),
          ],
        },
        {
          label: 'c',
          prompt: [
            text(
              `Let $S = ${names(S)}$. Determine all upper and lower bounds of $S$ in $A$, and the least upper bound and greatest lower bound if they exist.`,
            ),
          ],
          solution: [
            text(`Upper bounds (multiples of every element of $S$ in $A$): $${names(ub)}$.`),
            text(
              sup !== undefined
                ? `Least upper bound: $${L(sup)}$.`
                : ub.length === 0
                  ? 'There is no upper bound, so no least upper bound.'
                  : 'No least upper bound: no upper bound divides all the others.',
            ),
            text(`Lower bounds (common divisors in $A$): $${names(lb)}$.`),
            text(
              inf !== undefined
                ? `Greatest lower bound: $${L(inf)}$.`
                : lb.length === 0
                  ? 'There is no lower bound, so no greatest lower bound.'
                  : 'No greatest lower bound: no lower bound is divisible by all the others.',
            ),
          ],
        },
        {
          label: 'd',
          prompt: [text('Is $(A; \\mid)$ a lattice?')],
          solution: [
            text(
              lat.holds
                ? 'Yes: every pair has a meet and a join in $A$ (Definition 3.32).'
                : `No: $\\{${L(lat.witness.pair[0])}, ${L(lat.witness.pair[1])}\\}$ has no ${lat.witness.missing === 'meet' ? 'greatest lower bound (meet)' : 'least upper bound (join)'} in $A$.`,
            ),
          ],
        },
      ],
    };
  },
};
