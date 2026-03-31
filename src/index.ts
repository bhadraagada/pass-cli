#!/usr/bin/env node
import { Command } from "commander";
import { runInitCommand } from "./commands/init.js";
import { runSaveCommand } from "./commands/save.js";
import { runLogCommand } from "./commands/log.js";
import {
  runBackCommand,
  runForwardCommand,
  runGotoCommand,
  runStatusCommand
} from "./commands/navigate.js";
import { runDiffCommand } from "./commands/diff.js";
import { runClearCommand } from "./commands/clear.js";
import { runWatchCommand } from "./commands/watch.js";
import { error } from "./utils/ui.js";

interface CommanderLikeError {
  code?: string;
  message?: string;
}

const program = new Command();

program
  .name("pass")
  .description("Checkpoint-based pass navigation for AI coding workflows")
  .version("0.1.0");

program
  .command("init")
  .description("Initialize pass-cli in current git repository")
  .action(async () => {
    await runInitCommand(process.cwd());
  });

program
  .command("save")
  .description("Create a new pass snapshot")
  .argument("[message]", "Optional pass message")
  .option("--overwrite", "Overwrite future passes when saving from older pass")
  .action(async (message: string | undefined, options: { overwrite?: boolean }) => {
    await runSaveCommand(process.cwd(), {
      message,
      overwrite: options.overwrite
    });
  });

program
  .command("log")
  .description("Show pass history")
  .action(async () => {
    await runLogCommand(process.cwd());
  });

program
  .command("status")
  .description("Show current pass")
  .action(async () => {
    await runStatusCommand(process.cwd());
  });

program
  .command("back")
  .description("Move to previous pass")
  .action(async () => {
    await runBackCommand(process.cwd());
  });

program
  .command("forward")
  .description("Move to next pass")
  .action(async () => {
    await runForwardCommand(process.cwd());
  });

program
  .command("goto")
  .description("Move to specific pass id")
  .argument("<id>", "Pass id")
  .action(async (id: string) => {
    await runGotoCommand(process.cwd(), id);
  });

program
  .command("diff")
  .description("Diff pass snapshots")
  .argument("[from]", "From pass id")
  .argument("[to]", "To pass id")
  .action(async (from: string | undefined, to: string | undefined) => {
    await runDiffCommand(process.cwd(), from, to);
  });

program
  .command("clear")
  .description("Clear current pass session")
  .option("--yes", "Confirm clear")
  .action(async (options: { yes?: boolean }) => {
    await runClearCommand(process.cwd(), options);
  });

program
  .command("watch")
  .description("Watch filesystem and auto-save pass snapshots")
  .option("--debounce <ms>", "Debounce interval in milliseconds", "1500")
  .option("--prefix <text>", "Message prefix for auto snapshots", "auto")
  .option("--overwrite", "Overwrite future passes when saving from older pass")
  .action(async (options: { debounce: string; prefix: string; overwrite?: boolean }) => {
    const debounceMs = Number.parseInt(options.debounce, 10);
    await runWatchCommand(process.cwd(), {
      debounceMs,
      messagePrefix: options.prefix,
      overwrite: options.overwrite
    });
  });

program.exitOverride();

try {
  await program.parseAsync(process.argv);
} catch (cause) {
  const commandError = (cause ?? {}) as CommanderLikeError;
  if (commandError.code === "commander.helpDisplayed" || commandError.code === "commander.version") {
    process.exitCode = 0;
    process.exit();
  }

  const message = cause instanceof Error ? cause.message : commandError.message ?? "Unknown error";
  error(message);
  process.exitCode = 1;
}
