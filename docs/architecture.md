# Architecture

Status: v1 design, 2026-09. Decisions referenced as ADR-NNNN live in
`docs/decisions/`.

## Overview

discpass.ch is a **static Angular SPA** (no SSR, no backend for v1 — ADR-0002)
deployed to Cloudflare Pages. All mathematical verification runs client-side in
a pure-TypeScript kernel (ADR-0001, ADR-0003). Course content is typed
TypeScript data committed to the repo (ADR-0004). Student progress lives in
`localStorage` behind a swappable interface (ADR-0006) so a Django/Postgres
backend can be added later without touching feature code.

```
┌────────────────────────────────────────────────────────┐
│ features/*        lazy-loaded routes, one per module   │
│   (atlas, prober, algebra-lab, logic-lab, …)           │
├──────────────┬─────────────────────┬───────────────────┤
│ ui/          │ services/           │ content/          │
│ shared dumb  │ ProgressStore,      │ typed concept     │
│ components   │ PlatformService,    │ graph, challenges,│
│ (math, graph)│ MathRenderer        │ document manifest │
├──────────────┴─────────────────────┴───────────────────┤
│ kernel/   pure TS, zero dependencies, no Angular       │
│   relations · algebra · logic · numbers · proofs       │
└────────────────────────────────────────────────────────┘
```

Allowed import directions (enforced by lint rule once a linter lands, by
review until then):

- `kernel` imports **nothing** (not Angular, not rxjs, no browser APIs).
- `content` imports types from `kernel` only.
- `services`, `ui`, `features` may import `kernel` and `content`.
- Nothing imports from `features`.

## Workspace layout

Single-app Angular CLI workspace (deliberately **not** npm workspaces —
ADR-0005). The kernel is a folder with a path alias, not a package.

```
src/
  main.ts, styles.css, index.html
  kernel/                  # @kernel/* — pure TS, vitest-tested
    relations/
    algebra/
    logic/
    numbers/
    proofs/
    core/                  # Verdict types, finite-set utilities, seeded RNG
  content/                 # @content/* — typed course data
    concepts/              # concept graph, one file per chapter
    challenges/            # prober challenges, broken proofs, skeletons
    documents.ts           # manifest of files in public/documents/
  app/
    app.ts, app.config.ts, app.routes.ts
    services/              # PlatformService, ProgressStore, MathRenderer
    ui/                    # shared presentational components
    features/              # one folder per lazy route
      atlas/
      prober/
      algebra-lab/
      logic-lab/
      proofs/
      documents/
public/
  documents/               # committed course documents (slides, sheets)
docs/
  architecture.md, roadmap.md, content-inventory.md, open-questions.md
  decisions/               # ADRs
```

Path aliases in `tsconfig.json`: `@kernel/* → src/kernel/*`,
`@content/* → src/content/*`. Components are scaffolded with
`ng generate`; kernel and content files are plain TS created by hand (no
Angular artifacts there).

## Kernel API surface

Design rules:

1. **Everything is finite and explicit.** Universes are readonly arrays;
   relations are sets of index pairs; group operations are lookup tables.
   No symbolic computation, no unbounded search.
2. **Every checker returns a `Verdict`, never a boolean.**

```ts
type Verdict<W> =
  | { readonly holds: true }
  | { readonly holds: false; readonly witness: W };
```

The witness is the pedagogy: the violating triple, the failing clause pair,
the element without an inverse. UI components render witnesses; they never
recompute them.

3. **Pure functions over immutable inputs.** No classes with mutable state; a
   student interaction produces a new value, signals + `computed()` do the
   recomputation in the UI layer.

### `kernel/relations`

- `FiniteRelation`: universe + pair set representation.
- Property checkers: `reflexive`, `irreflexive`, `symmetric`, `antisymmetric`,
  `transitive`, each returning `Verdict` with the specific violating
  element/pair/triple.
