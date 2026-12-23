# Kukijar

## Design principles

Treat this as your codebase: you will maintain it for a long time, and many changes will land on top
of yours. For every change, ask what the code would look like after a hundred more changes like it.
Keep the design clean and the complexity low; that matters more than finishing fast.

**New features.** Don't bolt new behaviour onto the side of the existing structure. Find the
cleanest, least invasive place for it. Is there something similar you can generalize, or two things
you can unify? A kuki, a draft and a track share more than they first seem to. Add an abstraction
only when it clearly pays for itself, usually once a third case appears.

**Core paths.** Take extra care with code every request or kuki goes through. Keep optional features in their own modules and limit changes to shared paths to the calls they need.

## Keep changes simple

- Read the surrounding code and check every caller before changing shared behavior.
- Follow existing conventions. Reuse existing code and dependencies before adding new ones.
- Make the smallest complete change. Skip speculative options and flags. Regenerate generated files from their source.
- Fix bugs at their source. Update affected callers, tests and fixtures together, and remove code the change makes obsolete.
- Use clear names, early returns and straightforward conditionals. Keep comments brief and explain decisions that would otherwise be unclear.

## Protect users

- Preserve existing data, URLs and behavior unless the requested change requires otherwise.
- Keep validation, permission checks and error handling intact. Write short, clear user-facing messages.
- Keep secrets, credentials and local environment files out of version control.

## Verify and deliver

- Test new behavior and add a regression test for each bug fix. Cover relevant permissions, limits and failure cases.
- Run the checks described in the [README](README.md). Report what you verified and any checks you skipped. Distinguish mock tests from live integration tests.
- Use scoped Conventional Commits with a clear subject. Keep each commit focused and within 1,000 changed handwritten lines. Generated schemas and lockfiles are exempt.
- Never push to `main`. Work on a branch, push it to `origin` and open a pull request.
- Land pull requests by rebase or squash. Never create merge commits.
- Deploy only when explicitly requested.
