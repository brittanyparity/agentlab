import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type PointerEvent, type SetStateAction } from "react";
import { defaultEdgesForNodes, type FlowEdge, type FlowNode } from "./share";
import type { NodeRunOutput, WorkflowInstructions } from "./mapping";
import { simulateWorkflow, type RunLog, type SimulatedAnswer } from "./simulation";
import { DEFAULT_INSTRUCTIONS } from "./workspace";

export const COLORS: Record<string, string> = {
  violet: "#8b5cf6",
  blue: "#5b8cff",
  pink: "#e879f9",
  cyan: "#22d3ee",
  amber: "#f59e0b",
  green: "#34d399",
  orange: "#fb923c",
};

const NODE_WIDTH = 178;
const NODE_HEIGHT = 106;
const PORT_Y = 53;

export function orderNodesByEdges<T extends { id: number }>(nodes: T[], edges: FlowEdge[]): T[] {
  if (nodes.length <= 1 || edges.length === 0) return [...nodes];
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const indexOf = new Map(nodes.map((node, index) => [node.id, index]));
  const inDegree = new Map(nodes.map((node) => [node.id, 0]));
  const outgoing = new Map<number, number[]>(nodes.map((node) => [node.id, []]));

  for (const edge of edges) {
    if (!byId.has(edge.from) || !byId.has(edge.to) || edge.from === edge.to) continue;
    outgoing.get(edge.from)!.push(edge.to);
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1);
  }

  const ready = nodes
    .filter((node) => (inDegree.get(node.id) ?? 0) === 0)
    .map((node) => node.id);
  const ordered: T[] = [];
  const visited = new Set<number>();

  while (ready.length > 0) {
    ready.sort((a, b) => (indexOf.get(a) ?? 0) - (indexOf.get(b) ?? 0));
    const currentId = ready.shift()!;
    if (visited.has(currentId)) continue;
    visited.add(currentId);
    const current = byId.get(currentId);
    if (current) ordered.push(current);
    for (const nextId of outgoing.get(currentId) ?? []) {
      const nextDeg = (inDegree.get(nextId) ?? 1) - 1;
      inDegree.set(nextId, nextDeg);
      if (nextDeg === 0 && !visited.has(nextId)) ready.push(nextId);
    }
  }

  // Append any nodes inside a cycle in their original order so nothing is dropped
  for (const node of nodes) {
    if (!visited.has(node.id)) ordered.push(node);
  }
  return ordered;
}

