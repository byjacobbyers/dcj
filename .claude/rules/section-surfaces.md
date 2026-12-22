# Section surfaces (primary / secondary)

Every section background means the same thing on every block:

- **transparent** — the page's base black shows through.
- **primary** — the hero look: base black palette, white default buttons. Identical to transparent on the base page, but *pinned*: `[data-surface='primary']` resets the variables, so a primary section renders the same even nested inside another surface.
- **secondary** — the raised off-gray band (`#262626`): cards drop to `#171717`, borders/inputs lighten, and **default buttons go black** for contrast.

## How it works

Sections set `data-surface` via `sectionSurfaceAttrs(bg)` and paint with `sectionSemanticSurfaceClasses(bg)` (`bg-background text-foreground`). The CSS that gives those attributes meaning is **generated**: `[data-surface='primary']` and `[data-surface='secondary']` variable blocks are emitted by `pnpm tokens:build` from `color.dark` and `color.surface-secondary` in `tokens/color.json`. To tune the gray band, edit the `surface-secondary` token group and rebuild — never hand-write surface CSS.

## Rules

- **Never hardcode a CTA's button variant by background** (`variant={bg === 'secondary' ? … }` is the old bug). A default `<Button>` already follows the surface: white on black, black on gray.
- **`--primary` is a fill, not an accent.** Text accents (links, `mark`, eyebrows) use `text-foreground` — visually identical on base surfaces — so the secondary remap can repoint `--primary` without dimming links. Don't add new `text-primary` copy inside sections.
- The form block uses the same semantic classes as everyone else. There is no special-cased surface helper; don't reintroduce one.
- Print forces the light palette on these surfaces too (handled in the generated CSS).
