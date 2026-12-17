# Jam Reports — Sanity Dashboard app

The App SDK app that shows monthly statements and recent jam rosters in the
Sanity organization dashboard. It is configured by the `app` section of the
repo root's `sanity.cli.ts` (the Sanity CLI resolves the repo root as the
project, so the app cannot have its own nested CLI config) and fetches data
from the site's `/api/reports/data` endpoint, which only answers Sanity
project members.

From the repo root:

- `pnpm exec sanity deploy` — build and deploy to the org dashboard.
  After the first deploy, add the printed app ID to `sanity.cli.ts` as
  `deployment: { appId: '...' }`.