export function useWorkflowRun(
  nodes: FlowNode[],
  setNodes: Dispatch<SetStateAction<FlowNode[]>>,
  agentName: string,
  edges?: FlowEdge[],
  onComplete?: (summary: { prompt: string; durationMs: number; steps: { title: string; note: string; time: string }[] }) => void,
  instructions?: WorkflowInstructions,
) {
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<RunLog[]>([]);
  const [lastMessage, setLastMessage] = useState("");
  const [lastAnswer, setLastAnswer] = useState<SimulatedAnswer | null>(null);
  const [nodeOutputs, setNodeOutputs] = useState<Record<number, NodeRunOutput>>({});
  const executionTimers = useRef<number[]>([]);
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const edgesRef = useRef<FlowEdge[] | undefined>(edges);
  edgesRef.current = edges;
  const instructionsRef = useRef<WorkflowInstructions>(instructions ?? DEFAULT_INSTRUCTIONS);
  instructionsRef.current = instructions ?? DEFAULT_INSTRUCTIONS;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const clearTimers = () => {
    executionTimers.current.forEach(window.clearTimeout);
    executionTimers.current = [];
  };

  const run = (message: string) => {
    const rawSnapshot = nodesRef.current;
    if (!message.trim() || running || rawSnapshot.length === 0) return;
    const activeEdges = edgesRef.current ?? defaultEdgesForNodes(rawSnapshot);
    const snapshot = orderNodesByEdges(rawSnapshot, activeEdges);
    const trimmed = message.trim();
    const simulated = simulateWorkflow(trimmed, agentName, snapshot, instructionsRef.current);
    const answer = simulated.answer;
    const outputById = new Map(simulated.outputs.map((output) => [output.nodeId, output]));
    const collected: { title: string; note: string; time: string }[] = [];
    clearTimers();
    setRunning(true);
    setLogs([]);
    setLastMessage(trimmed);
    setLastAnswer(null);
    setNodeOutputs({});
    setNodes((prev) => prev.map((node) => ({ ...node, status: "idle" })));
    snapshot.forEach((node, index) => {
      const stepMs = Math.round(80 + index * 55);
      executionTimers.current.push(window.setTimeout(() => {
        setNodes((prev) => prev.map((item) => item.id === node.id ? { ...item, status: "running" } : item));
      }, index * 420));
      executionTimers.current.push(window.setTimeout(() => {
        const output = outputById.get(node.id);
        const note = output?.note ?? `${node.title} completed`;
        const time = `${stepMs}ms`;
        collected.push({ title: node.title, note, time });
        setNodes((prev) => prev.map((item) => item.id === node.id ? { ...item, status: "success" } : item));
        if (output) setNodeOutputs((prev) => ({ ...prev, [node.id]: output }));
        setLogs((prev) => [...prev, {
          title: node.title,
          text: note,
          time,
        }]);
        if (index === snapshot.length - 1) {
          setLastAnswer(answer);
          setRunning(false);
          executionTimers.current = [];
          const durationMs = collected.reduce((sum, _, i) => sum + Math.round(80 + i * 55), 0);
          onCompleteRef.current?.({ prompt: trimmed, durationMs, steps: collected });
        }
      }, index * 420 + 360));
    });
  };

  const stop = () => {
    clearTimers();
    setRunning(false);
    setNodes((prev) => prev.map((node) => node.status === "running" ? { ...node, status: "idle" } : node));
  };

  const reset = () => {
    clearTimers();
    setRunning(false);
    setLogs([]);
    setLastMessage("");
    setLastAnswer(null);
    setNodeOutputs({});
    setNodes((prev) => prev.map((node) => ({ ...node, status: "idle" })));
  };

  useEffect(() => () => clearTimers(), []);

  return { running, logs, lastMessage, lastAnswer, nodeOutputs, run, stop, reset };
}

function isBranchingNode(node?: FlowNode): boolean {
  if (!node) return false;
  const lower = node.title.toLowerCase();
  return lower.includes("router") || lower.includes("if / else") || lower.includes("conditional");
}

function edgeKey(edge: FlowEdge): string {
  return `${edge.from}->${edge.to}`;
}

function roundedBridgePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  startTurnX: number,
  endTurnX: number,
  laneY: number,
  goRightOnLane: boolean,
) {
  const dir1 = laneY >= y1 ? 1 : -1;
  const dir2 = y2 >= laneY ? 1 : -1;
  const laneSpan = Math.abs(endTurnX - startTurnX);
  const r = Math.max(
    0,
    Math.min(16, Math.abs(laneY - y1) / 2, Math.abs(y2 - laneY) / 2, laneSpan / 2),
  );
  const r1 = Math.min(r, Math.max(0, startTurnX - x1));
  const r2 = Math.min(r, Math.max(0, x2 - endTurnX));
  const laneDir = goRightOnLane ? 1 : -1;
  const d = [
    `M ${x1} ${y1}`,
    `L ${startTurnX - r1} ${y1}`,
    `Q ${startTurnX} ${y1}, ${startTurnX} ${y1 + dir1 * r1}`,
    `L ${startTurnX} ${laneY - dir1 * r}`,
    `Q ${startTurnX} ${laneY}, ${startTurnX + laneDir * r} ${laneY}`,
    `L ${endTurnX - laneDir * r} ${laneY}`,
    `Q ${endTurnX} ${laneY}, ${endTurnX} ${laneY + dir2 * r}`,
    `L ${endTurnX} ${y2 - dir2 * r2}`,
    `Q ${endTurnX} ${y2}, ${endTurnX + r2} ${y2}`,
    `L ${x2} ${y2}`,
  ].join(" ");
  return { d, mx: (startTurnX + endTurnX) / 2, my: laneY };
}

