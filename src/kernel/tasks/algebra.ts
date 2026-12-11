/**
 * Generated algebra tasks (Chapter 5): algebraic structures from an operation
 * table, the group ℤ*ₙ, polynomial factorization over GF(p), and computing in
 * extension fields GF(p)[x]_{m(x)}.
 */
import type { Rng } from '../core';
import {
  classify,
  commutativity,
  associativity,
  elementOrder,
  generated,
  inverseOf,
  neutralElement,
  subgroups,
  znStar,
} from '../algebra/group';
import { operationAlgebra } from '../algebra/operation';
import * as Poly from '../algebra/polynomial';
import type { Poly as P } from '../algebra/polynomial';
import { factorize, mod, phi } from '../number-theory';
import { math, table, text, type Block, type TaskGenerator } from './model';

const pt = (a: P) => Poly.toTex(a);
const setTex = (xs: readonly (string | number)[]) =>
  xs.length === 0 ? '\\emptyset' : `\\{${xs.join(', ')}\\}`;

// ───────────────────────────── algebraic structures ─────────────────────────────

const OPERATIONS: readonly ((r: Rng) => { src: string; tex: string })[] = [
  (r) => {
    const k = r.int(1, 3);
    return { src: `a + b + ${k}`, tex: `a + b + ${k}` };
  },
  (r) => {
    const k = r.int(1, 3);
    return { src: `a + b + ${k}*a*b`, tex: `a + b + ${k === 1 ? '' : k}ab` };
  },
  (r) => {
    const k = r.int(2, 3);
    return { src: `${k}*a + ${k}*b`, tex: `${k}a + ${k}b` };
  },
  (r) => {
    const k = r.int(1, 3);
    return { src: `a*b + ${k}`, tex: `ab + ${k}` };
  },
  (r) => {
    const k = r.int(2, 3);
    return { src: `a + ${k}*b`, tex: `a + ${k}b` };
  },
  (r) => {
    const k = r.int(2, 5);
    return { src: `${k}*a*b`, tex: `${k}ab` };
  },
  () => ({ src: 'a - b', tex: 'a - b' }),
  (r) => {
    const k = r.int(1, 2);
    return { src: `a*b + a + b + ${k - 1}`, tex: `ab + a + b${k === 2 ? ' + 1' : ''}` };
  },
];

