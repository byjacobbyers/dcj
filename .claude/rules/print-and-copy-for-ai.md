# Printing and Copy-for-AI

Pages and events can offer two reader buttons, toggled per document in the Studio (SEO/settings group): `showPrintButton` and `showCopyForAiButton`. They render side by side above the content (`components/print-button`, `components/copy-for-ai-button`).

- **Print is light-mode by design.** `pnpm tokens:build` emits `@media print { :root, .dark, [data-surface=…] { light palette } }`, and `globals.css` has a print block that hides non-printable sections (forms, embeds, video, cover video) and navigation chrome. Don't re-add dark colors or hide content with one-off `print:hidden` sprinkles — extend the globals print block.
- **Copy for AI** fetches the page's `.md` twin (see `ai-readability.md`) and writes it to the clipboard via a `ClipboardItem` promise (required for Safari). If a new route gets the button, it must have a working `.md` twin first.
- When adding the buttons to a new document type: schema toggles, query projection, and the button row in the single component — follow `page-single`/`event-single`.