function segmentHitsNode(x1: number, y1: number, x2: number, y2: number, node: FlowNode): boolean {
  const pad = 10;
  const left = node.x - pad;
  const right = node.x + NODE_WIDTH + pad;
  if (right <= x1 + 8 || left >= x2 - 8) return false;
  const dx = x2 - x1;
  if (Math.abs(dx) < 1) return false;
  const samples = [
    Math.max(x1, node.x),
    Math.min(x2, node.x + NODE_WIDTH),
    node.x + NODE_WIDTH / 2,
  ];
  return samples.some((sx) => {
    if (sx < x1 || sx > x2) return false;
    const y = y1 + ((sx - x1) / dx) * (y2 - y1);
    return y >= node.y - pad && y <= node.y + NODE_HEIGHT + pad;
  });
}

function claimLane(preferredY: number, step: number, usedLanes?: number[]): number {
  if (!usedLanes) return preferredY;
  let y = preferredY;
  for (let i = 0; i < 8; i += 1) {
    if (!usedLanes.some((used) => Math.abs(used - y) < 12)) break;
    y += step;
  }
  usedLanes.push(y);
  return y;
}

function computeEdgeGeometry(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: FlowNode[] = [],
  fromId?: number,
  toId?: number,
  usedLanes?: number[],
) {
  const dx = x2 - x1;
  if (dx >= 20) {
    const blocking = obstacles.filter(
      (node) => node.id !== fromId && node.id !== toId && segmentHitsNode(x1, y1, x2, y2, node),
    );
    if (blocking.length === 0) {
      const bend = Math.min(150, Math.max(38, dx * 0.45));
      const cx1 = x1 + bend;
      const cx2 = x2 - bend;
      const d = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
      const mx = 0.125 * (x1 + x2) + 0.375 * (cx1 + cx2);
      const my = 0.5 * (y1 + y2);
      return { d, mx, my };
    }
    const minBlockX = Math.min(...blocking.map((n) => n.x));
    const maxBlockX = Math.max(...blocking.map((n) => n.x + NODE_WIDTH));
    const startTurnX = Math.max(x1 + 10, Math.min(x1 + 26, (x1 + minBlockX) / 2));
    const endTurnX = Math.min(x2 - 10, Math.max(x2 - 26, (maxBlockX + x2) / 2));
    const safeStartX = endTurnX > startTurnX + 8 ? startTurnX : x1 + dx * 0.25;
    const safeEndX = endTurnX > startTurnX + 8 ? endTurnX : x2 - dx * 0.25;
    const spanNodes = obstacles.filter(
      (n) => n.id !== fromId && n.id !== toId && n.x < safeEndX + 6 && n.x + NODE_WIDTH > safeStartX - 6,
    );
    const minTop = Math.min(y1, y2, ...spanNodes.map((n) => n.y));
    const maxBottom = Math.max(y1, y2, ...spanNodes.map((n) => n.y + NODE_HEIGHT));
    const routeAbove = minTop >= 44;
    const rawLaneY = routeAbove ? Math.max(12, minTop - 28) : maxBottom + 28;
    const laneY = Math.max(10, claimLane(rawLaneY, routeAbove ? -14 : 14, usedLanes));
    return roundedBridgePath(x1, y1, x2, y2, safeStartX, safeEndX, laneY, true);
  }

  // Backward or vertically stacked edge: keep the line cleanly outside node cards
  const rightX = x1 + 26;
  const leftX = x2 - 26;
  if (Math.abs(y2 - y1) >= NODE_HEIGHT + 28 && obstacles.length > 0) {
    const midY = (y1 + y2) / 2;
    const hitsMid = obstacles.some(
      (n) => n.x < rightX + 6 && n.x + NODE_WIDTH > leftX - 6 && midY >= n.y - 10 && midY <= n.y + NODE_HEIGHT + 10,
    );
    if (!hitsMid) {
      const laneY = claimLane(midY, 14, usedLanes);
      return roundedBridgePath(x1, y1, x2, y2, rightX, leftX, laneY, false);
    }
  }
  const spanNodes = obstacles.filter((n) => n.x < rightX + 8 && n.x + NODE_WIDTH > leftX - 8);
  const maxBottom = Math.max(
    y1 + NODE_HEIGHT / 2,
    y2 + NODE_HEIGHT / 2,
    ...spanNodes.map((n) => n.y + NODE_HEIGHT),
  );
  const laneY = claimLane(maxBottom + 28, 14, usedLanes);
  return roundedBridgePath(x1, y1, x2, y2, rightX, leftX, laneY, false);
}

