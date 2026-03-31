import path from "node:path";
import fs from "node:fs/promises";

export async function findGitDir(startDir: string): Promise<string | null> {
  let current = path.resolve(startDir);

  while (true) {
    const candidate = path.join(current, ".git");
    try {
      const stat = await fs.stat(candidate);
      if (stat.isDirectory()) {
        return candidate;
      }
    } catch {
      // Keep walking up.
    }

    const parent = path.dirname(current);
    if (parent === current) {
      return null;
    }
    current = parent;
  }
}

export interface PassPaths {
  gitDir: string;
  repoRoot: string;
  passesRoot: string;
  activeSessionPath: string;
  sessionDir: string;
  metaPath: string;
  configPath: string;
  refDir: string;
  refPath: string;
}

export function getPassPaths(gitDir: string, sessionId = "default"): PassPaths {
  const repoRoot = path.dirname(gitDir);
  const passesRoot = path.join(gitDir, "passes");
  const activeSessionPath = path.join(passesRoot, "active-session");
  const sessionDir = path.join(passesRoot, sessionId);
  const metaPath = path.join(sessionDir, "meta.json");
  const configPath = path.join(sessionDir, "config.json");
  const refDir = path.join(gitDir, "refs", "passes", sessionId);
  const refPath = path.join(gitDir, "refs", "passes", sessionId, "head");

  return {
    gitDir,
    repoRoot,
    passesRoot,
    activeSessionPath,
    sessionDir,
    metaPath,
    configPath,
    refDir,
    refPath
  };
}
