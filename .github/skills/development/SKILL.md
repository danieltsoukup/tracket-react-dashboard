---
name: development
description: Follow the project's plan-first, test-driven development and review workflow when implementing software changes.
---

# Development workflow

1. Before editing, inspect the relevant code and tests, then present a concise plan describing the intended behavior, files or areas to change, and how it will be tested. Wait for explicit user approval before implementation.
2. Use TDD: add or update a focused test that demonstrates the requested behavior, confirm it fails with `make test` for the expected reason, implement the smallest change that makes it pass, and run the relevant tests. If a test is impractical, explain why before proceeding without one.
3. Keep changes minimal and limited to the approved scope. Follow existing patterns and consult [clean-code.md](clean-code.md) for project-specific clean-code guidance.
4. Use `make check` for the recurring frontend test, lint, and build validation. Report what was tested and any checks that could not be run.
5. Keep each logical change small and independently reviewable. Do not commit on the user's behalf. When pausing for review, summarize the changes and provide the exact suggested commit command, including a concise commit message, for the user to run after review. Wait for the user's feedback before continuing.

# Documentation

1. Make sure documentation is up to date with current development.