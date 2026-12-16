# Kukijar

Write code that will stay easy to understand and change as the project grows.

## Keep changes simple

- Read the surrounding code and check every caller before changing shared behavior.
- Follow existing conventions. Reuse existing code and dependencies before adding new ones.
- Make the smallest complete change. Keep feature logic close to its callers and introduce abstractions only when they simplify real use cases.
- Fix bugs at their source. Update affected callers, tests and fixtures together, and remove code the change makes obsolete.
- Use clear names, early returns and straightforward conditionals. Keep comments brief and explain decisions that would otherwise be unclear.

## Protect users

- Preserve existing data, URLs and behavior unless the requested change requires otherwise.
- Keep validation, permission checks and error handling intact. Write short, clear user-facing messages.
- Keep secrets, credentials and local environment files out of version control.

## Verify and deliver

- Test new behavior and add a regression test for each bug fix. Cover relevant permissions, limits and failure cases.
- Run the checks described in the [README](README.md). Report what you verified and any checks you skipped. Distinguish mock tests from live integration tests.
- Use scoped Conventional Commits with a clear subject. Keep each commit focused and within 1,000 changed handwritten lines.
- Work on `main` and push each commit to `origin` immediately. Deploy only when explicitly requested.
