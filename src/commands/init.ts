import { initSession } from "../core/session.js";
import { ensureGitAvailable } from "../utils/git.js";
import { success } from "../utils/ui.js";

export async function runInitCommand(cwd: string): Promise<void> {
  const session = await initSession(cwd);
  await ensureGitAvailable(session.paths.repoRoot);
  success(`Initialized pass-cli in ${session.paths.repoRoot}`);
  success(`Active session: ${session.sessionId}`);
}
