# Frontend API gaps

No known missing fields or endpoints remain for the current frontend scope at [Go commit 05f54d5](https://github.com/orkhan-huseyn/kukijar/commit/05f54d56154f0abed36079856117d057369960b5). The frontend pins the [OpenAPI contract](https://github.com/orkhan-huseyn/kukijar/blob/05f54d56154f0abed36079856117d057369960b5/api/openapi.yaml) in `scripts/generate-api.mjs`. Run `npm run api:generate` after changing the pin. Commit the generated TypeScript definitions with the callers and fixtures.

## Integration notes

- Run the updated Go API before switching the frontend. Deleting a kuki now returns HTTP 200 with `id`, `label`, `track` and `total`. The Undo page uses that response. GET returns 404 until POST to the restore endpoint succeeds.
- Before profile creation, GET `/api/v1/me` returns HTTP 403 with `error.code` set to `onboarding_required`. Read `provider` and optional `suggested_name` from the top level. After onboarding, use the immutable user ID for draft recovery and PATCH the theme on the same endpoint.
- Draft summaries include a plain-text preview when available. Drafts and author threads supply picture URLs. A thread without a roadmap step returns a null step ID. The editor sends the empty string for no step.
- Cards, threads and search results include titles. Notifications expose `post_title` for titled kukis. Threads include reading time, track description and the linked step when present.
- Profiles include the first post date and club flags. Club track responses include the club and chapter context. Composer step choices include completion timestamps. Explore can name the first followed person in the network.

## Decisions

Feed chips truncate full track titles in the browser. Weekly activity is active or inactive. The reader omits a posting schedule. Moderator review requests are out of scope.

## Release verification

Verify the deployed API revision, OAuth redirects and image upload and reopening against the target environment. Both services need the same public `APP_URL`. Keep the Go origin private and the session cookie HttpOnly.
