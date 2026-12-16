# Contributing to kukijar

kukijar is licensed under the [GNU Affero General Public License v3.0](LICENSE). If you run a modified
version as a network service, you must offer its source code to that service's users.

## Contributor License Agreement

Before a pull request can be merged, you need to agree to the [Contributor License Agreement](CLA.md).
You keep the copyright in your work. The CLA lets the maintainer keep licensing the project,
including under other licenses. To agree, put this line in your pull request's description:

> I have read CLA.md and agree to its terms for this and all my future contributions to kukijar.

## Before you open a pull request

- Follow the [README](README.md) to run the frontend with Node 24. Use `npm run dev:mock` for a local session without OAuth.
- Keep each pull request to one change, with tests for new behavior and regression tests for bug fixes.
- Follow the [project conventions](AGENTS.md) and use scoped Conventional Commits.
- Run `npm run check`. For browser changes, install Chromium with `npx playwright install chromium` and run `npm run test:e2e`.
- For UI changes, check desktop and mobile in both themes. Describe what you verified against fixtures and what you verified against a live API.
