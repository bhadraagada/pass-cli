import { PassEntry, SessionMeta } from "../types.js";

export function getMaxPassId(meta: SessionMeta): number {
  if (meta.passes.length === 0) {
    return 0;
  }
  return meta.passes.reduce((max, pass) => (pass.id > max ? pass.id : max), meta.passes[0].id);
}

export function getPassById(meta: SessionMeta, id: number): PassEntry | null {
  return meta.passes.find((pass) => pass.id === id) ?? null;
}

export function getPassByCommit(meta: SessionMeta, commitHash: string): PassEntry | null {
  return meta.passes.find((pass) => pass.commit === commitHash) ?? null;
}

export function getCurrentPass(meta: SessionMeta): PassEntry | null {
  if (meta.currentPassId === null) {
    return null;
  }
  return getPassById(meta, meta.currentPassId);
}

export function getLastPass(meta: SessionMeta): PassEntry | null {
  if (meta.passes.length === 0) {
    return null;
  }

  return meta.passes.reduce((latest, pass) => (pass.id > latest.id ? pass : latest), meta.passes[0]);
}

export function getChildren(meta: SessionMeta, parentCommit: string): PassEntry[] {
  return meta.passes
    .filter((pass) => pass.parentCommit === parentCommit)
    .sort((a, b) => a.id - b.id);
}

export function isCurrentAtTip(meta: SessionMeta): boolean {
  const current = getCurrentPass(meta);
  const last = getLastPass(meta);
  if (!current || !last) {
    return true;
  }
  return current.id === last.id;
}

export function truncateAfterCurrent(meta: SessionMeta): void {
  if (meta.currentPassId === null) {
    meta.passes = [];
    return;
  }

  const current = getPassById(meta, meta.currentPassId);
  if (!current) {
    return;
  }

  const reachableCommitSet = new Set<string>();
  const stack = [current.commit];
  while (stack.length > 0) {
    const commit = stack.pop();
    if (!commit || reachableCommitSet.has(commit)) {
      continue;
    }
    reachableCommitSet.add(commit);

    const pass = getPassByCommit(meta, commit);
    if (pass?.parentCommit) {
      stack.push(pass.parentCommit);
    }
  }

  meta.passes = meta.passes.filter((pass) => reachableCommitSet.has(pass.commit));
}
