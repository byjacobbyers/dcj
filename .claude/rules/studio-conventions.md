# Studio conventions

- **Retired, not deleted.** Blog posts, team members, and redirects are retired: schemas stay registered (old data keeps rendering, typegen stays stable) but they have no structure pane, no insert-menu entry, and no "new document" option. Retire the same way — remove the surface area, keep the schema — and update the registry-test floor comment when an insert-menu entry goes away.
- **`GLOBAL_NEW_DOCUMENT_TYPES`** in `sanity.config.ts` (currently `page`, `event`) controls the global create menu. New document types must be added there deliberately, not by default.
- Vision is dev-only; tasks, releases, and scheduled drafts are disabled. Don't re-enable plugins "while debugging" and leave them on.
- Structure lives in `sanity/structure/*-structure.ts`, one file per collection, listed in `structure/index.ts` — a new document type without a structure entry is invisible to editors (see `new-document-checklist.md`).