type ConnectingState = {
  direction: "from-output" | "from-input";
  anchorId: number;
  replacing?: FlowEdge;
  fromEdgeClick?: boolean;
  startX: number;
  startY: number;
  pointerX: number;
  pointerY: number;
  moved: boolean;
  hoverId: number | null;
};

export function WorkflowCanvas({
  nodes,
  setNodes,
  edges,
  setEdges,
  selected,
  setSelected,
  scale,
  remove,
  duplicate,
  running,
  readOnly = false,
}: {
  nodes: FlowNode[];
  setNodes: Dispatch<SetStateAction<FlowNode[]>>;
  edges: FlowEdge[];
  setEdges: Dispatch<SetStateAction<FlowEdge[]>>;
  selected: number;
  setSelected: (id: number) => void;
  scale: number;
  remove: (id: number) => void;
  duplicate: (id: number) => void;
  running: boolean;
  readOnly?: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const [menuNode, setMenuNode] = useState<number | null>(null);
  const [connecting, setConnecting] = useState<ConnectingState | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);

  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  const toWorld = (clientX: number, clientY: number) => {
    const el = viewportRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: (clientX - rect.left + el.scrollLeft) / scale,
      y: (clientY - rect.top + el.scrollTop) / scale,
    };
  };

  const findDropTarget = (worldX: number, worldY: number, anchorId: number): number | null => {
    const pad = 18;
    for (let i = nodes.length - 1; i >= 0; i -= 1) {
      const node = nodes[i];
      if (node.id === anchorId) continue;
      if (
        worldX >= node.x - pad
        && worldX <= node.x + NODE_WIDTH + pad
        && worldY >= node.y - pad
        && worldY <= node.y + NODE_HEIGHT + pad
      ) {
        return node.id;
      }
    }
    return null;
  };

  const removeEdge = (target: FlowEdge) => {
    setEdges((prev) => prev.filter((edge) => !(edge.from === target.from && edge.to === target.to)));
    setSelectedEdge((prev) => (prev === edgeKey(target) ? null : prev));
    setHoveredEdge((prev) => (prev === edgeKey(target) ? null : prev));
  };

  useEffect(() => {
    if (readOnly || !selectedEdge) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const target = edges.find((edge) => edgeKey(edge) === selectedEdge);
      if (target) {
        event.preventDefault();
        setEdges((prev) => prev.filter((edge) => edgeKey(edge) !== selectedEdge));
        setSelectedEdge(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [readOnly, selectedEdge, edges, setEdges]);

  const beginConnect = (
    event: PointerEvent,
    config: Omit<ConnectingState, "startX" | "startY" | "pointerX" | "pointerY" | "moved" | "hoverId">,
  ) => {
    if (readOnly || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    setMenuNode(null);
    const pt = toWorld(event.clientX, event.clientY);
    setConnecting({
      ...config,
      startX: pt.x,
      startY: pt.y,
      pointerX: pt.x,
      pointerY: pt.y,
      moved: false,
      hoverId: null,
    });
    try {
      viewportRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture errors on synthetic pointer events
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (readOnly) return;
    if (connecting) {
      const pt = toWorld(event.clientX, event.clientY);
      const moved = connecting.moved || Math.hypot(pt.x - connecting.startX, pt.y - connecting.startY) >= 6;
      const hoverId = moved ? findDropTarget(pt.x, pt.y, connecting.anchorId) : null;
      setConnecting({ ...connecting, pointerX: pt.x, pointerY: pt.y, moved, hoverId });
      return;
    }
    if (!drag.current) return;
    const current = drag.current;
    const pt = toWorld(event.clientX, event.clientY);
    setNodes((prev) => prev.map((node) => (node.id === current.id
      ? { ...node, x: Math.max(12, pt.x - current.dx), y: Math.max(12, pt.y - current.dy) }
      : node)));
  };

  const finishInteraction = (event?: PointerEvent) => {
    if (event) {
      try {
        if (viewportRef.current?.hasPointerCapture(event.pointerId)) {
          viewportRef.current.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }
    drag.current = null;
    if (!connecting) return;

    const current = connecting;
    setConnecting(null);

    if (!current.moved) {
      if (current.fromEdgeClick && current.replacing) {
        const key = edgeKey(current.replacing);
        setSelectedEdge((prev) => (prev === key ? null : key));
      }
      return;
    }

    if (current.hoverId !== null) {
      const newFrom = current.direction === "from-output" ? current.anchorId : current.hoverId;
      const newTo = current.direction === "from-output" ? current.hoverId : current.anchorId;
      if (newFrom === newTo) return;
      const sourceNode = nodeMap.get(newFrom);
      const allowMultipleOut = isBranchingNode(sourceNode) && !current.replacing;
      setEdges((prev) => {
        const filtered = prev.filter((edge) => {
          if (current.replacing && edge.from === current.replacing.from && edge.to === current.replacing.to) return false;
          if (edge.from === newFrom && edge.to === newTo) return false;
          // Flipping an existing 2-node connection replaces the reverse arm instead of creating a loop
          if (edge.from === newTo && edge.to === newFrom) return false;
          if (!allowMultipleOut && edge.from === newFrom) return false;
          return true;
        });
        return [...filtered, { from: newFrom, to: newTo }];
      });
      setSelectedEdge(null);
      return;
    }

    if (current.replacing) {
      removeEdge(current.replacing);
    }
  };

  const maxX = Math.max(
    ...nodes.map((node) => node.x),
    connecting ? connecting.pointerX : 0,
    0,
  );
  const maxY = Math.max(
    ...nodes.map((node) => node.y),
    connecting ? connecting.pointerY : 0,
    0,
  );
  const worldWidth = Math.max(1600, maxX + 360);
  const worldHeight = Math.max(700, maxY + 260);

  let draftPath: string | null = null;
  if (connecting && connecting.moved) {
    const anchor = nodeMap.get(connecting.anchorId);
    const hover = connecting.hoverId !== null ? nodeMap.get(connecting.hoverId) : undefined;
    if (anchor) {
      if (connecting.direction === "from-output") {
        const x1 = anchor.x + NODE_WIDTH;
        const y1 = anchor.y + PORT_Y;
        if (hover) {
          draftPath = computeEdgeGeometry(x1, y1, hover.x - 7, hover.y + PORT_Y, nodes, anchor.id, hover.id).d;
        } else {
          const x2 = connecting.pointerX;
          const y2 = connecting.pointerY;
          const bend = Math.min(140, Math.max(40, Math.abs(x2 - x1) * 0.45));
          draftPath = `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`;
        }
      } else {
        const x2 = anchor.x - 7;
        const y2 = anchor.y + PORT_Y;
        if (hover) {
          draftPath = computeEdgeGeometry(hover.x + NODE_WIDTH, hover.y + PORT_Y, x2, y2, nodes, hover.id, anchor.id).d;
        } else {
          const x1 = connecting.pointerX;
          const y1 = connecting.pointerY;
          const bend = Math.min(140, Math.max(40, Math.abs(x2 - x1) * 0.45));
          draftPath = `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`;
        }
      }
    }
  }

  const usedLanes: number[] = [];

  return (
    <div
      ref={viewportRef}
      className={`canvas-viewport ${readOnly ? "read-only" : ""} ${connecting?.moved ? "is-connecting" : ""}`}
      onPointerDown={() => { setMenuNode(null); setSelectedEdge(null); }}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => finishInteraction(event)}
      onPointerCancel={(event) => finishInteraction(event)}
    >
      {nodes.length === 0 ? (
        <div className="canvas-empty">
          <span className="canvas-empty-icon">✦</span>
          <h3>Your canvas is empty</h3>
          <p>{readOnly ? "This shared workspace does not contain any nodes yet." : "Click or drag any trigger, dataset, or tool from the left library to add your first node. Your progress saves automatically to your Builder ID."}</p>
        </div>
      ) : (
        <div className="canvas-world" style={{ width: worldWidth, height: worldHeight, transform: `scale(${scale})` }}>
          <svg className="connections" width={worldWidth} height={worldHeight}>
            <defs>
              <marker id="edge-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#5e6b86" />
              </marker>
              <marker id="edge-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#5dd5a5" />
              </marker>
              <marker id="edge-arrow-hover" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#8d85ff" />
              </marker>
            </defs>
            {edges.map((edge) => {
              const fromNode = nodeMap.get(edge.from);
              const toNode = nodeMap.get(edge.to);
              if (!fromNode || !toNode) return null;
              const key = edgeKey(edge);
              const isReplacing = Boolean(connecting?.moved && connecting.replacing && edgeKey(connecting.replacing) === key);
              if (isReplacing) return null;
              const active = running && (fromNode.status === "success" || fromNode.status === "running");
              const highlighted = !readOnly && (hoveredEdge === key || selectedEdge === key);
              const { d, mx, my } = computeEdgeGeometry(
                fromNode.x + NODE_WIDTH,
                fromNode.y + PORT_Y,
                toNode.x - 7,
                toNode.y + PORT_Y,
                nodes,
                edge.from,
                edge.to,
                usedLanes,
              );
              const marker = active ? "url(#edge-arrow-active)" : highlighted ? "url(#edge-arrow-hover)" : "url(#edge-arrow)";
              return (
                <g
                  key={key}
                  className={`edge ${active ? "active" : ""} ${highlighted ? "highlighted" : ""}`}
                  onPointerEnter={() => { if (!readOnly && !connecting) setHoveredEdge(key); }}
                  onPointerLeave={() => { setHoveredEdge((prev) => (prev === key ? null : prev)); }}
                >
                  <path className="edge-line" d={d} markerEnd={marker} />
                  {active && (
                    <circle className="edge-pulse" r="3">
                      <animateMotion dur=".8s" repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                  {!readOnly && (
                    <path
                      className="edge-hit"
                      d={d}
                      aria-label={`Connection from ${fromNode.title} to ${toNode.title}. Drag to move or click to remove.`}
                      onPointerDown={(event) => beginConnect(event, {
                        direction: "from-output",
                        anchorId: edge.from,
                        replacing: edge,
                        fromEdgeClick: true,
                      })}
                    />
                  )}
                  {highlighted && !connecting && (
                    <g
                      className="edge-delete"
                      role="button"
                      tabIndex={0}
                      aria-label={`Disconnect ${fromNode.title} from ${toNode.title}`}
                      transform={`translate(${mx}, ${my})`}
                      onPointerDown={(event) => { event.stopPropagation(); }}
                      onClick={(event) => { event.stopPropagation(); removeEdge(edge); }}
                    >
                      <circle r="9" />
                      <path d="M -3 -3 L 3 3 M 3 -3 L -3 3" />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
          {nodes.map((node) => {
            const isTarget = Boolean(connecting?.moved && connecting.hoverId === node.id);
            const isSource = Boolean(connecting?.moved && connecting.anchorId === node.id);
            const hasIncoming = edges.some((edge) => edge.to === node.id);
            const hasOutgoing = edges.some((edge) => edge.from === node.id);
            return (
              <div
                key={node.id}
                className={`flow-node ${selected === node.id ? "selected" : ""} ${node.status} ${readOnly ? "locked" : ""} ${isTarget ? "connect-target" : ""} ${isSource ? "connect-source" : ""}`}
                style={{ left: node.x, top: node.y, "--node-color": COLORS[node.color] } as CSSProperties}
                onPointerDown={(event) => {
                  setSelected(node.id);
                  setSelectedEdge(null);
                  if (readOnly || event.button !== 0) return;
                  const pt = toWorld(event.clientX, event.clientY);
                  drag.current = { id: node.id, dx: pt.x - node.x, dy: pt.y - node.y };
                  try {
                    viewportRef.current?.setPointerCapture(event.pointerId);
                  } catch {
                    // Ignore capture errors on synthetic pointer events
                  }
                }}
              >
                <span
                  className={`port input ${hasIncoming ? "connected" : ""} ${isTarget && connecting?.direction === "from-output" ? "port-hot" : ""}`}
                  role={readOnly ? undefined : "button"}
                  aria-label={readOnly ? undefined : hasIncoming ? `Move connection into ${node.title}` : `Connect into ${node.title}`}
                  title={readOnly ? undefined : hasIncoming ? "Drag to move or disconnect this arm" : "Drag from a node to connect here"}
                  onPointerDown={(event) => {
                    const incoming = edges.filter((edge) => edge.to === node.id);
                    if (incoming.length > 0) {
                      const existing = incoming[incoming.length - 1];
                      beginConnect(event, { direction: "from-output", anchorId: existing.from, replacing: existing });
                    } else {
                      beginConnect(event, { direction: "from-input", anchorId: node.id });
                    }
                  }}
                />
                <span
                  className={`port output ${hasOutgoing ? "connected" : ""} ${isTarget && connecting?.direction === "from-input" ? "port-hot" : ""}`}
                  role={readOnly ? undefined : "button"}
                  aria-label={readOnly ? undefined : `Connect from ${node.title}`}
                  title={readOnly ? undefined : hasOutgoing ? "Drag to reconnect to a different node" : "Drag to connect to another node"}
                  onPointerDown={(event) => {
                    const outgoing = edges.filter((edge) => edge.from === node.id);
                    const replacing = !isBranchingNode(node) && outgoing.length === 1 ? outgoing[0] : undefined;
                    beginConnect(event, { direction: "from-output", anchorId: node.id, replacing });
                  }}
                />
                <div className="node-icon">{node.status === "running" ? <span className="spinner" /> : node.status === "success" ? "✓" : node.icon}</div>
                <div><b>{node.title}</b><small>{node.subtitle}</small></div>
                {!readOnly && (
                  <button className="node-menu" aria-label={`Actions for ${node.title}`} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); setSelected(node.id); setMenuNode(menuNode === node.id ? null : node.id); }}>•••</button>
                )}
                {menuNode === node.id && !readOnly && (
                  <div className="node-context-menu" onPointerDown={(event) => event.stopPropagation()}>
                    <button onClick={() => { duplicate(node.id); setMenuNode(null); }}>⧉ Duplicate</button>
                    <button className="danger" onClick={() => { remove(node.id); setMenuNode(null); }}>⌫ Delete node</button>
                  </div>
                )}
                {node.status === "running" && <span className="run-label">RUNNING</span>}
              </div>
            );
          })}
          {draftPath && (
            <svg className="connections connections-draft" width={worldWidth} height={worldHeight}>
              <path
                className={`edge-draft ${connecting?.hoverId !== null ? "snapped" : ""}`}
                d={draftPath}
                markerEnd={connecting?.hoverId !== null ? "url(#edge-arrow-active)" : "url(#edge-arrow-hover)"}
              />
            </svg>
          )}
        </div>
      )}
    </div>
  );
}

const DEFAULT_TEST_PROMPT = "Ask a test question to run through your workflow.";
const DEFAULT_EXAMPLE_PROMPTS: [string, string][] = [
  ["Sample question", "What information can this agent find for me?"],
  ["Summarize data", "Summarize the top matching records from the connected dataset."],
  ["Check output", "Give a clear, beginner-friendly answer with sources."],
];

export function TestConsole({
  running,
  logs,
  run,
  reset,
  answer,
  agentName,
  defaultPrompt = DEFAULT_TEST_PROMPT,
  examplePrompts = DEFAULT_EXAMPLE_PROMPTS,
  disabled = false,
}: {
  running: boolean;
  logs: RunLog[];
  run: (message: string) => void;
  reset: () => void;
  answer: SimulatedAnswer | null;
  agentName: string;
  defaultPrompt?: string;
  examplePrompts?: [string, string][];
  disabled?: boolean;
}) {
  const [message, setMessage] = useState(defaultPrompt);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    setMessage(defaultPrompt);
  }, [defaultPrompt]);

  return (
    <section className={`test-console ${open ? "" : "collapsed"}`}>
      <header onClick={() => setOpen(!open)}>
        <div>
          <span className="console-mark">⌁</span>
          <b>Testing console</b>
          <span className={running ? "status-pill running" : logs.length ? "status-pill complete" : "status-pill ready"}>
            <i />{running ? "Running workflow" : logs.length ? "Run complete" : "Ready to test"}
          </span>
        </div>
        <div>
          <button onClick={(event) => { event.stopPropagation(); reset(); }}>↻ Reset</button>
          <button>{open ? "⌄" : "⌃"}</button>
        </div>
      </header>
      {open && (
        <div className="console-content">
          <div className="chat-test">
            <div className="example-row">
              <span>EXAMPLE TESTS</span>
              {examplePrompts.map(([label, prompt]) => (
                <button key={label} onClick={() => setMessage(prompt)}>{label}</button>
              ))}
            </div>
            <div className="prompt-box">
              <textarea value={message} onChange={(event) => setMessage(event.target.value)} aria-label="Test prompt" placeholder="Type a test prompt..." />
              <button disabled={running || disabled || !message.trim()} title={disabled ? "Add at least one node to test" : "Run simulated workflow"} onClick={() => run(message)}>{running ? <span className="spinner" /> : "▶"} Run</button>
            </div>
            {answer && logs.length > 0 && (
              <div className="agent-answer">
                <div className="agent-dot">✦</div>
                <div>
                  <span>{answer.kicker}</span>
                  <p>{answer.intro}</p>
                  {answer.items.map((item) => (
                    <p key={`${item.title}-${item.detail.slice(0, 24)}`}><b>{item.title}</b> — {item.detail}</p>
                  ))}
                  {answer.sources && answer.sources.length > 0 && <p className="answer-sources"><b>Mapped sources</b> — {answer.sources.join(" · ")}</p>}
                  <small>{answer.footnote}</small>
                </div>
              </div>
            )}
          </div>
          <div className="execution-log">
            <div className="log-head">
              <span>EXECUTION TRACE</span>
              <b>{logs.length ? `${logs.length} steps · ${agentName}` : "No run yet"}</b>
            </div>
            {logs.length
              ? logs.map((log, index) => (
                <div className="log-row" key={`${log.title}-${index}`}>
                  <span className="log-check">✓</span>
                  <div><b>{log.title}</b><small>{log.text}</small></div>
                  <time>{log.time}</time>
                  {index === logs.length - 1 && <span className="final-tag">OUTPUT</span>}
                </div>
              ))
              : <div className="empty-log">Run a test to inspect each step.</div>}
          </div>
        </div>
      )}
    </section>
  );
}