export const structureTask: TaskGenerator = {
  id: 'algebraic-structure',
  title: 'Semigroup, monoid or group?',
  chapter: 5,
  taskTypes: ['algebra-axioms', 'group-proofs'],
  blurb:
    'Build the operation table of a custom operation on $\\mathbb{Z}_n$ and check the axioms, with counterexamples.',
  generate: (rng, seed) => {
    const want = rng.pick(['group', 'group', 'monoid', 'semigroup', 'none'] as const);
    let n = 5;
    let op = { src: 'a + b', tex: 'a + b' };
    let alg = operationAlgebra(op.src, n);
    for (let attempt = 0; attempt < 300; attempt++) {
      n = rng.int(4, 6);
      op = rng.pick(OPERATIONS)(rng);
      const candidate = operationAlgebra(op.src, n);
      if (typeof candidate === 'string') continue;
      alg = candidate;
      if (classify(candidate).kind === want || attempt > 200) break;
    }
    const g = alg as Exclude<typeof alg, string>;
    const cls = classify(g);
    const assoc = associativity(g);
    const comm = commutativity(g);
    const e = neutralElement(g);
    const L = (i: number) => g.labels[i];
    const star = (a: number, b: number) => `${L(a)} \\ast ${L(b)}`;

    const axiomLines: Block[] = [];
    axiomLines.push(
      text(
        assoc.holds
          ? 'Associative: $(a \\ast b) \\ast c = a \\ast (b \\ast c)$ holds for all $a, b, c$. For an arithmetic definition, expand both sides; with a table you would have to check all triples.'
          : `Not associative: $(${star(assoc.witness[0], assoc.witness[1])}) \\ast ${L(assoc.witness[2])} = ${L(g.table[g.table[assoc.witness[0]][assoc.witness[1]]][assoc.witness[2]])}$, but $${L(assoc.witness[0])} \\ast (${star(assoc.witness[1], assoc.witness[2])}) = ${L(g.table[assoc.witness[0]][g.table[assoc.witness[1]][assoc.witness[2]]])}$.`,
      ),
    );
    axiomLines.push(
      text(
        comm.holds
          ? 'Commutative: the table is symmetric about its diagonal.'
          : `Not commutative: $${star(comm.witness[0], comm.witness[1])} = ${L(g.table[comm.witness[0]][comm.witness[1]])}$ but $${star(comm.witness[1], comm.witness[0])} = ${L(g.table[comm.witness[1]][comm.witness[0]])}$.`,
      ),
    );
    axiomLines.push(
      text(
        e !== undefined
          ? `Neutral element: $e = ${L(e)}$ (its row and column repeat the header).`
          : 'No neutral element: no row of the table equals the header row while its column equals the header column.',
      ),
    );
    if (e !== undefined) {
      const invs = g.labels.map((_, a) => inverseOf(g, a, e));
      axiomLines.push(
        text(
          invs.every((x) => x !== undefined)
            ? `Inverses: ${invs.map((x, a) => `$\\widehat{${L(a)}} = ${L(x as number)}$`).join(', ')}.`
            : `Not every element has an inverse: $${L(invs.findIndex((x) => x === undefined))} \\ast b \\neq ${L(e)}$ for all $b$ (no $${L(e)}$ in its row).`,
        ),
      );
    }
    const verdict =
      cls.kind === 'group'
        ? `So $\\langle \\mathbb{Z}_{${n}}; \\ast \\rangle$ is a group${comm.holds ? ' (even abelian)' : ''}.`
        : cls.kind === 'monoid'
          ? `So it is a monoid, but not a group.`
          : cls.kind === 'semigroup'
            ? 'So it is a semigroup without a neutral element, hence neither a monoid nor a group.'
            : 'So it is not even a semigroup.';
    const extra: Block[] = [];
    if (cls.kind === 'group' && e !== undefined) {
      const orders = g.labels.map((_, a) => elementOrder(g, a, e));
      const gens = orders.map((o, a) => (o === n ? L(a) : undefined)).filter(Boolean);
      extra.push(
        text(
          `Orders: ${orders.map((o, a) => `$\\operatorname{ord}(${L(a)}) = ${o}$`).join(', ')}. ${
            gens.length
              ? `The group is cyclic with generators $${gens.join(', ')}$.`
              : 'No element has order ' + n + ', so the group is not cyclic.'
          }`,
        ),
      );
    }

    return {
      generator: 'algebraic-structure',
      seed,
      intro: [
        text(`On $\\mathbb{Z}_{${n}} = \\{0, \\dots, ${n - 1}\\}$ define the operation`),
        math(`a \\ast b = R_{${n}}(${op.tex})`),
      ],
      parts: [
        {
          label: 'a',
          prompt: [text('Write down the operation table.')],
          solution: [
            table(
              ['$\\ast$', ...g.labels.map((l) => `$${l}$`)],
              g.table.map((row, a) => [`$${L(a)}$`, ...row.map((b) => `$${L(b)}$`)]),
            ),
          ],
        },
        {
          label: 'b',
          prompt: [
            text(
              `Is $\\langle \\mathbb{Z}_{${n}}; \\ast \\rangle$ a semigroup, a monoid, a group? Is it commutative? Give a counterexample for every axiom that fails.`,
            ),
          ],
          solution: [...axiomLines, text(verdict), ...extra],
        },
      ],
    };
  },
};

// ───────────────────────────── ℤ*ₙ ─────────────────────────────

const UNIT_MODULI = [
  7, 9, 14, 18, 15, 16, 20, 24, 30, 11, 22, 13, 21, 26, 28, 36, 42, 17, 32, 34, 40, 48, 60, 19, 27,
  38, 54, 25, 33, 44, 50,
];

