import { loadSession, persistMeta } from "../core/session.js";
import { getChildren, getCurrentPass, getPassById } from "../core/pass.js";
import {
  checkoutCommit,
  ensureGitAvailable,
  isWorkingTreeClean,
  updateRef
} from "../utils/git.js";
import { success } from "../utils/ui.js";

function requireCurrentPassId(currentPassId: number | null): number {
  if (currentPassId === null) {
    throw new Error("No current pass. Save one first with `pass save`.");
  }
  return currentPassId;
}

export async function runBackCommand(cwd: string): Promise<void> {
  const session = await loadSession(cwd);
  await ensureGitAvailable(session.paths.repoRoot);

  const clean = await isWorkingTreeClean(session.paths.repoRoot);
  if (!clean) {
    throw new Error("Working tree is dirty. Commit, stash, or save changes before navigation.");
  }

  requireCurrentPassId(session.meta.currentPassId);
  const current = getCurrentPass(session.meta);
  if (!current) {
    throw new Error("No current pass.");
  }

  if (!current.parentCommit) {
    throw new Error("No previous pass.");
  }

  const previous = session.meta.passes.find((pass) => pass.commit === current.parentCommit);
  if (!previous) {
    throw new Error("No previous pass.");
  }

  await checkoutCommit(session.paths.repoRoot, previous.commit);
  session.meta.currentPassId = previous.id;
  await updateRef(session.paths.repoRoot, `refs/passes/${session.sessionId}/head`, previous.commit);
  await persistMeta(session);

  success(`Moved to pass ${previous.id} (${previous.commit.slice(0, 8)})`);
}

export async function runForwardCommand(cwd: string): Promise<void> {
  const session = await loadSession(cwd);
  await ensureGitAvailable(session.paths.repoRoot);

  const clean = await isWorkingTreeClean(session.paths.repoRoot);
  if (!clean) {
    throw new Error("Working tree is dirty. Commit, stash, or save changes before navigation.");
  }

  requireCurrentPassId(session.meta.currentPassId);
  const current = getCurrentPass(session.meta);
  if (!current) {
    throw new Error("No current pass.");
  }

  const children = getChildren(session.meta, current.commit);
  if (children.length === 0) {
    throw new Error("No next pass.");
  }

  if (children.length > 1) {
    const branchIds = children.map((child) => child.id).join(", ");
    throw new Error(`Multiple next passes found (${branchIds}). Use \`pass goto <id>\`.`);
  }

  const next = children[0];

  await checkoutCommit(session.paths.repoRoot, next.commit);
  session.meta.currentPassId = next.id;
  await updateRef(session.paths.repoRoot, `refs/passes/${session.sessionId}/head`, next.commit);
  await persistMeta(session);

  success(`Moved to pass ${next.id} (${next.commit.slice(0, 8)})`);
}

export async function runGotoCommand(cwd: string, rawId: string): Promise<void> {
  const session = await loadSession(cwd);
  await ensureGitAvailable(session.paths.repoRoot);

  const clean = await isWorkingTreeClean(session.paths.repoRoot);
  if (!clean) {
    throw new Error("Working tree is dirty. Commit, stash, or save changes before navigation.");
  }

  const passId = Number.parseInt(rawId, 10);
  if (!Number.isInteger(passId)) {
    throw new Error(`Invalid pass id: ${rawId}`);
  }

  const target = getPassById(session.meta, passId);
  if (!target) {
    throw new Error(`Pass ${passId} not found.`);
  }

  await checkoutCommit(session.paths.repoRoot, target.commit);
  session.meta.currentPassId = target.id;
  await updateRef(session.paths.repoRoot, `refs/passes/${session.sessionId}/head`, target.commit);
  await persistMeta(session);

  success(`Moved to pass ${target.id} (${target.commit.slice(0, 8)})`);
}

export async function runStatusCommand(cwd: string): Promise<void> {
  const session = await loadSession(cwd);
  const current = getCurrentPass(session.meta);
  if (!current) {
    success("Session initialized, no passes yet.");
    return;
  }

  success(`Current pass: #${current.id} (${current.commit.slice(0, 8)})`);
  success(`Message: ${current.message}`);
}
