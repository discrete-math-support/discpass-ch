# Open Questions & Recorded Assumptions

Status: 2026-09-13. Items move out of here when answered (into an ADR or the
relevant doc).

## Needs an answer from the maintainer

1. **Missing brief sections.** The project brief jumps §2→§5 and §7→§9;
   §3, §4, and §8 were never provided. Confirm nothing from the missing
   sections is lost (e.g. hosting constraints, contributor policy, naming).
2. **angular-eslint.** Not yet approved. Without it the required "lint" CI
   gate and the mechanical kernel-purity boundary (ADR-0005) are blocked.
   Decide before M0.
3. **HS26 lecture schedule.** The roadmap's chapter pacing is extrapolated
   from the HS24 script's proportions. Provide the actual HS26
   lecture/exercise calendar to pin milestone dates.
4. **Script edition.** Is a HS26 edition of the script expected, and could
   numbering shift? Inventory and `scriptRef` metadata are keyed to DM24.
5. **Document hub scope.** Which materials may be published? Assumed: your
   own exercise-session slides and notes — yes; official exercise sheets,
   master solutions, lecture slides — check before publishing (chairs are
   usually strict about master solutions).
6. **Numbered examples (216 in the script).** Should the Atlas mirror the
   script's examples per concept (paraphrased)? Proposed: selectively, where
   an example is load-bearing (e.g. a non-example of transitivity), not
   exhaustively.
7. **Cloudflare Pages / DNS.** Assumed you own discpass.ch and a Cloudflare
   account; deployment setup (project, build config) is an M0 task needing
   your credentials/admin.
8. **Branch protection.** Requires repo-admin action on GitHub (protect
   `main`, require the three status checks, squash-only, delete-on-merge).
   CI workflow files themselves were deferred to the next working session per
   your instruction.
9. **Privacy/analytics.** Assumed: no analytics, no tracking, no cookies
   beyond localStorage in v1. Confirm — relevant later for the TA dashboard,
   which will need an honest privacy note once attempt logs sync to a
   server.

## Ambiguities in the script (do not guess — resolve when authoring)

- **Chapter 2 vs. chapter 6 duplicates.** Equivalence, consequence,
  tautology, satisfiability are defined twice (informally in ch. 2, generally
  in ch. 6). Modeled as `refines` edges in the inventory; confirm the Atlas
  should show both nodes rather than merging them (recommended: show both —
  the distinction *is* course content).
- **Completeness of a calculus** is discussed in §6.4.3 but (unlike
  soundness, Def 6.22) appears not to carry its own definition number.
  Verify against the script when authoring ch. 6 content.
- **Countability definitions** are packed into Definition 3.42 (three
  numbered sub-items). Decide whether the Atlas splits them into separate
  concept nodes (recommended: yes — equinumerosity, domination, countable).
- Some lemmas in starred sections (e.g. L 5.26, T 5.27) are exam-optional;
  the Atlas should carry an `optional` flag sourced from the section's star.

## Assumptions made this session

- Semester HS26 runs Sep 14 – Dec 18, 2026 (14 teaching weeks); exam session
  Jan–Feb 2027.
- Single course, single maintainer/author for v1; no multi-course
  generalization in the data model beyond stable concept ids.
- The existing `CLAUDE.md` Angular style guide was preserved and extended;
  `AGENTS.md` was reduced to a pointer at `CLAUDE.md` so the two cannot
  drift.
- `initial_prompt.md` (the project brief) was added to `.gitignore` alongside
  `helper_files/` — it is background material, not repo content.
- Angular v22 API details asserted in the style guide (Signal Forms,
  `@Service`, zoneless default) are to be verified against angular.dev at
  first use, per CLAUDE.md.
- KaTeX 0.18.7 is current as of 2026-09-13 (npm registry); re-verify at
  install.
- Documents are published via the PR workflow, not in-site upload with auth
  (decided 2026-09-14, ADR-0010); responsiveness on all screen sizes is a
  hard requirement (CLAUDE.md, accessibility section).
- Script content policy settled 2026-09-14 (ADR-0008): the script never
  enters the repo; statements are paraphrased, verbatim only in very
  exceptional cases; citations of the script's numbering are always present.
- Module portfolio changes vs. the original brief, accepted in discussion:
  added Unfolding Trainer and prober modes (functions, posets/Hasse);
  Proof Skeleton Builder moved late (authoring risk); Broken Proof Gallery
  treated as a continuous authoring pipeline seeded by §2.2.2.
