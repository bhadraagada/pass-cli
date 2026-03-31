import { getPassPaths, findGitDir } from "../utils/paths.js";
import {
  DEFAULT_SESSION_ID,
  createDefaultConfig,
  createDefaultMeta,
  ensureSessionDirs,
  readActiveSession,
  readConfig,
  readMeta,
  writeActiveSession,
  writeConfig,
  writeMeta
} from "./store.js";
import { SessionConfig, SessionMeta } from "../types.js";

export interface LoadedSession {
  paths: ReturnType<typeof getPassPaths>;
  sessionId: string;
  meta: SessionMeta;
  config: SessionConfig;
}

export async function initSession(cwd: string): Promise<LoadedSession> {
  const gitDir = await findGitDir(cwd);
  if (!gitDir) {
    throw new Error("No git repository found. Run this inside a git repo.");
  }

  const paths = getPassPaths(gitDir, DEFAULT_SESSION_ID);
  await ensureSessionDirs(paths);

  const existingMeta = await readMeta(paths);
  const meta = existingMeta ?? createDefaultMeta(DEFAULT_SESSION_ID);
  if (!existingMeta) {
    await writeMeta(paths, meta);
  }

  const existingConfig = await readConfig(paths);
  const config = existingConfig ?? createDefaultConfig();
  if (!existingConfig) {
    await writeConfig(paths, config);
  }

  await writeActiveSession(paths, DEFAULT_SESSION_ID);

  return {
    paths,
    sessionId: DEFAULT_SESSION_ID,
    meta,
    config
  };
}

export async function loadSession(cwd: string): Promise<LoadedSession> {
  const gitDir = await findGitDir(cwd);
  if (!gitDir) {
    throw new Error("No git repository found. Run this inside a git repo.");
  }

  const basePaths = getPassPaths(gitDir, DEFAULT_SESSION_ID);
  const activeSessionId = (await readActiveSession(basePaths)) ?? DEFAULT_SESSION_ID;
  const paths = getPassPaths(gitDir, activeSessionId);

  const meta = await readMeta(paths);
  const config = await readConfig(paths);
  if (!meta || !config) {
    throw new Error("pass-cli is not initialized. Run `pass init` first.");
  }

  return {
    paths,
    sessionId: activeSessionId,
    meta,
    config
  };
}

export async function persistMeta(session: LoadedSession): Promise<void> {
  await writeMeta(session.paths, session.meta);
}
