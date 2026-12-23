# Agent Instructions for Kukijar

## Design Principles

This is your project and your codebase: you will maintain it for a long time, and many changes will
land on top of yours. For every change, ask what the code would look like after a hundred more
changes like it. Keep the design clean and the complexity low; that matters more than finishing
fast.

### New Features

Don't bolt new behaviour onto the side of the existing structure. Find the cleanest, least invasive
place for it. Is there something similar you can generalize, or two things you can unify? A kuki, a
draft and a track share more than they first seem to. Add an abstraction only when it clearly pays
for itself, usually once a third case appears.

Reuse existing code, conventions and dependencies before adding new ones. Skip speculative options
and flags.

#### Core Files

Take extra care with code every request or kuki goes through. Keep optional features in their own
modules and limit changes to these files to the calls they need. The request path:
[`app/root.tsx`](app/root.tsx), [`app/routes.ts`](app/routes.ts),
[`app/api/http.server.ts`](app/api/http.server.ts), [`app/api/proxy.server.ts`](app/api/proxy.server.ts),
[`app/api/forms.server.ts`](app/api/forms.server.ts) and [`app/api/client.ts`](app/api/client.ts).
Every kuki: [`app/components/post-card/`](app/components/post-card/),
[`app/components/post-content.tsx`](app/components/post-content.tsx),
[`app/components/react-bar/`](app/components/react-bar/) and the
[`app/components/shell/`](app/components/shell/) around them.

### Bug Fixes

Fix bugs at their source, not where they show up. Read the surrounding code and check every caller
before changing shared behaviour. Update affected callers, tests and fixtures together, remove code
the fix makes obsolete, and add a regression test.

### All Changes

Make the smallest complete change. Use clear names, early returns and straightforward conditionals.
Keep comments brief and use them to explain decisions that would otherwise be unclear. Regenerate
generated files from their source; never edit them by hand.

Protect users. Preserve existing data, URLs and behaviour unless the requested change requires
otherwise. Keep validation, permission checks and error handling intact. Write short, clear
user-facing messages. Keep secrets, credentials and local environment files out of version control.

### Workflow

- **Before editing**: read the code you will change, its callers and the guide for its area below.
- **Before finishing**: test new behaviour, covering relevant permissions, limits and failure cases.
  Run the checks under [Commands](#commands). Report what you verified and any checks you skipped,
  and tell mock tests apart from live integration tests.
- **Before opening a PR**: use scoped Conventional Commits with a clear subject. Keep each commit
  focused and within 1,000 changed handwritten lines; generated schemas and lockfiles are exempt.

## Contribution Policy (Mandatory)

- **No pushes to `main`.** Work on a branch, push it to `origin` and open a pull request.
- **No merge commits.** Land pull requests by rebase or squash.
- **No unrequested deploys.** Deploy only when explicitly asked.
- **Contributor terms.** Read the [contribution guide](CONTRIBUTING.md) and the
  [Contributor License Agreement](CLA.md) before opening a pull request.

## Commands

Install with `npm ci --include=dev`. Run the app against the mock API with `npm run dev:mock`. Run
`npm run check` (format, lint, types, unit tests, build) before every commit and `npm run test:e2e`
for browser tests. Fix formatting with `npm run format`. Regenerate the API schema with
`npm run api:generate`. Setup and the local demo are in the [README](README.md).

## Area Guides

Read the relevant guide before changing code in its area. If it conflicts with the requested
change, stop and explain why.

- **HTTP requests and the API proxy**: [README: HTTP requests](README.md#http-requests)
- **Images and uploads**: [README: Images](README.md#images)
- **Mock API and demo data (`mocks/`)**: [README: Local demo](README.md#local-demo-no-go-database-or-oauth)
- **Visual baselines (`tests/visual/`)**: [`tests/visual/README.md`](tests/visual/README.md)