- Derived: `isEquivalence`, `equivalenceClasses`, `isPartialOrder`,
  `hasseEdges` (cover relation), special elements (minimal/maximal/
  least/greatest, upper/lower bounds, meet/join, `isLattice`), composition,
  inverse, transitive closure.
- Functions as relations: `isFunction`, `injective`, `surjective`,
  `bijective` — same witness pattern.
- Challenge evaluation: given a required property profile (e.g. "transitive ∧
  ¬reflexive ∧ ¬symmetric"), check a student-built relation and report which
  constraint fails and why.

### `kernel/algebra`

- `CayleyTable`: finite magma as an n×n index table.
- Axiom checkers with witnesses: closure (by construction), `neutralElement`,
  `associative` (names the failing triple), `inverses`, `commutative` →
  classification: magma / monoid / group / abelian group.
- Group analysis: element orders, `generatedSubgroup`, all subgroups (sizes
  are small), subgroup lattice, cosets of a subgroup (Lagrange as a
  partition), homomorphism check between two tables, cyclicity + generators.
- `Zm`: ring ℤ_m — add/mul tables, units (ℤ*_m), zero divisors, inverses via
  extended Euclid. This powers the clock model.
- `PolyFp`: polynomials over 𝔽_p — arithmetic, division with remainder, gcd,
  irreducibility test (trial division by lower-degree polys; degrees stay
  tiny), evaluation, roots, interpolation.
- `QuotientRing`: 𝔽_p[x]/(m(x)) — element enumeration, operation tables,
  unit/zero-divisor detection. Same API shape as `Zm` so the UI can present
  "the same story one level up".

### `kernel/logic`

- Propositional AST (`¬ ∧ ∨ → ↔`), truth-table generation (bounded variable
  count), `equivalent`, `consequence` (F ⊨ G), `tautology`, `satisfiable` —
  witnesses are truth assignments.
- CNF/DNF conversion, clause-set extraction.
- Resolution: `resolvent(K1, K2, L)` validation — is the student's proposed
  clause a correct resolvent of the chosen pair? Which literal clashes?
  Derivation state tracking to the empty clause.
- First-order fragment for **finite model checking**: terms, predicates,
  quantifiers evaluated over a small explicit universe with explicit
  function/predicate interpretations (the script's `Definition 6.34`
  structure, finitized). Used by the Model Builder. No unification, no
  theorem proving — evaluation only, which is decidable here.

### `kernel/numbers`

Support module: divisibility, `egcd`, modular inverse, CRT solving, prime
factorization of small integers, Euler φ. Exists to serve the algebra and
clock-model features, not as a feature itself.

### `kernel/proofs`

- Proof-skeleton validation: steps as nodes, "uses" edges; check that a
  student ordering is a topological order of the authored dependency DAG, and
  report the first step whose prerequisites are missing.
- Pattern metadata (direct, contrapositive, contradiction, cases, induction,
  counterexample, pigeonhole) keyed to script §2.6.

## Content model

Content is **code** (ADR-0004): typed TS objects, validated at compile time
and by a vitest suite (no dangling edges, no duplicate ids, every concept
renders).

```ts
type ConceptKind = 'definition' | 'theorem' | 'lemma' | 'corollary' | 'notation';

interface Concept {
  readonly id: ConceptId;            // stable slug, e.g. 'equivalence-relation'
  readonly kind: ConceptKind;
  readonly scriptRef: string;        // e.g. 'Definition 3.19' (DM24 numbering)
  readonly chapter: number;
  readonly title: string;
  readonly statement: string;        // paraphrase (verbatim only exceptionally, ADR-0008), KaTeX
  readonly dependsOn: readonly ConceptId[];  // prerequisite edges
  readonly unfolding?: readonly ProofObligation[]; // "to show X, show …"
}
```

- `ConceptId` is a string-literal union exported from the concept files, so a
  typo'd dependency edge is a **compile error**, and reverse edges ("used by")
  are derived, not authored.
- `scriptRef` is metadata keyed to the DM24 script; if numbering shifts in a
  future edition only this field changes, ids are stable.
- `unfolding` is shared between the Atlas (inline unfolding display) and the
  Unfolding Trainer (drill mode).
- Challenges (prober tasks, broken proofs, skeletons) live in
  `content/challenges/`, referencing concepts by id.
- The document hub — the site's most important feature — is a typed manifest
  (`content/documents.ts`) over files committed to `public/documents/hs26/`
  (filename convention `YYYY-MM-DD_weekNN_topic.pdf`). Publishing is PR-based
  (ADR-0010): file + one manifest entry, squash-merge deploys; CI checks
  manifest ↔ files consistency both ways. No in-site upload and no auth in
  v1. Only material the maintainer has the right to publish (CLAUDE.md,
  content rights).

`docs/content-inventory.md` is the authoring source: it lists every numbered
item of the script with identified dependency edges, to be transcribed into
`content/concepts/` chapter by chapter (paraphrased, per ADR-0008).

## Persistence abstraction

```ts
interface ProgressStore {
  load(key: ProgressKey): Promise<ProgressRecord | undefined>;
  save(key: ProgressKey, record: ProgressRecord): Promise<void>;
  list(prefix: string): Promise<ProgressKey[]>;
  clear(): Promise<void>;
}
```

- The API is async even though v1 is synchronous `localStorage`, so the future
  Django-backed implementation is a drop-in (ADR-0006).
- v1 implementation: `LocalStorageProgressStore`, namespaced keys, versioned
  schema (`v1:` prefix) so migrations are possible.
- **All** browser-API access (`localStorage`, `window`, `document`) goes
  through the single `PlatformService` guarding with
  `isPlatformBrowser(inject(PLATFORM_ID))`. Enabling prerendering later means
  auditing one file.
- No accounts, no analytics, no network calls in v1. Attempt logs for the
  future TA dashboard are recorded locally in the same store so history isn't
  lost when the backend arrives.

## Rendering

- **Math**: KaTeX (ADR-0007), lazy-loaded so it stays out of the initial
  bundle (relevant: 500 kB initial-budget warning in `angular.json`). Rendered
  through one `MathRenderer` service / directive; MathML output enabled for
  screen readers (WCAG AA requirement). All LaTeX strings are authored in the
  repo — no user-supplied LaTeX in v1, so KaTeX's `trust` stays off and
  `throwOnError: false` guards content typos.
- **Graphs** (concept graph, Hasse diagrams, subgroup lattices): hand-rolled
  SVG components. The objects are small (≤ ~30 nodes); layered/topological
  layout for DAGs is a kernel-adjacent pure function. No graph library unless
  the Atlas outgrows this (would require dependency approval per CLAUDE.md).
- **Interactive boards** (relation matrix, Cayley table, clock face): plain
  Angular components over SVG/HTML grids, state in signals, verdicts via
  `computed()` on kernel calls. Everything keyboard-operable (WCAG).
- **Responsive layout** (hard requirement, see CLAUDE.md): Tailwind
  breakpoints, mobile-first for reading surfaces (document hub, Atlas —
  students open the slides list on their phone in the session). Interactive
  boards stay touch-usable: adequate touch targets, pan/zoom or horizontal
  scroll containers where a grid cannot shrink, never a broken squeeze.
  Wide-screen layouts are progressive enhancement over a working phone
  layout, not the other way around.

## Testing & CI

- Kernel + content validation: plain `vitest run` (fast, no browser).
- Components: `ng test` (`@angular/build:unit-test`, vitest + jsdom).
- CI (GitHub Actions, to be added — see roadmap): typecheck (`ng build`),
  lint (**blocked**: no linter installed yet; angular-eslint pending
  approval — see open-questions), `vitest run`. All three are required status
  checks on PRs to protected `main`.

## Non-goals for v1

Accounts, server-side anything, spaced-repetition scheduling (data model
should not preclude it), TA dashboard (needs backend), mobile apps.
