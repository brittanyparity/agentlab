import { sanitizeMapping, type NodeMapping } from "./mapping";

export type ShareInstructions = {
  role: string;
  objective: string;
  style: string;
};

export type NodeStatus = "idle" | "running" | "success" | "failed";

export type FlowNode = {
  id: number;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  x: number;
  y: number;
  status: NodeStatus;
  mapping?: NodeMapping;
};

export type FlowEdge = {
  from: number;
  to: number;
};

export type SharePayload = {
  v: 1;
  name: string;
  description: string;
  nodes: Omit<FlowNode, "status">[];
  edges?: FlowEdge[];
  instructions?: ShareInstructions;
};

export function defaultEdgesForNodes(nodes: { id: number }[]): FlowEdge[] {
  const edges: FlowEdge[] = [];
  for (let i = 0; i < nodes.length - 1; i += 1) {
    edges.push({ from: nodes[i].id, to: nodes[i + 1].id });
  }
  return edges;
}

export function sanitizeEdges(edges: unknown, nodes: { id: number }[]): FlowEdge[] {
  if (!Array.isArray(edges)) return [];
  const validIds = new Set(nodes.map((node) => node.id));
  const seen = new Set<string>();
  const clean: FlowEdge[] = [];
  for (const item of edges) {
    if (!item || typeof item !== "object") continue;
    const from = Number((item as FlowEdge).from);
    const to = Number((item as FlowEdge).to);
    if (!validIds.has(from) || !validIds.has(to) || from === to) continue;
    const key = `${from}->${to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({ from, to });
  }
  return clean;
}

const MAX_NODES = 40;
const MAX_TEXT = 180;

function clip(value: unknown, fallback = "") {
  return String(value ?? fallback).slice(0, MAX_TEXT);
}

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function createSharePayload(
  name: string,
  description: string,
  nodes: FlowNode[],
  edges?: FlowEdge[],
  instructions?: ShareInstructions,
): SharePayload {
  const cleanNodes = nodes.slice(0, MAX_NODES).map((node, index) => {
    const mapping = sanitizeMapping(node.mapping);
    return {
      id: Number(node.id) || index + 1,
      title: clip(node.title),
      subtitle: clip(node.subtitle),
      icon: clip(node.icon, "✦"),
      color: clip(node.color, "violet"),
      x: Number.isFinite(node.x) ? Number(node.x) : 42,
      y: Number.isFinite(node.y) ? Number(node.y) : 210,
      ...(mapping ? { mapping } : {}),
    };
  });
  const payload: SharePayload = {
    v: 1,
    name: clip(name, "Untitled agent"),
    description: clip(description),
    nodes: cleanNodes,
  };
  if (Array.isArray(edges)) {
    payload.edges = sanitizeEdges(edges, cleanNodes);
  }
  if (instructions) {
    payload.instructions = {
      role: clip(instructions.role, "Helpful classroom assistant"),
      objective: clip(instructions.objective, "Answer questions clearly using approved classroom materials."),
      style: clip(instructions.style, "Friendly and clear"),
    };
  }
  return payload;
}

export function encodeSharePayload(payload: SharePayload) {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

export function decodeSharePayload(encoded: string): SharePayload | null {
  try {
    const parsed = JSON.parse(new TextDecoder().decode(fromBase64Url(encoded))) as Partial<SharePayload>;
    if (parsed?.v !== 1 || !parsed.name || !Array.isArray(parsed.nodes) || parsed.nodes.length === 0) return null;
    return createSharePayload(
      parsed.name,
      parsed.description ?? "",
      parsed.nodes as FlowNode[],
      Array.isArray(parsed.edges) ? parsed.edges : undefined,
      parsed.instructions,
    );
  } catch {
    return null;
  }
}

export function payloadToNodes(payload: SharePayload): FlowNode[] {
  return payload.nodes.map((node) => ({ ...node, status: "idle" as const }));
}

export function payloadToEdges(payload: SharePayload): FlowEdge[] {
  return Array.isArray(payload.edges)
    ? sanitizeEdges(payload.edges, payload.nodes)
    : defaultEdgesForNodes(payload.nodes);
}

export function sandboxHref(payload: SharePayload) {
  const url = new URL("/sandbox", window.location.origin);
  url.hash = encodeSharePayload(payload);
  return url.toString();
}

export function readSandboxLocation(): SharePayload | "invalid" | null {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path !== "/sandbox") return null;
  const encoded = window.location.hash.replace(/^#/, "").trim();
  if (!encoded) return "invalid";
  return decodeSharePayload(encoded) ?? "invalid";
}
