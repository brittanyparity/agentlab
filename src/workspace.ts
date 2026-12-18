import type { FlowEdge, FlowNode } from "./share";
import { sanitizeMapping } from "./mapping";

export type WorkspaceInstructions = {
  role: string;
  objective: string;
  style: string;
};

export type SavedWorkspace = {
  id: string;
  name: string;
  description: string;
  category: string;
  color: string;
  templateId?: string;
  nodes: Omit<FlowNode, "status">[];
  edges?: FlowEdge[];
  instructions: WorkspaceInstructions;
  createdAt: string;
  updatedAt: string;
  runs: number;
};

export type SavedRun = {
  id: string;
  workspaceId: string;
  workspaceName: string;
  prompt: string;
  timestamp: string;
  durationMs: number;
  steps: { title: string; note: string; time: string }[];
};

export type UserSpace = {
  id: string;
  createdAt: string;
  workspaces: SavedWorkspace[];
  recentRuns: SavedRun[];
};

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const ACTIVE_ID_KEY = "agentlab:v1:active-id";
const USER_KEY_PREFIX = "agentlab:v1:user:";
const BUILDER_ID_PATTERN = /^AL-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/;

export const DEFAULT_INSTRUCTIONS: WorkspaceInstructions = {
  role: "Helpful classroom assistant",
  objective: "Answer questions clearly using only approved datasets, safe tools, and verifiable steps.",
  style: "Friendly and clear",
};

function randomChars(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

export function generateBuilderId(): string {
  return `AL-${randomChars(4)}-${randomChars(4)}`;
}

export function generateWorkspaceId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ws-${crypto.randomUUID()}`;
  }
  return `ws-${Date.now().toString(36)}-${randomChars(6).toLowerCase()}`;
}

export function normalizeBuilderId(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = cleaned.startsWith("AL") ? cleaned.slice(2) : cleaned;
  if (body.length === 8) {
    return `AL-${body.slice(0, 4)}-${body.slice(4)}`;
  }
  return raw.trim().toUpperCase();
}

export function isValidBuilderId(id: string): boolean {
  return BUILDER_ID_PATTERN.test(id);
}

export function getBuilderInitials(id: string): string {
  const parts = id.split("-");
  return parts[1]?.slice(0, 2) || "AL";
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getActiveBuilderId(): string | null {
  const id = safeGet(ACTIVE_ID_KEY);
  return id && isValidBuilderId(id) ? id : null;
}

export function setActiveBuilderId(id: string): void {
  safeSet(ACTIVE_ID_KEY, id);
}

export function loadUserSpace(id: string): UserSpace | null {
  const raw = safeGet(`${USER_KEY_PREFIX}${id}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<UserSpace>;
    if (!parsed || parsed.id !== id || !Array.isArray(parsed.workspaces)) return null;
    return {
      id: parsed.id,
      createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : new Date().toISOString(),
      workspaces: parsed.workspaces,
      recentRuns: Array.isArray(parsed.recentRuns) ? parsed.recentRuns : [],
    };
  } catch {
    return null;
  }
}

export function saveUserSpace(space: UserSpace): void {
  safeSet(`${USER_KEY_PREFIX}${space.id}`, JSON.stringify(space));
}

export function createUserSpace(): UserSpace {
  let id = generateBuilderId();
  for (let i = 0; i < 8 && loadUserSpace(id); i += 1) {
    id = generateBuilderId();
  }
  const space: UserSpace = {
    id,
    createdAt: new Date().toISOString(),
    workspaces: [],
    recentRuns: [],
  };
  saveUserSpace(space);
  setActiveBuilderId(id);
  return space;
}

export function nextUniqueName(baseName: string, existing: SavedWorkspace[]): string {
  const names = new Set(existing.map((w) => w.name.trim().toLowerCase()));
  if (!names.has(baseName.trim().toLowerCase())) return baseName;
  let n = 2;
  while (names.has(`${baseName} ${n}`.toLowerCase())) n += 1;
  return `${baseName} ${n}`;
}

export function createBlankWorkspace(existing: SavedWorkspace[]): SavedWorkspace {
  const now = new Date().toISOString();
  return {
    id: generateWorkspaceId(),
    name: nextUniqueName("Untitled agent", existing),
    description: "Blank workspace — add triggers, datasets, and tools from the library.",
    category: "Custom",
    color: "violet",
    nodes: [],
    edges: [],
    instructions: { ...DEFAULT_INSTRUCTIONS },
    createdAt: now,
    updatedAt: now,
    runs: 0,
  };
}

export function stripNodeStatus(nodes: FlowNode[]): Omit<FlowNode, "status">[] {
  return nodes.map(({ id, title, subtitle, icon, color, x, y, mapping }) => {
    const cleanMapping = sanitizeMapping(mapping);
    return {
      id,
      title,
      subtitle,
      icon,
      color,
      x,
      y,
      ...(cleanMapping ? { mapping: cleanMapping } : {}),
    };
  });
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 45_000) return "just now";
  const mins = Math.round(diffMs / 60_000);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}
