# Frontend API additions

Backend snapshot: 71672053d65ef165d30a4964208630b5cd5998cb. No Go source belongs in this repository.
The React implementation assumes these additions. Fixtures will exercise them until the owner updates the Go API.

- Return optional `post_title` on Notification for mobile reactions, private Slop feedback and folded post links. The existing post_html field contains the first chunk only.
- Return optional plain-text `preview` on DraftItem in GET /api/v1/drafts for the desktop cards. Until then the list displays the title without fetching each draft.
- Return an optional `image_urls` map from picture ID to same-origin media path on Draft and author Thread responses. The upload response includes a URL, but an image ID alone cannot restore the preview after reopening.
- Explore can show the network count today. Return optional `network_name` for the first visible follower. Weekly activity currently supplies booleans, so only active and inactive colors are possible until the API supplies weekly counts or intensity levels.
- The feed artboards use abbreviated filter labels (for example “Inference Eng.”). Optional `short_title` on followed tracks would supply that copy. The frontend falls back to the full title.
- Return `title` on Card (feed, saved, track, roadmap and chapter lists), Thread and search kuki items. Empty string means untitled.
- Return optional `read_minutes` on Thread for the byline. The UI omits the estimate when unavailable.
- Return `step_title` for the roadmap breadcrumb and the original `step_id` on Thread so editing preserves the link to the step. Title and step_id already exist in the saved Content model.
- Return immutable user `id` and `theme` (`light`, `dark`, `system`) on GET /api/v1/me. id namespaces existing kk-draft:<uid>:<id> browser recovery copies.
- Accept `theme` on PATCH /api/v1/me and include it in the response.
- GET /api/v1/posts/{id} should describe a deleted post with its owner/track context, or provide a documented tombstone endpoint; the current API returns 404, preventing the old deleted-link view.
- Return optional `club` with `slug`, `title` and optional `cover_url` on GET /api/v1/users/{handle}/tracks/{slug} for the link back to the read and club-managed controls.
- Before profile creation, expose the OAuth provider and suggested display name to the frontend. GET /api/v1/me currently returns only the onboarding_required error. Keep the session token private.
- Proposed POST /api/v1/posts/{id}/review for the author’s “Ask a moderator to look” button on a folded kuki. The demo accepts the request. The production API needs to authorize the author, queue the review once, and return 204.
- Add optional `chapter` with `n` and `title` to club track cards. Include `checked_at` on GET /api/v1/tracks/{id}/steps items for the composer’s checkmarks.
- Include optional `description` and `cadence` on Thread’s `track` for the desktop track summary.

- Return optional `first_post_at` on Profile for “posting since” and a `club` flag on each profile track for its book-club badge. The profile creation date can precede the first post.

Existing OAuth start/callback routes stay proxied. Configure Go APP_URL and OAuth callbacks to the frontend public origin. Tokens stay in HttpOnly kk_at cookies; browser JavaScript never calls the Go API.

Still under construction: remaining forms, editor, route-wide SEO comparison, and visual/flow parity. Passing fixture tests will not establish live-backend integration.
