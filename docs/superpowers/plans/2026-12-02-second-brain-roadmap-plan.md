# Second Brain — Research and Plan for Phases 2–5

**Date:** 2026-12-02
**Builds on:** `docs/superpowers/specs/2026-11-25-notes-core-design.md` (Phase 1, on branch `feature/notes-core`, not yet merged)
**Status:** Draft for review. Nothing here is implemented.

## 1. Research summary

Sources (web search, 2026-12-02):

- Forte Labs, Progressive Summarization: https://fortelabs.com/blog/progressive-summarization/
- Forte Labs, Progressive Summarization (core principles): https://fortelabs.com/blog/progressive-summarization-vi-core-principles-of-knowledge-capture/
- Every, Progressive Summarization (practical): https://every.to/praxis/progressive-summarization-a-practical-538062
- Second Brain Playbook 2026 (dev.to): https://dev.to/truongpx396/the-second-brain-playbook-2026-edition-33
- The weekly review as maintenance (dev.to): https://dev.to/secondbrainstarter/the-weekly-review-why-your-second-brain-needs-maintenance-not-just-input-2eda
- Notion second brain guide: https://www.asianefficiency.com/productivity/second-brain-notion/

What the sources agree on, and how each maps to this app:

| Practice | What it means | Where it fits |
|---|---|---|
| **One capture inbox** | Everything lands in one place first; organise later | Phase 1 already does this via `is_processed = false` |
| **Progressive summarisation** | Highlight key passages, then bold the best, then write a short summary at the top | Not planned yet. Needs a highlight syntax in markdown (see §3) |
| **Weekly review** | 15–30 min filter: process the inbox, review active projects, archive dead notes | Phase 3. `is_processed`, `is_archived` and `updated_at` already exist |
| **Links and backlinks** | Notes connect to each other; each note shows what links to it | Phase 2. The `links` table already supports `note → note` |
| **Fast capture and search** | Capture has to be quick, and search has to work | Phase 1 has capture and search. Capture on mobile is the Phase 1 gap to check |
| **Export** | Your notes must be portable | Not planned. Candidate for later |

The sources disagree on how much structure to add. Phase 1 chose the middle path: reuse projects and labels, and no deep folder tree. Keep that.

## 2. What is already in place (Phase 1)

- `notes.is_processed` is in the schema, so the Phase 3 inbox needs no migration.
- `links` supports `from_type`/`to_type` of `note`, `task`, `person`, `project`, with `origin` of `manual` or `wikilink`. Phase 2 needs no schema change.
- Sync rules already replicate `notes` and `links`.
- The migration is recorded on the live Supabase project (`20261125000001`). Column-level checks are still open (see the verification report).

## 3. Phase 2 — `[[note]]` links and backlinks

**Goal:** Type `[[Title]]` in a note body to link it to another note. Each note lists its backlinks.

**Design**

- **Parsing (pure, `packages/core`):** `parseWikiLinks(body): { title: string; start: number }[]`. No DB or React imports, per the package boundary rule.
- **Resolution:** match `[[Title]]` against note titles for the same user, case-insensitively. An unresolved title is shown as a dead link, and it is not stored.
- **Storage:** one `links` row per resolved wikilink, with `origin = 'wikilink'` and `from_type = 'note'`, `to_type = 'note'`. Removing a `[[...]]` from the body deletes only the `wikilink`-origin row. `manual` links are never touched (the spec's invariant).
- **Sync trigger:** on each body save, in the same local write as the body update, diff the wikilinks against the stored `wikilink` rows.
- **Backlinks query (packages/db):** links where `to_id = note.id` and `to_type = 'note'`, joined to the source note. Read both directions, as the spec already calls for.
- **UI:** a "Backlinks" section on the note page, plus `[[` autocomplete in the editor, reusing `SearchPicker` from Phase 1.

**Open decisions**

1. Match by title only, or also by an alias field? Recommend title only for v1.
2. Rename handling: when a note is renamed, existing `[[old title]]` text stays as it is. Recommend not rewriting bodies.

**Tests**

- Unit: `parseWikiLinks` on nested brackets, code fences, an empty `[[]]`, and duplicates.
- DB: a link is created, a removed `[[...]]` deletes only the wikilink row, a `manual` link survives a body edit.
- Silent-failure check (per CLAUDE.md): confirm the backlink row arrives on the second device, not just that the save succeeded.

**Size:** about 8–10 tasks, the same shape as the Phase 1 plans.

## 4. Quick win (can ship with Phase 2): progressive summarisation highlights

Add `==highlighted text==` to markdown and render it as a highlight in `MarkdownPreview`. Then bold stays the second pass, and a "Summary" heading is the third.

- Pure markdown change, no schema change, no sync change.
- Renders on web and mobile through the shared `packages/ui` preview.
- Add a toolbar button in `MarkdownToolbar`.

This gives the progressive-summarisation workflow in an afternoon and does not need the reader mode that the spec defers.

## 5. Phase 3 — Review loop

- **Capture inbox:** a list of notes where `is_processed = false`, ordered oldest first. Processing a note sets `is_processed = true` and can attach a project or labels.
- **Weekly review screen:** three steps: inbox, active projects (tasks and notes per project), archive stale notes (no `updated_at` change in 90 days, not processed or not linked).
- **Daily check-in hook:** the existing `daily_log` / check-in work (see `docs/design/`) gets one line: "N unprocessed notes". Tap opens the inbox.
- **Notifications:** reuse the existing `expo-notifications` setup for a weekly reminder. This is mobile only.

**Schema:** none expected. Confirm the stale-note query uses `updated_at` and `deleted_at` (no manual `deleted_at` filter, per CLAUDE.md. PowerSync excludes tombstones).

## 6. Phase 4 — People (light CRM)

- New `people` table: `id`, `user_id`, `name`, `notes`, standard timestamps. Sync rules, RLS, and `packages/db` in the same change, in that order (CLAUDE.md).
- `@mentions` in note bodies create `links` rows with `to_type = 'person'`, the same pattern as wikilinks.
- Per-person timeline: a query over `links` where `to_type = 'person'`, sorted by the source note's `updated_at`.

**Decision needed:** do people also link to tasks (for "what did I agree to with X")? Recommend yes, since the `links` table already allows it.

**Size:** the largest phase. It needs its own spec before a plan.

## 7. Phase 5 — Later and optional

- **Reader mode and highlights for link captures:** the link preview is already stored. A full-page reader needs fetching and sanitising the article. This is a security-sensitive change (SSRF is already guarded in `enrich-url`). Needs its own spec.
- **AI summarise and "related notes":** needs a model choice and a privacy decision, because note content would leave the device. Use the AI Gateway if we go this way. Needs its own spec.

## 8. Recommended order

1. Finish Phase 1: merge `feature/notes-core` after tests, typecheck and the live-DB column check pass. Fix the mobile typecheck errors on master first, since they are not from this branch.
2. Quick win: `==highlight==` syntax (§4). Small, independent.
3. Phase 2: wikilinks and backlinks (§3). Write the plan from this doc, then build.
4. Phase 3: review loop (§5). Uses existing columns.
5. Phase 4 and 5: write a spec for each before any code (§6, §7).

## 9. Open questions for you

1. **Decided:** the review loop is mobile first. Capture happens there, so the review loop starts there too.
2. **Decided:** the people feature (Phase 4) can wait. Phases 2, 3 and 5 do not depend on it.
3. **Decided:** AI features are wanted, but later. They are needed once the author has worked through their own thoughts, so Phase 5 stays in scope. It still needs its own spec before any code (see §7).
