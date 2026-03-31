import chalk from "chalk";

export function info(message: string): void {
  process.stdout.write(`${chalk.cyan("info")} ${message}\n`);
}

export function success(message: string): void {
  process.stdout.write(`${chalk.green("ok")} ${message}\n`);
}

export function warn(message: string): void {
  process.stdout.write(`${chalk.yellow("warn")} ${message}\n`);
}

export function error(message: string): void {
  process.stderr.write(`${chalk.red("error")} ${message}\n`);
}
