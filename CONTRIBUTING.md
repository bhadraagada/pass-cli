# Contributing to pass-cli

Thanks for contributing.

## Development setup

1. Fork and clone the repository.
2. Install dependencies:

```bash
npm install
```

3. Build and verify:

```bash
npm run verify
```

## Local workflow

- Use TypeScript strict mode; keep changes small and focused.
- Prefer updating tests when behavior changes.
- Run before opening a PR:

```bash
npm run verify
```

## Commit and pull request guidelines

- Write clear commit messages in imperative form.
- Keep PRs scoped to one concern.
- Include:
  - what changed
  - why it changed
  - test evidence (`npm run verify` output)

## Project structure

- `src/commands/` - CLI command handlers
- `src/core/` - session and pass logic
- `src/utils/` - git and UI helpers
- `tests/` - integration tests

## Reporting issues

Use GitHub issue templates for bug reports and feature requests.

## Code of conduct

By participating, you agree to follow `CODE_OF_CONDUCT.md`.
