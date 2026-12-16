# kukijar-web

React Router framework SSR frontend for kukijar. React, TypeScript, Tailwind v4, Radix and TipTap; the Go backend is a separate repository and service.

## Development

Use Node 24. Run `npm ci --include=dev`, copy `.env.example` to `.env`, then `npm run dev`. Set API_URL to the Go service origin and APP_URL to this frontend's public origin. The Go service must use that same public APP_URL for OAuth and generated links.

`npm run check` runs formatting checks, lint, typechecking, unit tests and the production build. `npm run test:e2e` runs browser checks. `npm run api:generate` downloads the pinned OpenAPI snapshot and regenerates types.

## Deployment

Create a dynamic Railway Website named `kukijar-web` in the same project and environment as Go. Leave automatic GitHub deployments disabled. The Dockerfile runs the React Router SSR server. Railway supplies `PORT`.

Under GitHub **Settings → Secrets and variables → Actions**, add these repository settings.

| Type     | Name            | Value                                                                    |
| -------- | --------------- | ------------------------------------------------------------------------ |
| Secret   | `RAILWAY_TOKEN` | Railway project token scoped to the target environment                   |
| Variable | `APP_URL`       | `https://kukijar.xyz` (also set this as the Go service's `APP_URL`)      |
| Variable | `API_URL`       | `https://api.kukijar.xyz`                                                |
| Variable | `POSTHOG_KEY`   | Optional public PostHog project token. Leave empty to disable analytics. |
| Variable | `POSTHOG_HOST`  | Optional ingestion origin. Defaults to `https://eu.i.posthog.com`.       |

Use **Actions → Deploy to Railway → Run workflow** on `main`. After CI passes, the job sets both origins on the website and deploys the selected commit. Pushes and pull requests only run CI.

## Search and analytics

The frontend forwards `/sitemap.xml`, `/robots.txt`, `/BingSiteAuth.xml`, track RSS and `/og/` images to the backend. Set `APP_URL` on both services to the public frontend origin so links point to the same domain.

Production loads PostHog only when a project token is configured. The token reaches the browser. Never supply a personal API key. The SDK tracks page views across client navigation, interactions and browser errors. Session recording is disabled. Development and the local demo skip analytics.

The React Router server sends product events with `posthog-node`, using the same project token as the browser SDK. [Mutation events](app/mutation-events.server.ts) observe successful writes and posting limits. [Kuki opens](app/routes/post-open.ts) count a mounted reader, so hovering a link does not count. The composer, search and notification loaders record opens, result counts and newly reported probation completions.

The server looks up the signed-in user for tracked writes and reads the posted draft for block counts and types. These requests run in the background. Guest opens use a daily anonymous identifier scoped to one server process. The frontend includes author, inviter and club IDs when supplied. Handles and club slugs have separate properties. The public Person and Read schemas do not guarantee IDs.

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

## Contributing and licensing

Read the [contribution guide](CONTRIBUTING.md) and [Contributor License Agreement](CLA.md) before opening a pull request.

The code is licensed under the [GNU Affero General Public License v3.0](LICENSE). The [name and logo policy](TRADEMARKS.md) covers the kukijar brand.