export const unitGroupTask: TaskGenerator = {
  id: 'unit-group',
  title: 'The group $\\mathbb{Z}_n^*$',
  chapter: 5,
  taskTypes: ['cyclic-groups', 'subgroups', 'euler-phi'],
  blurb:
    'List $\\mathbb{Z}_n^*$, compute element orders, decide cyclicity, find generators and all subgroups.',
  generate: (rng, seed) => {
    // Keep the subgroup list exam-sized.
    let n = rng.pick(UNIT_MODULI);
    while (subgroups(znStar(n), 0).length > 10) n = rng.pick(UNIT_MODULI);
    const g = znStar(n);
    const e = 0; // index of 1
    const L = (i: number) => g.labels[i];
    const order = g.labels.length;
    const orders = g.labels.map((_, a) => elementOrder(g, a, e));
    const gens = orders.map((o, a) => (o === order ? L(a) : undefined)).filter(Boolean) as string[];
    const subs = subgroups(g, e);
    const fac = factorize(n);
    const phiExpl = fac
      .map(([p, k]) => (k === 1 ? `(${p} - 1)` : `${p}^{${k - 1}}(${p} - 1)`))
      .join(' \\cdot ');
    const cyclicReason =
      gens.length > 0
        ? `Yes: $${gens[0]}$ has order $${order} = |\\mathbb{Z}_{${n}}^*|$, so $\\mathbb{Z}_{${n}}^* = \\langle ${gens[0]} \\rangle$ is cyclic (Definition 5.15). Generators: $${gens.join(', ')}$ — there are $\\varphi(${order}) = ${phi(order)}$ of them, as in every cyclic group of order ${order}.`
        : `No: the largest element order is $${Math.max(...orders)} < ${order}$, so no element generates the group (consistent with Theorem 5.15: $${n}$ is not of the form $2, 4, p^e, 2p^e$).`;
    const subRows = subs.map((h) => {
      const gen1 = h.find((a) => generated(g, [a], e).length === h.length);
      return [
        `$${setTex(h.map(L))}$`,
        `$${h.length}$`,
        gen1 !== undefined ? `$\\langle ${L(gen1)} \\rangle$` : 'not cyclic',
      ];
    });
    const aIdx = rng.int(1, order - 1);
    const big = rng.int(100, 999) * 10 ** rng.int(1, 3) + rng.int(0, 99);
    const ordA = orders[aIdx];
    let powIdx = e;
    for (let k = 0; k < big % ordA; k++) powIdx = g.table[powIdx][aIdx];
    const powA = L(powIdx);
    return {
      generator: 'unit-group',
      seed,
      intro: [text(`Consider the group $\\langle \\mathbb{Z}_{${n}}^*; \\odot \\rangle$.`)],
      parts: [
        {
          label: 'a',
          prompt: [
            text(
              `List the elements of $\\mathbb{Z}_{${n}}^*$ and compute $|\\mathbb{Z}_{${n}}^*|$ with Euler's formula.`,
            ),
          ],
          solution: [
            math(
              `\\mathbb{Z}_{${n}}^* = \\{a \\in \\mathbb{Z}_{${n}} : \\gcd(a, ${n}) = 1\\} = ${setTex(g.labels)}`,
            ),
            math(`|\\mathbb{Z}_{${n}}^*| = \\varphi(${n}) = ${phiExpl} = ${phi(n)}`),
          ],
        },
        {
          label: 'b',
          prompt: [text('Determine the order of every element.')],
          solution: [
            table(
              ['$a$', ...g.labels.map((l) => `$${l}$`)],
              [['$\\operatorname{ord}(a)$', ...orders.map((o) => `$${o}$`)]],
            ),
            text(
              `Every order divides $${order}$ (Lagrange, Theorem 5.8). Shortcut: once $a^k = 1$ for a divisor $k$ of ${order}, the order divides $k$.`,
            ),
          ],
        },
        {
          label: 'c',
          prompt: [text(`Is $\\mathbb{Z}_{${n}}^*$ cyclic? If so, give all generators.`)],
          solution: [text(cyclicReason)],
        },
        {
          label: 'd',
          prompt: [text(`Give all subgroups of $\\mathbb{Z}_{${n}}^*$.`)],
          solution: [
            table(['Subgroup', 'Order', 'Generated by'], subRows),
            text(
              `Each order divides ${order} (Theorem 5.8). Every $\\langle a \\rangle$ is a subgroup; ${
                subRows.some((r) => r[2] === 'not cyclic')
                  ? 'the non-cyclic ones are generated by two elements.'
                  : 'here every subgroup is cyclic.'
              }`,
            ),
          ],
        },
        {
          label: 'e',
          prompt: [text(`Compute $${L(aIdx)}^{${big}}$ in $\\mathbb{Z}_{${n}}^*$.`)],
          solution: [
            text(
              `From (b), $\\operatorname{ord}(${L(aIdx)}) = ${ordA}$, so exponents can be reduced modulo ${ordA}: $${big} = ${Math.floor(big / ordA)} \\cdot ${ordA} + ${big % ordA}$.`,
            ),
            math(
              `${L(aIdx)}^{${big}} = (${L(aIdx)}^{${ordA}})^{${Math.floor(big / ordA)}} \\odot ${L(aIdx)}^{${big % ordA}} = ${L(aIdx)}^{${big % ordA}} = ${powA}`,
            ),
          ],
        },
      ],
    };
  },
};

