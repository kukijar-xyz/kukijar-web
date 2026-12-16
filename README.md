# kukijar-web

React Router framework SSR frontend for kukijar. React, TypeScript, Tailwind v4, Radix and TipTap; the Go backend is a separate repository and service.

## Development

Use Node 24. Run `npm ci --include=dev`, copy `.env.example` to `.env`, then `npm run dev`. Set GO_API_URL to the Go service origin and APP_URL to this frontend's public origin. The Go service must use that same public APP_URL for OAuth and generated links.

`npm run check` runs formatting checks, lint, typechecking, unit tests and the production build. `npm run test:e2e` runs browser checks. `npm run api:generate` downloads the pinned OpenAPI snapshot and regenerates types; docs/api-gaps.md tracks the current contract and any outstanding gaps.

## Deployment

Create a dynamic Railway Website named `kukijar-web` in the same project and environment as Go. Leave automatic GitHub deployments disabled. The Dockerfile runs the React Router SSR server. Railway supplies `PORT`.

Under GitHub **Settings → Secrets and variables → Actions**, add these repository settings.

| Type     | Name            | Value                                                                                              |
| -------- | --------------- | -------------------------------------------------------------------------------------------------- |
| Secret   | `RAILWAY_TOKEN` | Railway project token scoped to the target environment                                             |
| Variable | `APP_URL`       | Public HTTPS origin of the website, also configured as the Go service's `APP_URL`                  |
| Variable | `GO_API_URL`    | Private Go origin, including scheme and listening port, such as `http://web.railway.internal:8080` |

Use **Actions → Deploy to Railway → Run workflow** on `main`. After CI passes, the job sets both origins on the website and deploys the selected commit. Pushes and pull requests only run CI.

## Current work

The rewrite is in progress. See docs/decisions.md and docs/api-gaps.md. Work and progress commits are on main, per the owner's request. Generated types and lockfiles are excluded from the 1,000 changed-line commit limit.

## HTTP requests

Page loaders render the initial HTML. Interactive controls call their exact API method and URL using the typed `client` in `app/api/client.ts`. TanStack Query tracks pending, success, and failure states. `ApiForm` and `ApiButton` provide consistent feedback and refresh loader data after a successful write; they do not choose endpoints or dispatch action names.

The browser calls `/api/v1/...` on this frontend. `app/routes/api.ts` forwards that same method, path, and body to Go, adding the HttpOnly session token on the server and checking Origin on writes. Auth token endpoints are not exposed by this proxy.

Run `npm run format` before committing. ESLint requires separate variable declarations and braces around control-flow blocks.

## Local demo: no Go, database or OAuth

```sh
npm ci --include=dev
npm run dev:mock
```

Open **http://127.0.0.1:5173/__demo**. This gives you a fake Ada Lovelace session and opens the feed. The command starts both the React Router dev server (5173) and the local mock API (9198), with hot reload. It overrides the backend URL for this process; your `.env` and real backend are untouched.

Sample pages include `/write`, `/drafts`, `/settings/profile`, `/@ada/learning-topology`, `/@ada/learning-topology/roadmap`, `/reads/thinking-in-systems`, `/notifications`, and `/invites`. Mock drafts, posts, tracks, saves, reactions and profile changes live in memory until you restart the command. Restarting resets the seed data. Unsaved browser recovery copies remain in localStorage until saved or discarded.

Open `/__demo?as=guest` to inspect signed-out pages; `/__demo` switches back to the fake account. This entry point returns 404 outside explicitly enabled local development, including production builds.

For loading and error feedback:

```sh
MOCK_DELAY_MS=1500 npm run dev:mock
MOCK_FAIL_WRITES=1 npm run dev:mock
```

Ctrl+C stops both servers. These fixtures support UI development, not real Go integration. The demo renders Markdown, formulas, quotes and pictures. The Go renderer can differ. Try ISBN `9781603580557` for a local book lookup. Visit `/reads/the-art-of-doing-science` to try leaving a club as a member. Your notes track stays in your profile. The same base fixture server also powers browser tests; local demo state is in `mocks/demo.mjs`.
