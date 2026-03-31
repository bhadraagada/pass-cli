import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

async function runGit(repoRoot: string, args: string[]): Promise<CommandResult> {
  return runGitWithEnv(repoRoot, args, {});
}

async function runGitWithEnv(
  repoRoot: string,
  args: string[],
  extraEnv: Record<string, string>
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn("git", args, {
      cwd: repoRoot,
      env: {
        ...process.env,
        ...extraEnv
      },
      stdio: ["ignore", "pipe", "pipe"]
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);

    child.on("close", (exitCode) => {
      resolve({
        stdout,
        stderr,
        exitCode: exitCode ?? 1
      });
    });
  });
}

export async function ensureGitAvailable(repoRoot: string): Promise<void> {
  const result = await runGit(repoRoot, ["--version"]);
  if (result.exitCode !== 0) {
    throw new Error("git is required but was not found in PATH.");
  }
}

export async function getHeadCommit(repoRoot: string): Promise<string | null> {
  const result = await runGit(repoRoot, ["rev-parse", "--verify", "HEAD"]);
  if (result.exitCode !== 0) {
    return null;
  }
  return result.stdout.trim();
}

export async function getCurrentTreeHash(repoRoot: string): Promise<string> {
  const result = await runGit(repoRoot, ["write-tree"]);
  if (result.exitCode !== 0) {
    throw new Error(`Unable to write tree: ${result.stderr.trim()}`);
  }
  return result.stdout.trim();
}

export async function createCommitFromTree(
  repoRoot: string,
  treeHash: string,
  parentCommit: string | null,
  message: string
): Promise<string> {
  const args = ["commit-tree", treeHash];
  if (parentCommit) {
    args.push("-p", parentCommit);
  }
  args.push("-m", message);

  const result = await runGitWithEnv(repoRoot, args, {
    GIT_AUTHOR_NAME: process.env.GIT_AUTHOR_NAME ?? "pass-cli",
    GIT_AUTHOR_EMAIL: process.env.GIT_AUTHOR_EMAIL ?? "pass-cli@local",
    GIT_COMMITTER_NAME: process.env.GIT_COMMITTER_NAME ?? "pass-cli",
    GIT_COMMITTER_EMAIL: process.env.GIT_COMMITTER_EMAIL ?? "pass-cli@local"
  });
  if (result.exitCode !== 0) {
    throw new Error(`Unable to create pass commit: ${result.stderr.trim()}`);
  }

  return result.stdout.trim();
}

export async function createSnapshotTree(repoRoot: string): Promise<string> {
  const tempIndexPath = path.join(
    os.tmpdir(),
    `pass-cli-index-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const env = {
    GIT_INDEX_FILE: tempIndexPath
  };

  try {
    const addResult = await runGitWithEnv(repoRoot, ["add", "-A", "--", "."], env);
    if (addResult.exitCode !== 0) {
      throw new Error(`Unable to stage snapshot tree: ${addResult.stderr.trim()}`);
    }

    const writeTreeResult = await runGitWithEnv(repoRoot, ["write-tree"], env);
    if (writeTreeResult.exitCode !== 0) {
      throw new Error(`Unable to write snapshot tree: ${writeTreeResult.stderr.trim()}`);
    }

    return writeTreeResult.stdout.trim();
  } finally {
    try {
      await fs.rm(tempIndexPath, { force: true });
    } catch {
      // Ignore cleanup errors.
    }
  }
}

export async function updateRef(repoRoot: string, refName: string, commitHash: string): Promise<void> {
  const result = await runGit(repoRoot, ["update-ref", refName, commitHash]);
  if (result.exitCode !== 0) {
    throw new Error(`Unable to update ref ${refName}: ${result.stderr.trim()}`);
  }
}

export async function checkoutCommit(repoRoot: string, commitHash: string, force = false): Promise<void> {
  const args = ["checkout", "--detach"];
  if (force) {
    args.push("-f");
  }
  args.push(commitHash);

  const result = await runGit(repoRoot, args);
  if (result.exitCode !== 0) {
    throw new Error(`Unable to checkout commit ${commitHash}: ${result.stderr.trim()}`);
  }
}

export async function getStatusPorcelain(repoRoot: string): Promise<string> {
  const result = await runGit(repoRoot, ["status", "--porcelain"]);
  if (result.exitCode !== 0) {
    throw new Error(`Unable to read git status: ${result.stderr.trim()}`);
  }
  return result.stdout;
}

export async function isWorkingTreeClean(repoRoot: string): Promise<boolean> {
  const porcelain = await getStatusPorcelain(repoRoot);
  return porcelain.trim().length === 0;
}

export async function diffCommits(repoRoot: string, fromCommit: string, toCommit: string): Promise<string> {
  const result = await runGit(repoRoot, ["diff", "--stat", fromCommit, toCommit]);
  if (result.exitCode !== 0) {
    throw new Error(`Unable to diff commits: ${result.stderr.trim()}`);
  }
  return result.stdout;
}
