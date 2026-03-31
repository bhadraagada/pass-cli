export interface PassEntry {
  id: number;
  commit: string;
  tree: string;
  message: string;
  createdAt: string;
  parentCommit: string | null;
}

export interface SessionMeta {
  version: 1;
  sessionId: string;
  currentPassId: number | null;
  passes: PassEntry[];
}

export interface SessionConfig {
  version: 1;
  branchPolicy: "warn-auto-branch";
  overwriteRequiresFlag: true;
}