// ───────────────────────────── polynomial factorization ─────────────────────────────

const linear = (alpha: number, p: number): P => [mod(-alpha, p), 1];

function factorSteps(a: P, p: number): { blocks: Block[]; factors: P[] } {
  const blocks: Block[] = [];
  const factors: P[] = [];
  let rest = a;
  for (;;) {
    const rs = Poly.roots(rest, p);
    if (rs.length === 0 || Poly.degree(rest) <= 1) break;
    const alpha = rs[0];
    const q = Poly.divmod(rest, linear(alpha, p), p).q;
    blocks.push(
      text(
        `$${alpha}$ is a root of $${pt(rest)}$, so $(${pt(linear(alpha, p))})$ divides it (Lemma 5.29). Division gives $${pt(rest)} = (${pt(linear(alpha, p))})(${pt(q)})$.`,
      ),
    );
    factors.push(linear(alpha, p));
    rest = q;
  }
  const d = Poly.degree(rest);
  if (d === 1) {
    factors.push(rest);
  } else if (d <= 3) {
    blocks.push(
      text(
        `$${pt(rest)}$ has degree ${d} and no root in $\\mathrm{GF}(${p})$, so it is irreducible (Corollary 5.30).`,
      ),
    );
    factors.push(rest);
  } else if (d >= 4) {
    const f = Poly.nontrivialFactor(rest, p);
    if (f) {
      const q = Poly.divmod(rest, f, p).q;
      blocks.push(
        text(
          `$${pt(rest)}$ has no root, so it has no linear factor. Trying the monic irreducible quadratics over $\\mathrm{GF}(${p})$ gives $${pt(rest)} = (${pt(f)})(${pt(q)})$, both irreducible since they have no roots.`,
        ),
      );
      factors.push(f, q);
    } else {
      blocks.push(
        text(
          `$${pt(rest)}$ has no root and is not divisible by any monic irreducible quadratic, so it is irreducible.`,
        ),
      );
      factors.push(rest);
    }
  }
  return { blocks, factors };
}

function productTex(fs: readonly P[]): string {
  const counts = new Map<string, number>();
  for (const f of fs) counts.set(pt(f), (counts.get(pt(f)) ?? 0) + 1);
  return [...counts].map(([t, k]) => (k === 1 ? `(${t})` : `(${t})^{${k}}`)).join('');
}

