import { loadSession } from "../core/session.js";
import { getCurrentPass, getPassById } from "../core/pass.js";
import { diffCommits, ensureGitAvailable } from "../utils/git.js";
import { info } from "../utils/ui.js";

function resolvePass(sessionMeta: Parameters<typeof getCurrentPass>[0], rawId: string) {
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id)) {
    throw new Error(`Invalid pass id: ${rawId}`);
  }

  const pass = getPassById(sessionMeta, id);
  if (!pass) {
    throw new Error(`Pass ${id} not found.`);
  }

  return pass;
}

export async function runDiffCommand(cwd: string, fromId?: string, toId?: string): Promise<void> {
  const session = await loadSession(cwd);
  await ensureGitAvailable(session.paths.repoRoot);

  const current = getCurrentPass(session.meta);
  if (!current) {
    throw new Error("No passes yet. Create one with `pass save`.");
  }

  if (!fromId && toId) {
    throw new Error("Provide `from` first. Usage: pass diff [from] [to]");
  }

  let fromCommit: string;
  let toCommit: string;
  let label: string;

  if (!fromId && !toId) {
    if (!current.parentCommit) {
      throw new Error("Current pass has no parent to diff against.");
    }
    fromCommit = current.parentCommit;
    toCommit = current.commit;
    label = `Diff parent -> current (#${current.id})`;
  } else if (fromId && !toId) {
    const from = resolvePass(session.meta, fromId);
    fromCommit = from.commit;
    toCommit = current.commit;
    label = `Diff #${from.id} -> current (#${current.id})`;
  } else {
    const from = resolvePass(session.meta, fromId as string);
    const to = resolvePass(session.meta, toId as string);
    fromCommit = from.commit;
    toCommit = to.commit;
    label = `Diff #${from.id} -> #${to.id}`;
  }

  info(label);
  const output = await diffCommits(session.paths.repoRoot, fromCommit, toCommit);
  process.stdout.write(output || "(no changes)\n");
}
