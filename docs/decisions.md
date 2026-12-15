# Approved rewrite decisions
The user approved these in the December 15, 2026 conversation:
- Keep open posting and probation; discard older invite-only wording.
- Preserve the supplied design, but use accessible contrast for small text/initials.
- Give the composer title a keyboard-visible focus indicator.
- Desktop at 1200px; hide the right column below that; icon sidebar at 761–959px; mobile through 760px.
- Side columns are sticky and independently scroll when taller than the viewport.
- Global follow management links to /following; per-author pickers remain on profiles.
- Saved opens the owner's profile Saved tab at /saved. Sign out lives in Settings.
- Share the existing Go kk_at session and proxy its OAuth flow.
- The post editor requires JavaScript; roadmap bodies keep the server's 2,000 visible-character limit.
- Generated API types and dependency lockfiles are excluded from the 1,000-line commit limit.
- Keep commits local. No backend changes; report API gaps for the owner to fix separately.
The provided build-plan.md was unavailable. Source behavior and supplied specs fill that gap.

Latest steering: implement the React pages against expected missing API fields; use test fixtures for those fields. Do not fall back to Go pages because a field is missing. The owner will supply API changes separately.

The user subsequently requested all work directly on main and authorized pushing progress to the existing remote.

Push every commit immediately, as explicitly requested by the owner.
