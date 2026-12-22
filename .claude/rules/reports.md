# Reports (Studio tool + dashboard app)

Payment/attendance reporting exists twice, sharing one data source:

- **Studio tab** — `sanity/tools/reports-tool.tsx`, registered in `sanity.config.ts` `tools`. Renders inside `/studio`.
- **Dashboard app** — `apps/reports/` ("Jam Reports"), a Sanity App SDK app shown on the Sanity dashboard. Its config lives in the **root** `sanity.cli.ts` (`app: { entry: './apps/reports/src/App.tsx' }` with `deployment.appId`): the Sanity CLI resolves the outermost `sanity.config.ts` as project root, so do not add a nested CLI config inside `apps/reports`. Deploy with `pnpm dlx sanity deploy` from the repo root; `pnpm install --ignore-workspace` inside `apps/reports` (it has its own `.npmrc`).
- **Data** — both UIs call `app/api/reports/data/route.ts` (views: `months`, `month`, `jams`). The route authenticates with `lib/reports/studio-auth.ts`: it verifies the caller's Bearer token against the Sanity `users/me` API (id + role required, 5-minute cache). Never expose the route without that check, and never put a token in client code — the Studio/App SDK supply the user's own token.
