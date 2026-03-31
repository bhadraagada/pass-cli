import { loadSession, persistMeta } from "../core/session.js";
import { getCurrentPass, getMaxPassId, isCurrentAtTip, truncateAfterCurrent } from "../core/pass.js";
import { PassEntry } from "../types.js";
import {
  checkoutCommit,
  createCommitFromTree,
  createSnapshotTree,
  ensureGitAvailable,
  updateRef
} from "../utils/git.js";
import { success, warn } from "../utils/ui.js";

interface SaveOptions {
  message?: string;
  overwrite?: boolean;
  quietIfNoChanges?: boolean;
  auto?: boolean;
}

export async function runSaveCommand(cwd: string, options: SaveOptions): Promise<void> {
  const session = await loadSession(cwd);
  await ensureGitAvailable(session.paths.repoRoot);

  const current = getCurrentPass(session.meta);
  const atTip = isCurrentAtTip(session.meta);

  if (!atTip && !options.overwrite) {
    warn("You are not at the latest pass. Creating a new branch from current pass.");
    warn("Use --overwrite to discard future passes from this point.");
  }

  if (!atTip && options.overwrite) {
    warn("Overwrite enabled. Future passes after current pass will be removed.");
    truncateAfterCurrent(session.meta);
  }

  const treeHash = await createSnapshotTree(session.paths.repoRoot);
  const parentCommit = current?.commit ?? null;

  if (current && current.tree === treeHash) {
    if (!options.quietIfNoChanges) {
      success("No changes detected since current pass. Skipping snapshot.");
    }
    return;
  }

  const nextId = getMaxPassId(session.meta) + 1;
  const message = options.message?.trim() || `${options.auto ? "auto" : "pass"} ${nextId}: snapshot`;
  const commitMessage = `[pass-cli] ${message}`;

  const commitHash = await createCommitFromTree(session.paths.repoRoot, treeHash, parentCommit, commitMessage);

  const passEntry: PassEntry = {
    id: nextId,
    commit: commitHash,
    tree: treeHash,
    message,
    createdAt: new Date().toISOString(),
    parentCommit
  };

  session.meta.passes.push(passEntry);
  session.meta.currentPassId = passEntry.id;

  await updateRef(session.paths.repoRoot, `refs/passes/${session.sessionId}/head`, commitHash);
  await checkoutCommit(session.paths.repoRoot, commitHash, true);
  await persistMeta(session);

  success(`Saved pass ${passEntry.id} (${passEntry.commit.slice(0, 8)})`);
  success(message);
}