export const factorTask: TaskGenerator = {
  id: 'polynomial-factorization',
  title: 'Roots and factorization over $\\mathrm{GF}(p)$',
  chapter: 5,
  taskTypes: ['roots-irreducibility', 'polynomial-arithmetic', 'units-zerodivisors'],
  blurb:
    'Find roots, factor into irreducibles, and decide whether $\\mathrm{GF}(p)[x]_{a(x)}$ is a field.',
  generate: (rng, seed) => {
    const p = rng.pick([2, 3, 3, 5, 5, 7]);
    const shapes =
      p === 2
        ? [
            [1, 1, 2],
            [1, 3],
            [2, 2],
            [1, 1, 3],
            [1, 2, 2],
          ]
        : [
            [1, 1, 2],
            [1, 2],
            [1, 3],
            [2, 2],
            [1, 1, 1, 2],
          ];
    let a: P = [];
    for (let attempt = 0; attempt < 200; attempt++) {
      const shape = rng.pick(shapes);
      const fs = shape.map((d) => {
        const irr = Poly.monicPolys(d, p).filter((f) => Poly.isIrreducible(f, p));
        return rng.pick(irr);
      });
      a = fs.reduce((acc, f) => Poly.mul(acc, f, p), [1] as P);
      const deg = Poly.degree(a);
      if (deg >= 3 && deg <= 5 && Poly.roots(a, p).length >= 1) break;
    }
    const values = Array.from({ length: p }, (_, x) => Poly.evaluate(a, x, p));
    const rs = Poly.roots(a, p);
    const { blocks, factors } = factorSteps(a, p);
    const [f1, ...more] = factors;
    const g1 = f1;
    const g2 = more.reduce((acc, f) => Poly.mul(acc, f, p), [1] as P);
    return {
      generator: 'polynomial-factorization',
      seed,
      intro: [text(`Consider the polynomial over $\\mathrm{GF}(${p})$`), math(`a(x) = ${pt(a)}`)],
      parts: [
        {
          label: 'a',
          prompt: [text(`Find all roots of $a(x)$ in $\\mathrm{GF}(${p})$.`)],
          solution: [
            table(
              ['$\\alpha$', ...values.map((_, x) => `$${x}$`)],
              [['$a(\\alpha)$', ...values.map((v) => `$${v}$`)]],
            ),
            text(`Roots: $${setTex(rs)}$.`),
          ],
        },
        {
          label: 'b',
          prompt: [text('Factor $a(x)$ into irreducible polynomials.')],
          solution: [...blocks, math(`a(x) = ${productTex(factors)}`)],
        },
        {
          label: 'c',
          prompt: [text(`Is $\\mathrm{GF}(${p})[x]_{a(x)}$ a field? If not, give a zero divisor.`)],
          solution: [
            text(
              `No. By Theorem 5.37 it is a field iff $a(x)$ is irreducible, and $a(x)$ is reducible. Explicitly, $(${pt(g1)}) \\cdot (${pt(g2)}) = a(x) \\equiv_{a(x)} 0$, although both factors are non-zero elements of $\\mathrm{GF}(${p})[x]_{a(x)}$ (their degrees are below $${Poly.degree(a)}$). So $${pt(g1)}$ is a zero divisor.`,
            ),
          ],
        },
      ],
    };
  },
};

// ───────────────────────────── extension fields ─────────────────────────────

function polyEuclidLines(m: P, a: P, p: number): Block[] {
  const lines: string[] = [];
  let [r0, r1] = [m, a];
  while (!Poly.isZero(r1)) {
    const { q, r } = Poly.divmod(r0, r1, p);
    lines.push(
      `${pt(r0)} = (${pt(q)}) \\cdot (${pt(r1)}) + ${Poly.isZero(r) ? '0' : `(${pt(r)})`}`,
    );
    [r0, r1] = [r1, r];
  }
  return [
    math(
      `\\begin{aligned} ${lines.map((l) => l.replace(' = ', ' &= ')).join(' \\\\ ')} \\end{aligned}`,
    ),
  ];
}

