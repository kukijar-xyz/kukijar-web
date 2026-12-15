# Kukijar frontend

Apply the engineering, data-safety and Git rules in [docs/backend-AGENTS.md](docs/backend-AGENTS.md).
This is a long-lived companion to the Go repository. Backend rules stay in Go services.
Use ponytail full: the smallest complete, maintainable change; no speculative abstractions.

## Frontend-specific rules

- React Router framework SSR, TypeScript, Tailwind v4, Radix primitives and TipTap.
- The app lives at this repository root, not in a nested web directory.
- SSR reads use loaders. Interactive requests use TanStack Query and the same-origin API proxy; keep the HTTP method and URL at the call site. Never serialize session tokens.
- Validate Origin on every mutation. Preserve backend authorization and validation errors.
- Pages compose UI components from app/components/ui. Use tokens, not raw colors or arbitrary route-level utilities.
- Keep existing URLs, saved content and copy unless docs/decisions.md explicitly records an approved correction.
- Read docs/api-gaps.md for expected API additions; do not use Go page fallbacks for missing fields.
- Work directly on main and push progress to origin, as the user requested. Do not deploy. Commits use Conventional Commits. Push each commit immediately so the owner can follow progress on GitHub.
- Each commit has at most 1,000 changed handwritten lines; generated schema and lockfile are exempt.
- Before committing completed functionality: npm run check. Browser flows: npm run test:e2e.
- Don't count fixture-server tests as real Go integration or visual parity.
