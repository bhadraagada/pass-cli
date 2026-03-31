import chokidar from "chokidar";
import { loadSession } from "../core/session.js";
import { ensureGitAvailable, isWorkingTreeClean } from "../utils/git.js";
import { runSaveCommand } from "./save.js";
import { info, success, warn } from "../utils/ui.js";

interface WatchOptions {
  debounceMs: number;
  messagePrefix: string;
  overwrite?: boolean;
}

export async function runWatchCommand(cwd: string, options: WatchOptions): Promise<void> {
  const session = await loadSession(cwd);
  await ensureGitAvailable(session.paths.repoRoot);

  const debounceMs = Number.isFinite(options.debounceMs) && options.debounceMs > 0 ? options.debounceMs : 1500;
  const prefix = options.messagePrefix.trim() || "auto";

  info(`Watching ${session.paths.repoRoot}`);
  info(`Debounce: ${debounceMs}ms`);
  info("Press Ctrl+C to stop.");

  const watcher = chokidar.watch(session.paths.repoRoot, {
    ignored: (watchedPath) => {
      const normalized = watchedPath.replace(/\\/g, "/");
      return normalized.includes("/.git/") || normalized.endsWith("/.git");
    },
    ignoreInitial: true,
    persistent: true,
    awaitWriteFinish: {
      stabilityThreshold: Math.min(1000, Math.max(300, Math.floor(debounceMs / 2))),
      pollInterval: 100
    }
  });

  let timer: NodeJS.Timeout | null = null;
  let isSaving = false;

  const scheduleSave = (): void => {
    if (timer) {
      clearTimeout(timer);
    }

    timer = setTimeout(async () => {
      if (isSaving) {
        return;
      }

      isSaving = true;
      try {
        const clean = await isWorkingTreeClean(session.paths.repoRoot);
        if (clean) {
          return;
        }

        const message = `${prefix} ${new Date().toISOString()}`;
        await runSaveCommand(cwd, {
          message,
          overwrite: options.overwrite,
          quietIfNoChanges: true,
          auto: true
        });
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "Unknown auto-save error";
        warn(`Auto-save failed: ${message}`);
      } finally {
        isSaving = false;
      }
    }, debounceMs);
  };

  watcher.on("add", scheduleSave);
  watcher.on("change", scheduleSave);
  watcher.on("unlink", scheduleSave);
  watcher.on("addDir", scheduleSave);
  watcher.on("unlinkDir", scheduleSave);

  await new Promise<void>((resolve) => {
    const stop = async (): Promise<void> => {
      if (timer) {
        clearTimeout(timer);
      }
      await watcher.close();
      success("Stopped watch mode.");
      resolve();
    };

    process.once("SIGINT", () => {
      void stop();
    });

    process.once("SIGTERM", () => {
      void stop();
    });
  });
}
