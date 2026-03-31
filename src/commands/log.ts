import chalk from "chalk";
import { loadSession } from "../core/session.js";
import { getPassByCommit } from "../core/pass.js";
import { PassEntry, SessionMeta } from "../types.js";
import { info } from "../utils/ui.js";

interface RenderItem {
  pass: PassEntry;
  treePrefix: string;
}

function getRoots(meta: SessionMeta): PassEntry[] {
  return meta.passes
    .filter((pass) => !pass.parentCommit || !getPassByCommit(meta, pass.parentCommit))
    .sort((a, b) => a.id - b.id);
}

function getChildren(meta: SessionMeta, parentCommit: string): PassEntry[] {
  return meta.passes
    .filter((pass) => pass.parentCommit === parentCommit)
    .sort((a, b) => a.id - b.id);
}

function walkTree(meta: SessionMeta): RenderItem[] {
  const rows: RenderItem[] = [];

  const renderChildren = (parent: PassEntry, prefix: string): void => {
    const children = getChildren(meta, parent.commit);
    for (let index = 0; index < children.length; index += 1) {
      const child = children[index];
      const isLast = index === children.length - 1;
      rows.push({
        pass: child,
        treePrefix: `${prefix}${isLast ? "`- " : "|- "}`
      });
      renderChildren(child, `${prefix}${isLast ? "   " : "|  "}`);
    }
  };

  const roots = getRoots(meta);
  for (const root of roots) {
    rows.push({ pass: root, treePrefix: "" });
    renderChildren(root, "");
  }

  return rows;
}

export async function runLogCommand(cwd: string): Promise<void> {
  const session = await loadSession(cwd);

  if (session.meta.passes.length === 0) {
    info("No passes yet. Create one with `pass save`.");
    return;
  }

  const items = walkTree(session.meta);

  for (const item of items) {
    const pass = item.pass;
    const isCurrent = session.meta.currentPassId === pass.id;
    const marker = isCurrent ? chalk.green("*") : " ";
    const shortCommit = pass.commit.slice(0, 8);
    const parent = pass.parentCommit ? getPassByCommit(session.meta, pass.parentCommit) : null;
    const parentLabel = parent ? ` parent:${parent.id}` : " root";
    process.stdout.write(
      `${marker} ${item.treePrefix}#${pass.id} ${shortCommit}${parentLabel} - ${pass.message} (${pass.createdAt})\n`
    );
  }
}
