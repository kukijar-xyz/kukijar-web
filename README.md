# kukijar-web

React Router framework SSR frontend for kukijar. React, TypeScript, Tailwind v4, Radix and TipTap; the Go backend is a separate repository and service.

## Development

Use Node 24. Run `npm ci --include=dev`, copy `.env.example` to `.env`, then `npm run dev`. Set GO_API_URL to the Go service origin and APP_URL to this frontend's public origin. The Go service must use that same public APP_URL for OAuth and generated links.

`npm run check` runs formatting checks, lint, typechecking, unit tests and the production build. `npm run test:e2e` runs browser checks. `npm run api:generate` downloads the pinned OpenAPI snapshot and regenerates types; missing additions are documented in docs/api-gaps.md.

## Deployment

The Dockerfile and railway.json describe a separate Node service. Nothing deploys automatically from this repository. Set GO_API_URL to the private Go service, APP_URL to the public site, and PORT as supplied by Railway.

## Current work

The rewrite is in progress. See docs/decisions.md and docs/api-gaps.md. Work and progress commits are on main, per the owner's request. Generated types and lockfiles are excluded from the 1,000 changed-line commit limit.

## HTTP requests

Page loaders render the initial HTML. Interactive controls call their exact API method and URL using the typed `client` in `app/api/client.ts`. TanStack Query tracks pending, success, and failure states. `ApiForm` and `ApiButton` provide consistent feedback and refresh loader data after a successful write; they do not choose endpoints or dispatch action names.

The browser calls `/api/v1/...` on this frontend. `app/routes/api.ts` forwards that same method, path, and body to Go, adding the HttpOnly session token on the server and checking Origin on writes. Auth token endpoints are not exposed by this proxy.

Run `npm run format` before committing. ESLint requires separate variable declarations and braces around control-flow blocks.
