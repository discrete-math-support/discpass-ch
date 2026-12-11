# ADR-0013: Past exams only as metadata, linked to VIS

Status: accepted, 2026-12-11

## Context

The exam PDFs (HS17 – FS26) were provided locally for analysis. Exams must
never be committed nor any task reproduced. The VIS Community Solutions portal
asks users not to share whole exam documents with third parties.

## Decision

- `src/content/exams/exams.ts` stores per exam part only: points, difficulty
  stars, mode (short / prove / compute / construct), task-type ids and a gist
  of a few words written in our own phrasing.
- No exam text, numbers or figures appear on the site. Every reference links
  to the VIS portal (`vis-links.ts`); per-exam URLs need an ETH login to look
  up and are filled in by hand, falling back to the category page.
- Integrity is tested: parts must add up to the official task and exam totals.

## Consequences

Students practise on VIS; the site tells them what to practise and where.
The classification was drafted with LLM assistance (see /about) and should be
reviewed by the maintainer over time.
