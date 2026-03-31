import fs from "node:fs/promises";
import { loadSession } from "../core/session.js";
import { success } from "../utils/ui.js";

interface ClearOptions {
  yes?: boolean;
}

export async function runClearCommand(cwd: string, options: ClearOptions): Promise<void> {
  if (!options.yes) {
    throw new Error("Refusing to clear without --yes.");
  }

  const session = await loadSession(cwd);

  await fs.rm(session.paths.sessionDir, { recursive: true, force: true });
  await fs.rm(session.paths.refDir, { recursive: true, force: true });

  success(`Cleared pass session: ${session.sessionId}`);
  success("Run `pass init` to start fresh.");
}
