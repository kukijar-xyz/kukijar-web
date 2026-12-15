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

The owner requested TanStack Query for interactive requests, direct endpoint calls at each control, no intent-based action dispatchers, and consistent loading/error feedback throughout. This updates the original loaders/actions-only request plan: SSR reads stay in loaders; browser interactions use the same-origin API proxy with server-only credentials and Origin checks.

The supplied HTML artboards are the visual reference. The cookie notice has screenshot baselines rendered directly from the four supplied desktop/mobile, light/dark artboards; these are reference images, not screenshots approved from our implementation.

Profile edits follow API limits, with help text reflecting those limits. Verified in the referenced Go users service: display name 50 Unicode characters and bio 160; 80/280 are invite-name/note limits, not profile limits.

Data export and account deletion are excluded for now, as requested. Interface icons use lucide-react throughout; the custom Kukijar brand mark remains artwork.
