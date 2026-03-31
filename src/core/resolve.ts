import { SessionMeta, PassEntry } from "../types.js";
import { getCurrentPass } from "./pass.js";

export function resolvePassById(meta: SessionMeta, rawId: string): PassEntry {
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id)) {
    throw new Error(`Invalid pass id: ${rawId}`);
  }

  const pass = meta.passes.find((entry) => entry.id === id);
  if (!pass) {
    throw new Error(`Pass ${id} not found.`);
  }

  return pass;
}

export function requireCurrentPass(meta: SessionMeta): PassEntry {
  const current = getCurrentPass(meta);
  if (!current) {
    throw new Error("No current pass. Save your first pass with `pass save`.");
  }
  return current;
}