export const fieldTask: TaskGenerator = {
  id: 'extension-field',
  title: 'Computing in $\\mathrm{GF}(p)[x]_{m(x)}$',
  chapter: 5,
  taskTypes: ['extension-fields', 'roots-irreducibility', 'cyclic-groups'],
  blurb:
    'Show $m(x)$ is irreducible, multiply and invert in the extension field, and check whether $x$ generates its multiplicative group.',
  generate: (rng, seed) => {
    const [p, d] = rng.pick([
      [2, 3],
      [2, 3],
      [3, 2],
      [3, 3],
      [5, 2],
      [7, 2],
    ] as const);
    const irr = Poly.monicPolys(d, p).filter((f) => Poly.isIrreducible(f, p) && f[0] !== 0);
    const m = rng.pick(irr);
    const nonzero = Poly.quotientElements(m, p).filter((f) => !Poly.isZero(f));
    const pickElem = (minDeg: number) => {
      let f: P;
      do f = rng.pick(nonzero);
      while (Poly.degree(f) < minDeg);
      return f;
    };
    const a = pickElem(d - 1);
    const b = pickElem(1);
    const prod = Poly.mul(a, b, p);
    const prodR = Poly.divmod(prod, m, p);
    let c: P;
    do c = pickElem(1);
    while (Poly.equals(c, [0, 1]));
    const inv = Poly.inverseMod(c, m, p) as P;
    const size = p ** d;
    const groupOrder = size - 1;
    // order of x
    let ordX = 1;
    let pw: P = [0, 1];
    const powers: P[] = [[0, 1]];
    while (!Poly.equals(pw, [1]) && ordX <= groupOrder) {
      pw = Poly.mulMod(pw, [0, 1], m, p);
      powers.push(pw);
      ordX++;
    }
    const primeDivs = factorize(groupOrder).map(([q]) => q);
    const values = Array.from({ length: p }, (_, x) => Poly.evaluate(m, x, p));
    const orderSolution: Block[] =
      ordX <= 26
        ? [
            text(
              `The multiplicative group has $${size} - 1 = ${groupOrder}$ elements. Compute powers of $x$ until reaching $1$:`,
            ),
            table(
              ['$k$', '$x^k$'],
              powers.map((f, k) => [`$${k + 1}$`, `$${pt(f)}$`]),
            ),
            text(
              ordX === groupOrder
                ? `$\\operatorname{ord}(x) = ${ordX}$: $x$ generates the multiplicative group (which is cyclic by Theorem 5.40).`
                : `$\\operatorname{ord}(x) = ${ordX} < ${groupOrder}$, so $x$ does not generate the multiplicative group.`,
            ),
          ]
        : [
            text(
              `The multiplicative group has order $${groupOrder} = ${factorize(groupOrder)
                .map(([q, k]) => (k === 1 ? `${q}` : `${q}^{${k}}`))
                .join(
                  ' \\cdot ',
                )}$. $x$ is a generator iff $x^{${groupOrder}/q} \\neq 1$ for every prime $q \\mid ${groupOrder}$:`,
            ),
            table(
              ['$q$', `$x^{${groupOrder}/q}$`],
              primeDivs.map((q) => [
                `$${q}$`,
                `$${pt(Poly.powMod([0, 1], groupOrder / q, m, p))}$`,
              ]),
            ),
            text(
              ordX === groupOrder
                ? `None equals $1$, so $\\operatorname{ord}(x) = ${groupOrder}$ and $x$ is a generator.`
                : `One of them equals $1$, so $\\operatorname{ord}(x) = ${ordX} < ${groupOrder}$ and $x$ is not a generator.`,
            ),
          ];
    const euclid = Poly.extendedGcdPoly(m, c, p);
    return {
      generator: 'extension-field',
      seed,
      intro: [text(`Let $m(x) = ${pt(m)} \\in \\mathrm{GF}(${p})[x]$.`)],
      parts: [
        {
          label: 'a',
          prompt: [
            text(
              `Show that $F = \\mathrm{GF}(${p})[x]_{m(x)}$ is a field. How many elements does it have?`,
            ),
          ],
          solution: [
            table(
              ['$\\alpha$', ...values.map((_, x) => `$${x}$`)],
              [['$m(\\alpha)$', ...values.map((v) => `$${v}$`)]],
            ),
            text(
              `$m(x)$ has degree ${d} and no root, so it is irreducible (Corollary 5.30), and $F$ is a field (Theorem 5.37). Its elements are the polynomials of degree $< ${d}$: $|F| = ${p}^{${d}} = ${size}$.`,
            ),
          ],
        },
        {
          label: 'b',
          prompt: [text(`Compute $(${pt(a)}) \\cdot (${pt(b)})$ in $F$.`)],
          solution: [
            math(`(${pt(a)})(${pt(b)}) = ${pt(prod)}`),
            text(
              `Reduce modulo $m(x)$: $${pt(prod)} = (${pt(prodR.q)}) \\cdot m(x) + ${pt(prodR.r)}$.`,
            ),
            math(`(${pt(a)}) \\cdot (${pt(b)}) = ${pt(prodR.r)} \\text{ in } F`),
          ],
        },
        {
          label: 'c',
          prompt: [text(`Compute the inverse of $${pt(c)}$ in $F$.`)],
          solution: [
            text('Extended Euclid for $m(x)$ and $' + pt(c) + '$:'),
            ...polyEuclidLines(m, c, p),
            text(
              `Back-substitution gives $1 = (${pt(euclid.u)}) \\cdot m(x) + (${pt(euclid.v)}) \\cdot (${pt(c)})$, so modulo $m(x)$:`,
            ),
            math(`(${pt(c)})^{-1} = ${pt(inv)}`),
            text(
              `Check: $(${pt(c)})(${pt(inv)}) = ${pt(Poly.mul(c, inv, p))} \\equiv_{m(x)} ${pt(Poly.mulMod(c, inv, m, p))}$.`,
            ),
          ],
        },
        {
          label: 'd',
          prompt: [text(`Is $x$ a generator of the multiplicative group $F^*$?`)],
          solution: orderSolution,
        },
      ],
    };
  },
};
