# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog and this project adheres to Semantic Versioning.

## [0.1.0] - 2026-03-31

### Added

- Initial `pass-cli` MVP with commands: `init`, `save`, `log`, `status`, `back`, `forward`, `goto`, `diff`, and `clear`
- Hidden git-ref based pass storage and session metadata under `.git/passes/`
- Safe branch behavior for saving from non-tip passes (`warn + auto-branch`, `--overwrite` for explicit rewrite)
- `watch` command for automatic snapshotting with debounce
- Branch-aware tree rendering in `pass log`
- OSS project scaffolding: CI workflow, issue templates, PR template, contributing docs, code of conduct, and security policy
