# pass-cli: Architecture and Product Plan

## 1) Problem Statement

When coding with AI agents, each pass generates new edits. Over multiple passes:

- It becomes hard to return to a previous pass.
- Committing every pass to git is tedious.
- Frequent micro-commits bloat history with low-signal entries.
- Existing solutions (for example in specific editors) are often editor-locked.

The goal is an editor-agnostic workflow to navigate agent passes without polluting normal git history.

---

## 2) Product Vision

Build `pass-cli`, a Node.js/TypeScript CLI published on npm that provides:

- Lightweight per-pass snapshots
- Back/forward/goto navigation
- Clean separation from main git history
- Safe branching behavior while exploring alternatives
- Works with any editor and agent workflow

---

## 3) Evaluated Approaches

Top candidate ideas discussed:

- **K: Browser-style timeline/tree** (navigation model)
- **G: Agent hook integration** (automatic checkpoint trigger)
- **E: Diff-only storage** (efficient storage model)
- **C: Git reflog/custom refs style** (hidden, git-native backend)

### Unified direction

Use all four in a layered design:

1. **Hook layer (G)** triggers snapshots after agent passes (manual first, auto later).
2. **Timeline model (K)** stores linear history first, then branch/tree history.
3. **Storage backend (C + E)** uses hidden git refs and git object deduplication.
4. **UX layer** exposes simple CLI commands (`save`, `back`, `goto`, etc.).

---

## 4) Final Decisions So Far

- **Package name:** `pass-cli`
- **Language/runtime:** TypeScript + Node.js
- **Distribution:** npm first
- **Ignore behavior:** reuse `.gitignore` (no separate `.passignore` for now)
- **Branch safety behavior:**
  - If user goes to an older pass and edits from there, default behavior is to **warn + auto-branch**.
  - Overwrite history only when user explicitly requests it (for example with a flag).
- **Config location (best for now):** store internal config under `.git/passes/` to avoid workspace clutter.

---

## 5) MVP Scope (v0.1)

### Commands

- `pass init` - initialize pass-cli metadata for the repo
- `pass save [message]` - create a new pass snapshot
- `pass log` - list passes (linear)
- `pass back` - move to previous pass
- `pass forward` - move to next pass
- `pass goto <id>` - jump to pass by id/index
- `pass diff [from] [to]` - compare two passes
- `pass clear` - remove current pass session metadata/history

### Out of scope for v0.1 (planned later)

- Full tree visualization and branch operations
- `pass watch` (file watcher auto-save)
- `pass exec` (agent wrapper)
- `pass commit` (squash/export to normal branch)
- Editor plugins/integrations

---

## 6) Storage Design (initial)

Use hidden git refs + metadata files:

```text
.git/
  refs/
    passes/
      <session-id>/
        head              # current pass commit SHA
  passes/
    <session-id>/
      meta.json           # pass list, pointers, labels, timestamps
      config.json         # per-session config
```

Notes:

- Pass snapshots are stored as git commits referenced under `refs/passes/...`.
- These refs stay out of normal `git log` flows.
- Git object store handles deduplication automatically.

---

## 7) UX Principles

- Keep main git history clean by default.
- Make navigation as easy as browser back/forward.
- Default to safe operations (warn + branch), not destructive overwrite.
- Keep commands explicit, fast, and editor-independent.

---

## 8) Initial Tech Stack

- `commander` for CLI command parsing
- `isomorphic-git` for git plumbing in pure Node
- `chalk` for readable terminal output
- `ora` for minimal progress states
- `tsup` for build/bundle
- `vitest` for tests

---

## 9) Proposed Repository Skeleton

```text
pass-cli/
  package.json
  tsconfig.json
  src/
    index.ts
    commands/
      init.ts
      save.ts
      log.ts
      navigate.ts
      diff.ts
      clear.ts
    core/
      store.ts
      snapshot.ts
      timeline.ts
      config.ts
    utils/
      git.ts
      ui.ts
  tests/
  README.md
```

---

## 10) Open Items (to finalize during implementation)

- Session id format and naming
- Pass id format (index, hash prefix, or both)
- How to represent and render timeline branches in `pass log`
- Overwrite flag naming (`--overwrite`, `--force-overwrite`, etc.)
- Export flow from pass history into normal git commit(s)

---

## 11) Next Step

Scaffold `pass-cli` project (TypeScript + npm), then implement `init` and `save` first as the base for all other commands.
