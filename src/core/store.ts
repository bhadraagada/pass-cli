import fs from "node:fs/promises";
import path from "node:path";
import { PassPaths } from "../utils/paths.js";
import { SessionConfig, SessionMeta } from "../types.js";

export const DEFAULT_SESSION_ID = "default";

export function createDefaultMeta(sessionId = DEFAULT_SESSION_ID): SessionMeta {
  return {
    version: 1,
    sessionId,
    currentPassId: null,
    passes: []
  };
}

export function createDefaultConfig(): SessionConfig {
  return {
    version: 1,
    branchPolicy: "warn-auto-branch",
    overwriteRequiresFlag: true
  };
}

export async function ensureSessionDirs(paths: PassPaths): Promise<void> {
  await fs.mkdir(paths.sessionDir, { recursive: true });
  await fs.mkdir(paths.refDir, { recursive: true });
}

export async function writeActiveSession(paths: PassPaths, sessionId: string): Promise<void> {
  await fs.mkdir(paths.passesRoot, { recursive: true });
  await fs.writeFile(paths.activeSessionPath, `${sessionId}\n`, "utf8");
}

export async function readActiveSession(paths: PassPaths): Promise<string | null> {
  try {
    const content = await fs.readFile(paths.activeSessionPath, "utf8");
    const value = content.trim();
    return value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

export async function writeMeta(paths: PassPaths, meta: SessionMeta): Promise<void> {
  const serialized = JSON.stringify(meta, null, 2);
  await fs.writeFile(paths.metaPath, `${serialized}\n`, "utf8");
}

export async function readMeta(paths: PassPaths): Promise<SessionMeta | null> {
  try {
    const content = await fs.readFile(paths.metaPath, "utf8");
    const parsed = JSON.parse(content) as SessionMeta;
    return parsed;
  } catch {
    return null;
  }
}

export async function writeConfig(paths: PassPaths, config: SessionConfig): Promise<void> {
  const serialized = JSON.stringify(config, null, 2);
  await fs.writeFile(paths.configPath, `${serialized}\n`, "utf8");
}

export async function readConfig(paths: PassPaths): Promise<SessionConfig | null> {
  try {
    const content = await fs.readFile(paths.configPath, "utf8");
    const parsed = JSON.parse(content) as SessionConfig;
    return parsed;
  } catch {
    return null;
  }
}
