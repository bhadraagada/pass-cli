import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { runInitCommand } from "../src/commands/init.js";
import { runSaveCommand } from "../src/commands/save.js";
import { runBackCommand, runForwardCommand, runGotoCommand } from "../src/commands/navigate.js";
import { runLogCommand } from "../src/commands/log.js";

interface SessionMeta {
  version: number;
  sessionId: string;
  currentPassId: number | null;
  passes: Array<{
    id: number;
    commit: string;
    tree: string;
    message: string;
    createdAt: string;
    parentCommit: string | null;
  }>;
}

const tempRoots: string[] = [];

async function runGit(repoRoot: string, args: string[]): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn("git", args, { cwd: repoRoot, stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";

    child.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`git ${args.join(" ")} failed: ${stderr.trim()}`));
    });
  });
}

async function createTempRepo(): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "pass-cli-test-"));
  tempRoots.push(root);
  await runGit(root, ["init"]);
  return root;
}

async function readSessionMeta(repoRoot: string): Promise<SessionMeta> {
  const file = path.join(repoRoot, ".git", "passes", "default", "meta.json");
  const raw = await fs.readFile(file, "utf8");
  return JSON.parse(raw) as SessionMeta;
}

async function writeFile(repoRoot: string, relativePath: string, content: string): Promise<void> {
  const filePath = path.join(repoRoot, relativePath);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, "utf8");
}

async function readFile(repoRoot: string, relativePath: string): Promise<string> {
  return fs.readFile(path.join(repoRoot, relativePath), "utf8");
}

function normalizeEol(value: string): string {
  return value.replace(/\r\n/g, "\n");
}

async function captureStdout(task: () => Promise<void>): Promise<string> {
  const chunks: string[] = [];
  const originalWrite = process.stdout.write.bind(process.stdout);

  process.stdout.write = ((chunk: unknown) => {
    chunks.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;

  try {
    await task();
  } finally {
    process.stdout.write = originalWrite;
  }

  return chunks.join("");
}

afterEach(async () => {
  await Promise.all(tempRoots.map((dir) => fs.rm(dir, { recursive: true, force: true })));
  tempRoots.length = 0;
});

describe("pass-cli integration", () => {
  it("initializes session files in .git", async () => {
    const repo = await createTempRepo();

    await runInitCommand(repo);

    const activeSessionPath = path.join(repo, ".git", "passes", "active-session");
    const metaPath = path.join(repo, ".git", "passes", "default", "meta.json");
    const configPath = path.join(repo, ".git", "passes", "default", "config.json");

    await expect(fs.access(activeSessionPath)).resolves.toBeUndefined();
    await expect(fs.access(metaPath)).resolves.toBeUndefined();
    await expect(fs.access(configPath)).resolves.toBeUndefined();

    const meta = await readSessionMeta(repo);
    expect(meta.currentPassId).toBeNull();
    expect(meta.passes).toHaveLength(0);
  });

  it("saves snapshots and skips duplicate trees", async () => {
    const repo = await createTempRepo();
    await runInitCommand(repo);

    await writeFile(repo, "a.txt", "hello\n");
    await runSaveCommand(repo, { message: "first" });

    let meta = await readSessionMeta(repo);
    expect(meta.currentPassId).toBe(1);
    expect(meta.passes).toHaveLength(1);

    await runSaveCommand(repo, { message: "duplicate", quietIfNoChanges: true });
    meta = await readSessionMeta(repo);
    expect(meta.currentPassId).toBe(1);
    expect(meta.passes).toHaveLength(1);
  });

  it("branches from older pass and navigates with goto", async () => {
    const repo = await createTempRepo();
    await runInitCommand(repo);

    await writeFile(repo, "a.txt", "v1\n");
    await runSaveCommand(repo, { message: "p1" });

    await writeFile(repo, "a.txt", "v2\n");
    await runSaveCommand(repo, { message: "p2" });

    await runBackCommand(repo);
    await writeFile(repo, "b.txt", "branch\n");
    await runSaveCommand(repo, { message: "p3-branch" });

    const meta = await readSessionMeta(repo);
    expect(meta.passes).toHaveLength(3);
    expect(meta.currentPassId).toBe(3);
    expect(meta.passes[2].parentCommit).toBe(meta.passes[0].commit);

    await runBackCommand(repo);
    await expect(runForwardCommand(repo)).rejects.toThrow("Multiple next passes found");

    await runGotoCommand(repo, "2");
    await expect(readFile(repo, "a.txt").then(normalizeEol)).resolves.toBe("v2\n");
    await expect(readFile(repo, "b.txt")).rejects.toThrow();

    await runGotoCommand(repo, "3");
    await expect(readFile(repo, "b.txt").then(normalizeEol)).resolves.toBe("branch\n");
  });

  it("renders branch-aware tree in log output", async () => {
    const repo = await createTempRepo();
    await runInitCommand(repo);

    await writeFile(repo, "root.txt", "root\n");
    await runSaveCommand(repo, { message: "root" });

    await writeFile(repo, "a.txt", "a\n");
    await runSaveCommand(repo, { message: "path-a" });

    await runBackCommand(repo);
    await writeFile(repo, "b.txt", "b\n");
    await runSaveCommand(repo, { message: "path-b" });

    const output = await captureStdout(async () => {
      await runLogCommand(repo);
    });

    expect(output).toContain("#1");
    expect(output).toContain("|- #2");
    expect(output).toContain("`- #3");
  });
});
