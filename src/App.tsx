import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { COLORS, orderNodesByEdges, TestConsole, useWorkflowRun, WorkflowCanvas } from "./builderTools";
import { APPROVED_DATASETS, type ApprovedDataset } from "./datasets";
import {
  datasetFieldKeys,
  defaultMappingForNode,
  findDatasetForNode,
  mappingSummary,
  nodeUsesDataset,
  PACKET_FIELDS,
  resolveMapping,
  type NodeMapping,
  type NodeRunOutput,
  type PacketField,
} from "./mapping";
import { LandingPage } from "./LandingPage";
import { copyText, InvalidSandbox, SandboxView, ShareModal } from "./sandbox";
import { createSharePayload, defaultEdgesForNodes, readSandboxLocation, sanitizeEdges, type FlowEdge, type FlowNode } from "./share";
import {
  createWorkspaceFromTemplate,
  findTemplate,
  STARTER_TEMPLATES,
  TEMPLATE_CATEGORIES,
  type StarterTemplate,
} from "./templates";
import { AGENT_TOOLS, findToolSpec, TOOL_GROUPS, type ToolGroup, type ToolSpec } from "./tools";
import {
  createBlankWorkspace,
  createUserSpace,
  DEFAULT_INSTRUCTIONS,
  formatRelativeTime,
  generateWorkspaceId,
  getActiveBuilderId,
  getBuilderInitials,
  isValidBuilderId,
  loadUserSpace,
  nextUniqueName,
  normalizeBuilderId,
  saveUserSpace,
  setActiveBuilderId,
  stripNodeStatus,
  type SavedRun,
  type SavedWorkspace,
  type UserSpace,
  type WorkspaceInstructions,
} from "./workspace";

type LibraryGroup = {
  category: string;
  color: string;
  items?: [string, string, string][];
  subgroups?: ToolGroup[];
};

const library: LibraryGroup[] = [
  {
    category: "START / TRIGGERS",
    color: "violet",
    items: [
      ["User Message", "Starts when a learner sends a message", "↗"],
      ["Manual Trigger", "Runs when you click start", "▶"],
      ["Scheduled Trigger", "Runs at a chosen time", "◷"],
    ],
  },
  {
    category: "AI BRAIN",
    color: "blue",
    items: [
      ["AI Model", "Understands and generates language", "✦"],
      ["Agent Instructions", "Defines your agent's job and rules", "≡"],
      ["Intent Classifier", "Sorts messages by what users need", "⑂"],
    ],
  },
  {
    category: "MEMORY",
    color: "pink",
    items: [
      ["Conversation Memory", "Remembers helpful context", "◎"],
      ["Knowledge Base", "Finds facts in approved sources", "◇"],
    ],
  },
  {
    category: "TOOLS",
    color: "cyan",
    subgroups: TOOL_GROUPS,
  },
  {
    category: "DATA & LOGIC",
    color: "amber",
    items: [
      ["Dataset", "Looks up approved information", "▤"],
      ["Filter Results", "Keeps only relevant records", "▽"],
      ["If / Else", "Chooses between two paths", "⑂"],
    ],
  },
  {
    category: "ACTIONS & OUTPUT",
    color: "green",
    items: [
      ["Generate Response", "Creates a clear final answer", "✦"],
      ["Chat Output", "Shows the answer to the user", "□"],
      ["Human Approval", "Pauses for a trusted review", "✓"],
    ],
  },
];

const modules = [
  ["01", "Agent Architecture", "Understand how instructions, models, tools, and outputs work together.", 0],
  ["02", "Tool Calling", "Learn when and why an agent should use a specialized tool.", 0],
  ["03", "APIs", "Explore requests, responses, endpoints, and JSON with safe examples.", 0],
  ["04", "Integrations", "Connect approved datasets and services with limited access.", 0],
  ["05", "Testing", "Find edge cases and improve your agent's reliability.", 0],
  ["06", "Deployment", "Move a tested prototype into a simulated classroom.", 0],
  ["07", "Observability", "Read execution traces and diagnose failed nodes.", 0],
  ["08", "Permissions", "Use least privilege, consent, and human approval.", 0],
] as const;

const primaryNav = [
  ["Dashboard", "⌂"],
  ["My Agents", "◇"],
  ["Agent Builder", "⌘"],
  ["Starter Templates", "▦"],
  ["Datasets", "▤"],
] as const;

function AppIcon({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`app-icon ${className}`}>{children}</span>;
}

function Sidebar({
  page,
  setPage,
  onOpenBlankBuilder,
  builderId,
  workspaceCount,
  onOpenIdModal,
}: {
  page: string;
  setPage: (page: string) => void;
  onOpenBlankBuilder: () => void;
  builderId: string;
  workspaceCount: number;
  onOpenIdModal: () => void;
}) {
  return (
    <aside className="main-sidebar">
      <button className="brand" onClick={() => setPage("Dashboard")}>
        <span className="brand-mark"><span>✦</span></span>
        <span>Agent <b>Lab</b></span>
      </button>
      <button type="button" className="workspace-chip workspace-chip-btn" onClick={onOpenIdModal} title="Manage your anonymous Builder ID">
        <span className="avatar mini">{getBuilderInitials(builderId)}</span>
        <span><b>{builderId}</b><small>Anonymous · Saved locally</small></span>
        <span>⌄</span>
      </button>
      <nav>
        {primaryNav.map(([label, icon]) => (
          <button
            key={label}
            className={page === label ? "nav-item active" : "nav-item"}
            onClick={() => (label === "Agent Builder" ? onOpenBlankBuilder() : setPage(label))}
          >
            <AppIcon>{icon}</AppIcon>
            {label}
            {label === "My Agents" && workspaceCount > 0 && <span className="nav-badge">{workspaceCount}</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className={page === "Observability" ? "nav-item active" : "nav-item"} onClick={() => setPage("Observability")}><AppIcon>⌁</AppIcon>Observability</button>
        <button className={page === "Permissions" ? "nav-item active" : "nav-item"} onClick={() => setPage("Permissions")}><AppIcon>⌾</AppIcon>Safety &amp; permissions</button>
        <div className="user-row">
          <span className="avatar">{getBuilderInitials(builderId)}</span>
          <span><b>No student data</b><small>Switch or copy ID</small></span>
          <button type="button" onClick={onOpenIdModal} aria-label="Manage Builder ID">•••</button>
        </div>
      </div>
    </aside>
  );
}

function Topbar({
  page,
  builderId,
  onOpenIdModal,
}: {
  page: string;
  builderId: string;
  onOpenIdModal: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    if (await copyText(builderId)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };
  return (
    <header className="topbar">
      <div>
        <span className="crumb">Agent Lab</span><span className="crumb-sep">/</span><b>{page}</b>
      </div>
      <div className="top-actions">
        <span className="sync"><i /> Saved in this browser</span>
        <button type="button" className="builder-id-pill" onClick={handleCopy} title="Click to copy your Builder ID">
          <code>{builderId}</code>
          <span>{copied ? "Copied" : "Copy ID"}</span>
        </button>
        <button type="button" className="secondary small" onClick={onOpenIdModal}>Switch ID</button>
      </div>
    </header>
  );
}

function BuilderIdModal({
  builderId,
  workspaceCount,
  onClose,
  onStartNew,
  onResumeId,
  onGoLanding,
}: {
  builderId: string;
  workspaceCount: number;
  onClose: () => void;
  onStartNew: () => void;
  onResumeId: (rawId: string) => string | null;
  onGoLanding: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleCopy = async () => {
    if (await copyText(builderId)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleSwitch = (event: FormEvent) => {
    event.preventDefault();
    const message = onResumeId(input);
    if (message) {
      setError(message);
    } else {
      setError(null);
      setInput("");
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="dataset-modal id-modal" role="dialog" aria-modal="true" aria-labelledby="id-modal-title" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" aria-label="Close Builder ID dialog" onClick={onClose}>×</button>
        <span className="eyebrow">ANONYMOUS BUILDER ID</span>
        <h2 id="id-modal-title">Your private workspace key</h2>
        <p>
          Agent Lab does not ask for your name, email, or login. Your {workspaceCount} saved {workspaceCount === 1 ? "workspace is" : "workspaces are"} stored locally in this browser under this ID.
        </p>

        <div className="id-box">
          <code>{builderId}</code>
          <button type="button" className="primary small-btn" onClick={handleCopy}>{copied ? "Copied" : "Copy ID"}</button>
        </div>
        <p className="id-note">Write down or copy this ID if you share this computer so you can switch back later. Workspaces stay on this browser unless a database is connected later.</p>

        <form className="id-switch-form" onSubmit={handleSwitch}>
          <label htmlFor="switch-builder-id">Switch to an existing ID on this browser</label>
          <div>
            <input
              id="switch-builder-id"
              value={input}
              onChange={(e) => { setInput(e.target.value); if (error) setError(null); }}
              placeholder="AL-7K4M-9P2Q"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="secondary">Switch</button>
          </div>
          {error && <p className="landing-error" role="alert">{error}</p>}
        </form>

        <div className="id-modal-actions">
          <button type="button" className="secondary" onClick={onStartNew}>＋ Start a fresh Builder ID</button>
          <button type="button" className="text-button" onClick={() => { onClose(); onGoLanding(); }}>Back to welcome page</button>
        </div>
      </div>
    </div>
  );
}

function Home({
  userSpace,
  go,
  onNewBlank,
  onOpenWorkspace,
  onOpenTemplate,
}: {
  userSpace: UserSpace;
  go: (page: string) => void;
  onNewBlank: () => void;
  onOpenWorkspace: (workspace: SavedWorkspace) => void;
  onOpenTemplate: (template: StarterTemplate) => void;
}) {
  const latest = userSpace.workspaces[0];
  const totalNodes = userSpace.workspaces.reduce((sum, w) => sum + w.nodes.length, 0);
  const totalRuns = userSpace.recentRuns.length;

  return (
    <div className="page-scroll">
      <section className="welcome">
        <div>
          <span className="eyebrow">BUILDER WORKSPACE · {userSpace.id}</span>
          <h1>Build something <em>intelligent.</em></h1>
          <p>
            {latest
              ? "Continue a saved workspace or open a fresh empty canvas for a new agent."
              : "Your fresh space is ready. Start from an empty canvas or launch one of the starter templates below."}
          </p>
          <div className="welcome-actions">
            <button className="primary large" onClick={onNewBlank}>✦ New blank agent <span>→</span></button>
            <button className="secondary large" onClick={() => go("Starter Templates")}>Browse templates</button>
          </div>
        </div>
      </section>

      <section className="content-section">
        <div className="section-head">
          <div>
            <span className="eyebrow">{latest ? "PICK UP WHERE YOU LEFT OFF" : "GET STARTED"}</span>
            <h2>{latest ? "Your recent workspace" : "No saved workspaces yet"}</h2>
          </div>
          {userSpace.workspaces.length > 0 && (
            <button className="text-button" onClick={() => go("My Agents")}>View all agents →</button>
          )}
        </div>

        {latest ? (
          <div className="active-project">
            <div className="project-icon">{latest.nodes[0]?.icon || "⌁"}</div>
            <div className="project-copy">
              <div>
                <span className="status-pill live"><i /> {latest.category}</span>
                <span className="muted">Edited {formatRelativeTime(latest.updatedAt)} · {latest.nodes.length} {latest.nodes.length === 1 ? "node" : "nodes"}</span>
              </div>
              <h3>{latest.name}</h3>
              <p>{latest.description}</p>
              <div className="mini-flow">
                {latest.nodes.length === 0 ? (
                  <span>Empty canvas</span>
                ) : (
                  orderNodesByEdges(latest.nodes, latest.edges ?? defaultEdgesForNodes(latest.nodes)).slice(0, 4).map((node, index) => (
                    <span className="mini-flow-item" key={node.id}>
                      {index > 0 && <b>→</b>}
                      <span>{node.title}</span>
                    </span>
                  ))
                )}
                {latest.nodes.length > 4 && <span className="mini-flow-more">+{latest.nodes.length - 4} more</span>}
              </div>
            </div>
            <button className="secondary" onClick={() => onOpenWorkspace(latest)}>Open builder →</button>
          </div>
        ) : (
          <div className="active-project active-project-empty">
            <div className="project-icon">✦</div>
            <div className="project-copy">
              <h3>Start with a clean slate</h3>
              <p>
                Every new workspace opens empty in Agent Builder, or with its own nodes when launched from a template. Everything you build is saved privately to <code>{userSpace.id}</code> in this browser.
              </p>
            </div>
            <button className="primary" onClick={onNewBlank}>Open blank builder →</button>
          </div>
        )}
      </section>

      <div className="home-grid single">
        <section className="card-panel">
          <div className="section-head compact"><div><span className="eyebrow">YOUR SPACE</span><h2>Workspace overview</h2></div></div>
          <div className="metric-row">
            <div><b>{userSpace.workspaces.length}</b><small>Saved {userSpace.workspaces.length === 1 ? "workspace" : "workspaces"}</small></div>
            <div><b>{totalNodes}</b><small>Nodes added</small></div>
            <div><b>{totalRuns}</b><small>Simulated {totalRuns === 1 ? "run" : "runs"}</small></div>
          </div>
          {!latest ? (
            <div className="tip"><span>✦</span><p><b>Suggested next step</b><br />Create a blank agent or try a starter template to see how triggers, datasets, and tools connect.</p><button onClick={onNewBlank}>Start</button></div>
          ) : totalRuns === 0 ? (
            <div className="tip"><span>✦</span><p><b>Suggested next step</b><br />Open <b>{latest.name}</b> and click Run in the testing console to trace each step.</p><button onClick={() => onOpenWorkspace(latest)}>Test</button></div>
          ) : (
            <div className="tip"><span>✦</span><p><b>Suggested next step</b><br />Inspect your simulated execution traces in Observability or share a view-only sandbox link.</p><button onClick={() => go("Observability")}>View traces</button></div>
          )}
        </section>
      </div>

      <section className="content-section">
        <div className="section-head">
          <div><span className="eyebrow">START WITH A PROVEN PATTERN</span><h2>Starter templates</h2></div>
          <button className="text-button" onClick={() => go("Starter Templates")}>Browse all →</button>
        </div>
        <div className="template-grid mini">
          {STARTER_TEMPLATES.slice(0, 3).map((template, index) => (
            <TemplateCard key={template.id} template={template} index={index} onBuild={() => onOpenTemplate(template)} />
          ))}
        </div>
      </section>
    </div>
  );
}

function TemplateCard({ template, index, onBuild }: { template: StarterTemplate; index: number; onBuild: () => void }) {
  const firstIcon = template.steps[0]?.[2] ?? "↗";
  const midIcon = template.steps[Math.floor(template.steps.length / 2)]?.[2] ?? "▤";
  const lastIcon = template.steps[template.steps.length - 1]?.[2] ?? "□";
  return (
    <article
      className="template-card"
      role="button"
      tabIndex={0}
      onClick={onBuild}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onBuild();
        }
      }}
    >
      <div className={`template-visual visual-${index % 3}`}>
        <span className="floating-node n1">{firstIcon}</span>
        <span className="line-dot" />
        <span className="floating-node n2">{midIcon}</span>
        <span className="floating-node n3">{lastIcon}</span>
      </div>
      <div className="template-body">
        <span className="tag">{template.category}</span>
        <h3>{template.name}</h3>
        <p>{template.description}</p>
        <div className="template-foot">
          <span>{template.steps.length} nodes</span>
          <button type="button" onClick={(event) => { event.stopPropagation(); onBuild(); }}>Build this agent →</button>
        </div>
      </div>
    </article>
  );
}

function matchesTool(tool: ToolSpec, needle: string) {
  return [
    tool.name,
    tool.shortDescription,
    tool.description,
    tool.studentUse,
    tool.inputs,
    tool.output,
    tool.guardrail ?? "",
    tool.groupLabel,
  ].some((value) => value.toLowerCase().includes(needle));
}

function NodeLibrary({ onAdd, onCollapse }: { onAdd: (title: string, subtitle: string, icon: string, color: string) => void; onCollapse: () => void }) {
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const needle = search.trim().toLowerCase();
  const toggle = (key: string) => setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  const renderedGroups = library.map((group) => {
    if (group.subgroups) {
      const subgroups = group.subgroups
        .map((sub) => ({ ...sub, tools: needle ? sub.tools.filter((tool) => matchesTool(tool, needle)) : sub.tools }))
        .filter((sub) => sub.tools.length > 0);
      if (!subgroups.length) return null;
      const total = subgroups.reduce((sum, sub) => sum + sub.tools.length, 0);
      const isCollapsed = !needle && !!collapsed[group.category];
      return <div className="library-group" key={group.category}>
        <button type="button" className="library-group-head" aria-expanded={!isCollapsed} onClick={() => toggle(group.category)}>
          <i style={{ background: COLORS[group.color] }} />{group.category}<em className="library-count">{total}</em><span>{isCollapsed ? "⌄" : "⌃"}</span>
        </button>
        {!isCollapsed && subgroups.map((sub) => {
          const subKey = `${group.category}:${sub.code || sub.label}`;
          const subCollapsed = !needle && !!collapsed[subKey];
          return <div className="library-subgroup" key={subKey}>
            <button type="button" className="library-subgroup-head" aria-expanded={!subCollapsed} onClick={() => toggle(subKey)}>
              <span>{sub.code ? `${sub.code}. ${sub.label}` : sub.label}</span>
              <em>{sub.tools.length}</em>
            </button>
            {!subCollapsed && sub.tools.map((tool) => <button key={tool.name} className="library-item" draggable onDragEnd={() => onAdd(tool.name, tool.shortDescription, tool.icon, group.color)} onClick={() => onAdd(tool.name, tool.shortDescription, tool.icon, group.color)} title={`${tool.description}\nInputs: ${tool.inputs}\nOutput: ${tool.output}`}>
              <AppIcon><span style={{ color: COLORS[group.color] }}>{tool.icon}</span></AppIcon>
              <span><b>{tool.name}</b><small>{tool.shortDescription}</small></span><span className="drag-dots">⠿</span>
            </button>)}
          </div>;
        })}
      </div>;
    }
    const items = (group.items ?? []).filter(([title, description]) => !needle || title.toLowerCase().includes(needle) || description.toLowerCase().includes(needle));
    if (!items.length) return null;
    const isCollapsed = !needle && !!collapsed[group.category];
    return <div className="library-group" key={group.category}>
      <button type="button" className="library-group-head" aria-expanded={!isCollapsed} onClick={() => toggle(group.category)}>
        <i style={{ background: COLORS[group.color] }} />{group.category}<span>{isCollapsed ? "⌄" : "⌃"}</span>
      </button>
      {!isCollapsed && items.map(([title, description, icon]) => <button key={title} className="library-item" draggable onDragEnd={() => onAdd(title, description, icon, group.color)} onClick={() => onAdd(title, description, icon, group.color)} title={description}>
        <AppIcon><span style={{ color: COLORS[group.color] }}>{icon}</span></AppIcon>
        <span><b>{title}</b><small>{description}</small></span><span className="drag-dots">⠿</span>
      </button>)}
    </div>;
  }).filter(Boolean);

  return (
    <aside className="node-library">
      <div className="panel-title"><div><h3>Node library</h3><p>Drag or click to add</p></div><button title="Collapse node library" aria-label="Collapse node library" onClick={onCollapse}>‹</button></div>
      <label className="search"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search nodes & tools..." /><kbd>⌘K</kbd></label>
      <div className="node-list">
        {renderedGroups.length ? renderedGroups : <div className="library-empty">No nodes match "{search.trim()}".</div>}
      </div>
    </aside>
  );
}

function ConfigPanel({
  node,
  instructions,
  updateInstructions,
  update,
  remove,
  duplicate,
  onClose,
  previousTitle,
  nextTitle,
  lastOutput,
}: {
  node?: FlowNode;
  instructions: WorkspaceInstructions;
  updateInstructions: (patch: Partial<WorkspaceInstructions>) => void;
  update: (patch: Partial<FlowNode>) => void;
  remove: () => void;
  duplicate: () => void;
  onClose: () => void;
  previousTitle?: string;
  nextTitle?: string;
  lastOutput?: NodeRunOutput;
}) {
  const [tab, setTab] = useState("Setup");
  if (!node) return <aside className="config-panel empty"><button className="empty-panel-close" aria-label="Close configuration panel" onClick={onClose}>×</button><span>◇</span><h3>Select a node</h3><p>Add a node from the left library or select one on the canvas to inspect and configure it.</p></aside>;
  const toolSpec = findToolSpec(node.title);
  const usesDataset = Boolean(toolSpec?.usesDataset || nodeUsesDataset(node) || node.title.includes("Dataset") || node.title.includes("Resources"));
  const mapping = resolveMapping(node);
  const selectedDataset = findDatasetForNode(node) ?? (usesDataset ? APPROVED_DATASETS[0] : undefined);
  const fieldKeys = selectedDataset ? datasetFieldKeys(selectedDataset) : [];
  const updateMapping = (patch: Partial<NodeMapping>) => update({ mapping: { ...mapping, ...patch } });
  const toggleField = (field: string) => {
    const next = mapping.searchFields.includes(field)
      ? mapping.searchFields.filter((item) => item !== field)
      : [...mapping.searchFields, field];
    updateMapping({ searchFields: next });
  };
  const togglePass = (field: PacketField) => {
    const next = mapping.passForward.includes(field)
      ? mapping.passForward.filter((item) => item !== field)
      : [...mapping.passForward, field];
    updateMapping({ passForward: next.length > 0 ? next : mapping.passForward });
  };
  return (
    <aside className="config-panel">
      <div className="config-head"><div className="config-icon" style={{ background: `${COLORS[node.color]}22`, color: COLORS[node.color] }}>{node.icon}</div><div><h3>{node.title}</h3><p>{node.subtitle}</p></div><button aria-label="Close configuration panel" title="Close panel" onClick={onClose}>×</button></div>
      <div className="config-tabs">{["Setup", "Explain", "Output"].map((x) => <button className={tab === x ? "active" : ""} onClick={() => setTab(x)} key={x}>{x}</button>)}</div>
      <div className="config-body">
        {tab === "Explain" ? <>
          {toolSpec ? <div className="explain-box">
            <span>{toolSpec.icon}</span>
            <h4>{toolSpec.groupCode ? `${toolSpec.groupCode}. ${toolSpec.groupLabel}` : toolSpec.groupLabel}</h4>
            <p>{toolSpec.description}</p>
            <dl className="tool-meta">
              <div><dt>Student use</dt><dd>{toolSpec.studentUse}</dd></div>
              <div><dt>Inputs</dt><dd>{toolSpec.inputs}</dd></div>
              <div><dt>Output</dt><dd>{toolSpec.output}</dd></div>
            </dl>
            {toolSpec.guardrail && <p className="tool-guardrail">{toolSpec.guardrail}</p>}
          </div> : <div className="explain-box"><span>✦</span><h4>Why this node matters</h4><p>This step gives your agent one clear job and explicit boundaries. Keeping steps focused makes workflows easier to test and explain.</p></div>}
          <div className="explain-box mapping-explain">
            <span>⇢</span>
            <h4>How data mapping works</h4>
            <p>Each node receives a packet from the previous step, does one job, and passes selected results forward. Generate Response and Chat Output then compose a simulated answer from that packet. No live AI model is used.</p>
            <p>{mappingSummary(node, previousTitle, nextTitle)}</p>
          </div>
        </> : tab === "Output" ? <div className="output-preview">
          <span>LAST SIMULATED OUTPUT</span>
          {lastOutput ? <>
            <p className="mapping-run-note">{lastOutput.note}</p>
            <pre>{JSON.stringify({
              received: lastOutput.received,
              produced: lastOutput.produced,
              records: lastOutput.packet.records.map((record) => ({ label: record.label, dataset: record.dataset, detail: record.detail })),
              facts: lastOutput.packet.facts,
              notes: lastOutput.packet.notes,
              draft: lastOutput.packet.draft,
            }, null, 2)}</pre>
          </> : <pre>{toolSpec ? JSON.stringify(toolSpec.sampleOutput, null, 2) : `{\n  "node": "${node.title}",\n  "status": "run_the_agent_to_see_mapped_output"\n}`}</pre>}
        </div> : <>
          <label className="field"><span>Node name</span><input value={node.title} onChange={(e) => update({ title: e.target.value })} /></label>
          {node.title.includes("Instructions") ? <>
            <label className="field"><span>Agent role</span><input value={instructions.role} onChange={(e) => updateInstructions({ role: e.target.value })} /></label>
            <label className="field"><span>Objective</span><textarea value={instructions.objective} onChange={(e) => updateInstructions({ objective: e.target.value })} /></label>
            <label className="field"><span>Response style</span><select value={instructions.style} onChange={(e) => updateInstructions({ style: e.target.value })}><option>Friendly and clear</option><option>Concise</option><option>Step-by-step</option></select></label>
          </> : usesDataset ? (() => {
            const dataset = selectedDataset ?? APPROVED_DATASETS[0];
            return <>
              <label className="field"><span>Approved dataset</span><select value={dataset.name} onChange={(e) => {
                const chosen = APPROVED_DATASETS.find((d) => d.name === e.target.value);
                if (chosen) update({ subtitle: chosen.name, mapping: { ...mapping, searchFields: [] } });
              }}>{APPROVED_DATASETS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}</select></label>
              <div className="data-access"><span>DATA ACCESS</span><p><b>Read-only</b><small>{dataset.fieldCount} fields · {dataset.provenance}</small><small>{dataset.source}</small></p></div>
            </>;
          })() : <>
            <label className="field"><span>Description</span><textarea value={node.subtitle} onChange={(e) => update({ subtitle: e.target.value })} /></label>
          </>}
          <div className="mapping-card">
            <span>DATA MAPPING</span>
            <p className="mapping-summary">{mappingSummary(node, previousTitle, nextTitle)}</p>
            <label className="field"><span>Receives data from</span><select value={mapping.receiveFrom} onChange={(e) => updateMapping({ receiveFrom: e.target.value as NodeMapping["receiveFrom"] })}>
              <option value="previous">Previous node</option>
              <option value="question">User question only</option>
              <option value="dataset">Selected dataset + previous node</option>
            </select></label>
            <label className="field"><span>How this node matches data</span><select value={mapping.matchMode} onChange={(e) => updateMapping({ matchMode: e.target.value as NodeMapping["matchMode"] })}>
              <option value="keywords">Keywords from the question</option>
              <option value="all">Keep all incoming records</option>
              <option value="filter">Filter by text</option>
            </select></label>
            {mapping.matchMode === "filter" && <label className="field"><span>Filter text</span><input value={mapping.filterText} onChange={(e) => updateMapping({ filterText: e.target.value })} placeholder="Example: tutoring" /></label>}
            {fieldKeys.length > 0 && <div className="mapping-fields">
              <span>Fields this node can search</span>
              <div>
                {fieldKeys.map((field) => (
                  <label key={field} className="mapping-check">
                    <input type="checkbox" checked={mapping.searchFields.length === 0 || mapping.searchFields.includes(field)} onChange={() => {
                      if (mapping.searchFields.length === 0) updateMapping({ searchFields: fieldKeys.filter((item) => item !== field) });
                      else toggleField(field);
                    }} />
                    {field.replace(/_/g, " ")}
                  </label>
                ))}
              </div>
              <small>Leave every field checked to search the whole record.</small>
            </div>}
            <label className="field"><span>How many results to keep</span><select value={String(mapping.resultLimit)} onChange={(e) => updateMapping({ resultLimit: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5].map((count) => <option key={count} value={count}>{count}</option>)}
            </select></label>
            <div className="mapping-fields">
              <span>Pass forward to the next node</span>
              <div>
                {PACKET_FIELDS.map((field) => (
                  <label key={field.id} className="mapping-check">
                    <input type="checkbox" checked={field.id === "question" || mapping.passForward.includes(field.id)} disabled={field.id === "question"} onChange={() => togglePass(field.id)} />
                    {field.label}
                  </label>
                ))}
              </div>
              <small>The user question always stays available so later nodes can keep searching.</small>
            </div>
          </div>
          {toolSpec && <div className="data-access tool-spec">
            <span>TOOL DETAILS</span>
            <p className="tool-spec-desc">{toolSpec.description}</p>
            <dl className="tool-meta">
              <div><dt>Student use</dt><dd>{toolSpec.studentUse}</dd></div>
              <div><dt>Inputs</dt><dd>{toolSpec.inputs}</dd></div>
              <div><dt>Output</dt><dd>{toolSpec.output}</dd></div>
            </dl>
            {toolSpec.guardrail && <p className="tool-guardrail">{toolSpec.guardrail}</p>}
          </div>}
          <div className="learning-tip"><span>i</span><p><b>Builder tip</b><br />Map records and facts forward. If a later node never receives them, the simulated answer cannot use that data.</p></div>
        </>}
      </div>
      <div className="config-actions"><button onClick={duplicate}>⧉ Duplicate</button><button className="danger" onClick={remove}>⌫ Delete</button></div>
    </aside>
  );
}

function GuidedPanel({
  workspaceName,
  step,
  setStep,
  nodes,
  select,
  onClose,
  run,
}: {
  workspaceName: string;
  step: number;
  setStep: (step: number) => void;
  nodes: FlowNode[];
  select: (id: number) => void;
  onClose: () => void;
  run: () => void;
}) {
  const emptySteps = [
    { title: "Add a starting trigger", text: "Every agent begins with a trigger that captures what starts the workflow.", task: "Click User Message in the left library under START / TRIGGERS.", concept: "Triggers", icon: "↗", nodeId: 0 },
    { title: "Add a dataset or safe tool", text: "Give your agent read-only data or a specialized tool to handle one clear task.", task: "Add a Dataset, Dataset Query, or tool, then open Setup and check Data mapping.", concept: "Tools & Data", icon: "▤", nodeId: 0 },
    { title: "Map data forward and test", text: "Each node should pass the records, facts, or draft answer that later steps need.", task: "Add Chat Output, confirm it receives mapped data, then run a sample prompt.", concept: "Output", icon: "□", nodeId: 0 },
  ];
  const nodeSteps = nodes.map((node, index) => {
    const spec = findToolSpec(node.title);
    return {
      title: node.title,
      text: spec ? spec.description : `${node.subtitle}. This step runs in position ${index + 1} of ${nodes.length}.`,
      task: spec
        ? `Open Setup and map what ${node.title} receives and passes forward. Tool inputs: ${spec.inputs}.`
        : `Select ${node.title} and use Data mapping in Setup to choose what this step receives and passes forward.`,
      concept: index === 0 ? "Start" : index === nodes.length - 1 ? "Output" : spec ? "Tool" : "Step",
      icon: node.icon,
      nodeId: node.id,
    };
  });
  const steps = nodeSteps.length > 0 ? nodeSteps : emptySteps;
  const safeStep = Math.min(step, steps.length - 1);
  const item = steps[safeStep];
  const last = safeStep === steps.length - 1;
  const move = (next: number) => {
    setStep(next);
    const target = steps[next];
    if (target?.nodeId) select(target.nodeId);
  };
  return <aside className="guided-panel">
    <div className="guided-head"><div><span>GUIDED MODE</span><h3>{workspaceName}</h3></div><button aria-label="Exit guided mode" title="Exit guided mode" onClick={onClose}>×</button></div>
    <div className="guided-progress"><div><i style={{ width: `${((safeStep + 1) / steps.length) * 100}%` }} /></div><span>Step {safeStep + 1} of {steps.length}</span></div>
    <div className="guided-body">
      <span className="guided-concept">{item.concept}</span>
      <div className="guided-illustration"><span>{item.icon}</span><i /><span className="small">→</span></div>
      <h2>{item.title}</h2>
      <p>{item.text}</p>
      <div className="guided-task"><span>✓</span><div><b>YOUR TASK</b><p>{item.task}</p></div></div>
      {item.nodeId > 0 && <button className="focus-node" onClick={() => select(item.nodeId)}>◎ Focus {item.title} on canvas</button>}
      {last && nodes.length > 0 && <button className="primary guided-run" onClick={run}>▶ Run guided test</button>}
      <div className="guided-why"><b>Why this matters</b><p>Each node should handle one understandable job. That makes mistakes easier to spot and explain in the execution trace.</p></div>
    </div>
    <div className="guided-actions"><button disabled={safeStep === 0} onClick={() => move(safeStep - 1)}>← Back</button><button className="primary" disabled={last} onClick={() => move(safeStep + 1)}>{last ? "Tour complete" : "Next step →"}</button></div>
  </aside>;
}

function Builder({
  workspace,
  isPersisted,
  onSave,
  onRecordRun,
  onBack,
}: {
  workspace: SavedWorkspace;
  isPersisted: boolean;
  onSave: (updated: SavedWorkspace) => void;
  onRecordRun: (run: SavedRun) => void;
  onBack: () => void;
}) {
  const template = findTemplate(workspace.templateId);
  const [name, setName] = useState(workspace.name);
  const [nodes, setNodes] = useState<FlowNode[]>(() => workspace.nodes.map((n) => ({ ...n, status: "idle" })));
  const [edges, setEdges] = useState<FlowEdge[]>(() => (
    Array.isArray(workspace.edges)
      ? sanitizeEdges(workspace.edges, workspace.nodes)
      : defaultEdgesForNodes(workspace.nodes)
  ));
  const [instructions, setInstructions] = useState<WorkspaceInstructions>(() => ({ ...DEFAULT_INSTRUCTIONS, ...workspace.instructions }));
  const [selected, setSelected] = useState<number>(() => workspace.nodes[1]?.id ?? workspace.nodes[0]?.id ?? 0);
  const [scale, setScale] = useState(0.82);
  const [libraryOpen, setLibraryOpen] = useState(true);
  const [configOpen, setConfigOpen] = useState(true);
  const [mode, setMode] = useState<"builder" | "guided">("builder");
  const [guideStep, setGuideStep] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(isPersisted ? workspace.updatedAt : null);

  const nextIdRef = useRef(Math.max(0, ...workspace.nodes.map((n) => n.id)) + 1);
  const workspaceMetaRef = useRef(workspace);
  workspaceMetaRef.current = workspace;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const nameRef = useRef(name);
  nameRef.current = name;

  const persistNow = useCallback((nextName: string, nextNodes: FlowNode[], nextEdges: FlowEdge[], nextInstructions: WorkspaceInstructions) => {
    const now = new Date().toISOString();
    const meta = workspaceMetaRef.current;
    onSaveRef.current({
      ...meta,
      name: nextName.trim() || "Untitled agent",
      nodes: stripNodeStatus(nextNodes),
      edges: sanitizeEdges(nextEdges, nextNodes),
      instructions: nextInstructions,
      updatedAt: now,
    });
    setSavedAt(now);
    setDirty(false);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    persistNow(name, nodes, edges, instructions);
  }, [dirty, name, nodes, edges, instructions, persistNow]);

  const handleRunComplete = useCallback((summary: { prompt: string; durationMs: number; steps: { title: string; note: string; time: string }[] }) => {
    onRecordRun({
      id: `run-${Date.now().toString(36)}`,
      workspaceId: workspaceMetaRef.current.id,
      workspaceName: nameRef.current.trim() || "Untitled agent",
      prompt: summary.prompt,
      timestamp: new Date().toISOString(),
      durationMs: summary.durationMs,
      steps: summary.steps,
    });
  }, [onRecordRun]);

  const { running, logs, lastAnswer, nodeOutputs, run, stop, reset } = useWorkflowRun(nodes, setNodes, name.trim() || "Untitled agent", edges, handleRunComplete, instructions);
  const selectedNode = nodes.find((n) => n.id === selected);
  const orderedNodes = orderNodesByEdges(nodes, edges);
  const selectedIndex = orderedNodes.findIndex((n) => n.id === selected);

  const editNodes: typeof setNodes = (updater) => {
    setNodes(updater);
    setDirty(true);
  };

  const editEdges: typeof setEdges = (updater) => {
    setEdges(updater);
    setDirty(true);
  };

  const addNode = (title: string, subtitle: string, icon: string, color: string) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    const tail = orderedNodes[orderedNodes.length - 1];
    setNodes((prev) => {
      const anchor = tail ? prev.find((n) => n.id === tail.id) ?? prev[prev.length - 1] : prev[prev.length - 1];
      const x = anchor ? anchor.x + 218 : 80;
      const y = anchor ? anchor.y : 200;
      return [...prev, { id, title, subtitle, icon, color, x, y, status: "idle", mapping: defaultMappingForNode({ id, title, subtitle }) }];
    });
    if (tail) {
      setEdges((prev) => {
        if (prev.some((edge) => edge.from === tail.id)) return prev;
        return [...prev, { from: tail.id, to: id }];
      });
    }
    setSelected(id);
    setConfigOpen(true);
    setDirty(true);
  };

  const removeNode = (id: number) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => {
      const incoming = prev.filter((edge) => edge.to === id);
      const outgoing = prev.filter((edge) => edge.from === id);
      const remaining = prev.filter((edge) => edge.from !== id && edge.to !== id);
      // Keep a simple linear chain connected when removing a middle node
      if (incoming.length === 1 && outgoing.length === 1) {
        const from = incoming[0].from;
        const to = outgoing[0].to;
        if (from !== to && !remaining.some((edge) => edge.from === from && edge.to === to)) {
          return [...remaining, { from, to }];
        }
      }
      return remaining;
    });
    if (selected === id) setSelected(0);
    setDirty(true);
  };

  const duplicateNode = (id: number) => {
    const source = nodes.find((n) => n.id === id);
    if (!source) return;
    const newId = nextIdRef.current;
    nextIdRef.current += 1;
    setNodes((prev) => [...prev, { ...source, id: newId, title: `${source.title} copy`, x: source.x + 28, y: source.y + 135, status: "idle" }]);
    setSelected(newId);
    setDirty(true);
  };

  const openGuided = () => {
    setMode("guided");
    setConfigOpen(true);
    setGuideStep(0);
    if (orderedNodes[0]) setSelected(orderedNodes[0].id);
  };

  const defaultPrompt = template?.defaultPrompt ?? "Ask a test question to run through your workflow.";
  const examplePrompts = template?.examplePrompts;
  const sharePayload = createSharePayload(name.trim() || "Untitled agent", workspace.description, nodes, edges, instructions);

  return (
    <div className="builder-shell">
      <div className="builder-toolbar">
        <div className="agent-title">
          <button aria-label="Back to workspaces" title="Back to workspaces" onClick={() => { if (dirty) persistNow(name, nodes, edges, instructions); onBack(); }}>‹</button>
          <div className="agent-logo">⌁</div>
          <div className="agent-title-fields">
            <input
              className="agent-name-input"
              aria-label="Workspace name"
              value={name}
              onChange={(e) => { setName(e.target.value); setDirty(true); }}
              placeholder="Untitled agent"
            />
            <p>
              <span className="status-pill live"><i /> {workspace.category}</span>
              {" "}
              {savedAt ? `Saved ${formatRelativeTime(savedAt)}` : "New blank draft"}
            </p>
          </div>
        </div>
        <div className="toolbar-center">
          <button title="Zoom out" aria-label="Zoom out" onClick={() => setScale((s) => Math.max(0.55, s - 0.1))}>−</button>
          <span>{Math.round(scale * 100)}%</span>
          <button title="Zoom in" aria-label="Zoom in" onClick={() => setScale((s) => Math.min(1.15, s + 0.1))}>＋</button>
          <i />
          <button title="Auto-arrange nodes in connected order" aria-label="Auto-arrange nodes" disabled={nodes.length === 0} onClick={() => {
            const ordered = orderNodesByEdges(nodes, edges);
            const positions = new Map(ordered.map((n, i) => [n.id, { x: 42 + i * 218, y: 210 }]));
            setNodes((p) => p.map((n) => ({ ...n, ...(positions.get(n.id) ?? {}) })));
            setDirty(true);
          }}>⌗</button>
        </div>
        <div className="toolbar-actions">
          <button className="share" disabled={nodes.length === 0} title={nodes.length === 0 ? "Add at least one node before sharing" : "Share a view-only sandbox"} onClick={() => setShareOpen(true)}>Share</button>
          <button className="secondary" onClick={() => persistNow(name, nodes, edges, instructions)}>✓ Save</button>
          {running
            ? <button className="stop-agent" onClick={stop} aria-label="Stop agent execution"><span className="stop-orbit"><i /></span><span>Stop agent</span></button>
            : <button className="primary run-agent" disabled={nodes.length === 0} title={nodes.length === 0 ? "Add at least one node to run" : "Run simulated workflow"} onClick={() => run(defaultPrompt)}><span>▶</span> Run agent</button>}
        </div>
      </div>
      <div className={`builder-main ${!libraryOpen ? "library-closed" : ""} ${!configOpen ? "config-closed" : ""}`}>
        {libraryOpen && <NodeLibrary onAdd={addNode} onCollapse={() => setLibraryOpen(false)} />}
        <main className="canvas-column">
          <div className="mode-bar">
            <div>
              <button className={mode === "builder" ? "active" : ""} onClick={() => { setMode("builder"); setConfigOpen(true); }}>Builder</button>
              <button className={mode === "guided" ? "active" : ""} onClick={openGuided}>Guided <span>NEW</span></button>
            </div>
            <p><span>i</span> Map data in Setup · drag ports to reconnect · click a line to disconnect.</p>
            <div className="panel-openers">
              {!libraryOpen && <button onClick={() => setLibraryOpen(true)}>☰ Nodes</button>}
              {!configOpen && <button onClick={() => setConfigOpen(true)}>◧ {mode === "guided" ? "Guide" : "Inspector"}</button>}
            </div>
          </div>
          <WorkflowCanvas
            nodes={nodes}
            setNodes={editNodes}
            edges={edges}
            setEdges={editEdges}
            selected={selected}
            setSelected={(id) => { setSelected(id); if (mode === "builder") setConfigOpen(true); }}
            scale={scale}
            remove={removeNode}
            duplicate={duplicateNode}
            running={running}
          />
          <TestConsole
            running={running}
            logs={logs}
            run={run}
            reset={reset}
            answer={lastAnswer}
            agentName={name.trim() || "Untitled agent"}
            defaultPrompt={defaultPrompt}
            examplePrompts={examplePrompts}
            disabled={nodes.length === 0}
          />
        </main>
        {configOpen && (mode === "guided"
          ? <GuidedPanel workspaceName={name.trim() || "Untitled agent"} step={guideStep} setStep={setGuideStep} nodes={orderedNodes} select={setSelected} onClose={() => setConfigOpen(false)} run={() => run(defaultPrompt)} />
          : <ConfigPanel
              node={selectedNode}
              instructions={instructions}
              updateInstructions={(patch) => { setInstructions((prev) => ({ ...prev, ...patch })); setDirty(true); }}
              update={(patch) => { setNodes((p) => p.map((n) => n.id === selected ? { ...n, ...patch } : n)); setDirty(true); }}
              remove={() => removeNode(selected)}
              duplicate={() => duplicateNode(selected)}
              onClose={() => setConfigOpen(false)}
              previousTitle={selectedIndex > 0 ? orderedNodes[selectedIndex - 1]?.title : undefined}
              nextTitle={selectedIndex >= 0 ? orderedNodes[selectedIndex + 1]?.title : undefined}
              lastOutput={nodeOutputs[selected]}
            />)}
      </div>
      {shareOpen && <ShareModal payload={sharePayload} onClose={() => setShareOpen(false)} />}
    </div>
  );
}

function Learn({ go, onNewBlank }: { go: (page: string) => void; onNewBlank: () => void }) {
  return <div className="page-scroll standard-page"><div className="page-heading"><span className="eyebrow">YOUR LEARNING PATH</span><h1>Learn by building.</h1><p>Eight hands-on modules take you from your first workflow to a safe, tested prototype.</p></div><div className="module-grid">{modules.map((m, i) => <article className="module-card" key={m[0]}><span className="module-number">{m[0]}</span><div className="module-icon">{["⌁", "✦", "{ }", "⌘", "✓", "↗", "⌕", "⌾"][i]}</div><span className="status-pill locked">Ready</span><h3>{m[1]}</h3><p>{m[2]}</p><div className="module-progress"><i style={{ width: `${m[3]}%` }} /></div><button onClick={() => (i < 3 ? onNewBlank() : go(i === 6 ? "Observability" : "Permissions"))}>Start module →</button></article>)}</div></div>;
}

function TemplatesPage({ openTemplate }: { openTemplate: (template: StarterTemplate) => void }) {
  const [category, setCategory] = useState("All templates");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const filtered = STARTER_TEMPLATES.filter((template) => {
    const matchCategory = category === "All templates" || template.category === category;
    const matchQuery = !needle || [template.name, template.description, template.category, ...template.steps.map((s) => s[0])].some((v) => v.toLowerCase().includes(needle));
    return matchCategory && matchQuery;
  });

  return (
    <div className="page-scroll standard-page">
      <div className="page-heading row">
        <div>
          <span className="eyebrow">STARTER LIBRARY</span>
          <h1>Begin with a blueprint.</h1>
          <p>Each template creates a new saved workspace pre-wired with its own nodes, instructions, and test prompts.</p>
        </div>
        <label className="search page-search"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search templates" /></label>
      </div>
      <div className="filter-row">
        {TEMPLATE_CATEGORIES.map((item) => (
          <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div className="dataset-empty card-panel">No starter templates match "{query.trim()}".</div>
      ) : (
        <div className="template-grid">
          {filtered.map((template, index) => (
            <TemplateCard key={template.id} template={template} index={index} onBuild={() => openTemplate(template)} />
          ))}
        </div>
      )}
    </div>
  );
}

function Datasets({ onAddDataset }: { onAddDataset: (dataset: ApprovedDataset) => void }) {
  const [preview, setPreview] = useState<ApprovedDataset | null>(null);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? APPROVED_DATASETS.filter((d) =>
        [d.name, d.category, d.provenance, d.source, d.fields, d.scenario ?? ""].some((value) =>
          value.toLowerCase().includes(needle)
        )
      )
    : APPROVED_DATASETS;
  return (
    <div className="page-scroll standard-page">
      <div className="page-heading row">
        <div>
          <span className="eyebrow">APPROVED DATA LIBRARY</span>
          <h1>Explore safe datasets.</h1>
          <p>Realistic, fictional, synthetic, or public-domain records ready for learning.</p>
        </div>
        <label className="search page-search"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by topic, source, or field" /></label>
      </div>
      <div className="dataset-table">
        <div className="table-head"><span>DATASET</span><span>RECORDS</span><span>PROVENANCE</span><span>AVAILABLE FIELDS</span><span /></div>
        {filtered.length === 0 ? (
          <div className="dataset-empty">No approved datasets match "{query.trim()}".</div>
        ) : filtered.map((d, i) => (
          <div className="data-row" key={d.name}>
            <div>
              <span className={`dataset-icon ds-${i % 3}`}>▤</span>
              <span><b>{d.name}</b><small>{d.category}{d.scenario ? ` · ${d.scenario}` : " · Educational use"}</small></span>
            </div>
            <span><b>{d.records}</b></span>
            <span className="dataset-provenance"><b>{d.provenance}</b><small>{d.source}</small></span>
            <span>{d.fields}</span>
            <div>
              <button className="text-button" onClick={() => setPreview(d)}>Preview</button>
              <button className="secondary small" onClick={() => onAddDataset(d)}>+ Add to agent</button>
            </div>
          </div>
        ))}
      </div>
      {preview && (
        <div className="modal-backdrop" onClick={() => setPreview(null)}>
          <div className="dataset-modal" role="dialog" aria-modal="true" aria-label={preview.name} onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" aria-label="Close preview" onClick={() => setPreview(null)}>×</button>
            <span className="eyebrow">DATASET PREVIEW</span>
            <h2>{preview.name}</h2>
            <p className="dataset-meta-line"><b>{preview.provenance}</b> · Source: {preview.source}</p>
            {preview.scenario && <p className="dataset-meta-line"><b>Agent scenario:</b> {preview.scenario}</p>}
            <p>Available fields: {preview.fields}.</p>
            {preview.sampleNote && <p className="dataset-sample-note">{preview.sampleNote}</p>}
            <div className="sample-record">
              <span>SAMPLE RECORDS ({preview.samples.length})</span>
              <pre>{JSON.stringify(preview.samples, null, 2)}</pre>
            </div>
            <button className="primary" onClick={() => { const chosen = preview; setPreview(null); onAddDataset(chosen); }}>+ Add this dataset to agent</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Observability({ runs, onNewBlank }: { runs: SavedRun[]; onNewBlank: () => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(runs[0]?.id ?? null);
  const selectedRun = runs.find((r) => r.id === selectedId) ?? runs[0] ?? null;
  const avgSec = runs.length > 0 ? (runs.reduce((sum, r) => sum + r.durationMs, 0) / runs.length / 1000).toFixed(1) : "0.0";

  return (
    <div className="page-scroll standard-page">
      <div className="page-heading">
        <span className="eyebrow">OBSERVABILITY</span>
        <h1>See what your agent sees.</h1>
        <p>Inspect simulated runs, timings, and tool calls from your workspaces, node by node.</p>
      </div>
      <div className="stat-grid">
        <div><span>Total runs</span><b>{runs.length}</b><small>Saved locally</small></div>
        <div><span>Successful</span><b>{runs.length}</b><small className="green">{runs.length ? "100% simulated" : "No runs yet"}</small></div>
        <div><span>Failed</span><b>0</b><small>Safe mode</small></div>
        <div><span>Avg. duration</span><b>{avgSec}s</b><small>Simulated trace</small></div>
      </div>
      {runs.length === 0 ? (
        <div className="card-panel empty-state-panel">
          <h3>No simulated runs yet</h3>
          <p>Open a workspace in Agent Builder, add at least one node (or use a starter template), and click Run to record an execution trace here.</p>
          <button className="primary" onClick={onNewBlank}>Open blank builder →</button>
        </div>
      ) : (
        <div className="observe-grid">
          <section className="runs-panel">
            <h3>Recent executions</h3>
            {runs.map((run) => (
              <button key={run.id} className={selectedRun?.id === run.id ? "selected" : ""} onClick={() => setSelectedId(run.id)}>
                <span className="run-state success">✓</span>
                <span><b>{run.workspaceName}</b><small>{formatRelativeTime(run.timestamp)} · {(run.durationMs / 1000).toFixed(1)}s</small></span>
                <em>Success</em>
              </button>
            ))}
          </section>
          {selectedRun && (
            <section className="trace-panel">
              <div className="trace-head">
                <div>
                  <span className="run-state success">✓</span>
                  <div><b>{selectedRun.workspaceName}</b><small>“{selectedRun.prompt.slice(0, 72)}{selectedRun.prompt.length > 72 ? "…" : ""}” · Simulated</small></div>
                </div>
              </div>
              {selectedRun.steps.map((step, i) => (
                <div className="trace-step success" key={`${step.title}-${i}`}>
                  <span>✓</span>
                  <div><b>{i + 1}. {step.title}</b><p>{step.note}</p></div>
                  <time>{step.time}</time>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function Permissions({ workspaces, go }: { workspaces: SavedWorkspace[]; go: (page: string) => void }) {
  const [approval, setApproval] = useState(true);
  const [tools, setTools] = useState({ dataset: true, search: false, notify: false });
  const connectedDatasets = Array.from(
    new Map(
      workspaces
        .flatMap((w) => w.nodes)
        .map((node) => APPROVED_DATASETS.find((d) => node.subtitle.includes(d.name) || node.title === d.name))
        .filter((d): d is ApprovedDataset => Boolean(d))
        .map((d) => [d.name, d] as const)
    ).values()
  );

  return (
    <div className="page-scroll standard-page">
      <div className="page-heading">
        <span className="eyebrow">SAFETY CENTER</span>
        <h1>Give access with intention.</h1>
        <p>Use the least access your agent needs, and require a person for consequential actions.</p>
      </div>
      <div className="safety-banner">
        <span>⌾</span>
        <div>
          <b>Your workspace uses safe classroom defaults</b>
          <p>Datasets are read-only, email and calendar tools create drafts only, and code execution has no network or filesystem access.</p>
        </div>
        <span className="status-pill complete">✓ Protected</span>
      </div>
      <div className="permissions-grid">
        <section className="permission-card">
          <div className="permission-title"><span className="perm-icon">▤</span><div><h3>Data access</h3><p>Approved datasets used in your workspaces</p></div></div>
          {connectedDatasets.length === 0 ? (
            <p className="perm-empty">No datasets connected yet. Add a Dataset or Dataset Query node in Agent Builder.</p>
          ) : (
            connectedDatasets.map((dataset) => (
              <div className="permission-row" key={dataset.name}>
                <div><b>{dataset.name}</b><small>Read-only · {dataset.fieldCount} fields · {dataset.provenance}</small></div>
                <span className="access-pill">READ</span>
              </div>
            ))
          )}
          <button className="add-permission" onClick={() => go("Datasets")}>+ Add approved dataset</button>
        </section>
        <section className="permission-card">
          <div className="permission-title"><span className="perm-icon cyan">⌘</span><div><h3>Tools &amp; actions</h3><p>What can the agent do?</p></div></div>
          {([["dataset", "Search approved datasets", "Find matching records"], ["search", "Restricted web search", "Only teacher-approved or simulated sources"], ["notify", "Send notification", "Simulated only — no real message"]] as const).map(([key, title, desc]) => (
            <div className="toggle-row" key={key}>
              <div><b>{title}</b><small>{desc}</small></div>
              <button aria-label={`Toggle ${title}`} className={tools[key] ? "toggle on" : "toggle"} onClick={() => setTools((t) => ({ ...t, [key]: !t[key] }))}><i /></button>
            </div>
          ))}
        </section>
        <section className="permission-card wide">
          <div className="permission-title"><span className="perm-icon orange">✓</span><div><h3>Human approval</h3><p>Pause before sensitive or consequential actions.</p></div><button aria-label="Toggle approval" className={approval ? "toggle on" : "toggle"} onClick={() => setApproval(!approval)}><i /></button></div>
          <div className="approval-rule"><span>IF</span><p><b>The agent tries to send, publish, or change information</b><small>Teacher or student approval is required before the workflow can continue.</small></p><span>THEN</span><b>Pause &amp; ask</b></div>
        </section>
      </div>
    </div>
  );
}

function WorkflowDashboard({
  userSpace,
  open,
  createBlank,
  browseTemplates,
  onDelete,
}: {
  userSpace: UserSpace;
  open: (workspace: SavedWorkspace) => void;
  createBlank: () => void;
  browseTemplates: () => void;
  onDelete: (id: string) => void;
}) {
  const { workspaces, recentRuns } = userSpace;
  const totalNodes = workspaces.reduce((sum, w) => sum + w.nodes.length, 0);

  return (
    <div className="page-scroll standard-page workflow-dashboard">
      <div className="page-heading row">
        <div>
          <span className="eyebrow">MY WORKSPACES · {userSpace.id}</span>
          <h1>Choose what to build.</h1>
          <p>Every workspace you create or open from a template is saved independently under your Builder ID.</p>
        </div>
        <button className="primary large" onClick={createBlank}>＋ New blank agent</button>
      </div>
      <div className="workflow-summary">
        <div><b>{workspaces.length}</b><span>Saved {workspaces.length === 1 ? "workspace" : "workspaces"}</span></div>
        <div><b>{totalNodes}</b><span>Nodes added</span></div>
        <div><b>{recentRuns.length}</b><span>Simulated {recentRuns.length === 1 ? "run" : "runs"}</span></div>
        <div><b className="summary-id">{userSpace.id}</b><span>Builder ID</span></div>
      </div>
      <div className="workflow-grid">
        {workspaces.map((workspace) => {
          const i1 = workspace.nodes[0]?.icon ?? "＋";
          const i2 = workspace.nodes[Math.floor(workspace.nodes.length / 2)]?.icon ?? "◇";
          const i3 = workspace.nodes[workspace.nodes.length - 1]?.icon ?? "□";
          return (
            <div className="workflow-tile" key={workspace.id}>
              <button type="button" className="workflow-tile-main" onClick={() => open(workspace)}>
                <div className={`workflow-preview preview-${workspace.color}`}>
                  <div className="workflow-mini-flow">
                    <span>{i1}</span>
                    {workspace.nodes.length > 1 && <><i /><span>{i2}</span></>}
                    {workspace.nodes.length > 2 && <><i /><span>{i3}</span></>}
                  </div>
                  <span className="status-pill live"><i /> {workspace.nodes.length === 0 ? "Blank" : "Saved"}</span>
                </div>
                <div className="workflow-tile-body">
                  <span className="tag">{workspace.category}</span>
                  <h3>{workspace.name}</h3>
                  <p>{workspace.description}</p>
                  <div>
                    <span>{workspace.nodes.length} {workspace.nodes.length === 1 ? "node" : "nodes"}</span>
                    <span>Edited {formatRelativeTime(workspace.updatedAt)}</span>
                    <b>Open →</b>
                  </div>
                </div>
              </button>
              <button
                type="button"
                className="tile-delete"
                aria-label={`Delete ${workspace.name}`}
                title="Delete workspace"
                onClick={() => onDelete(workspace.id)}
              >
                ×
              </button>
            </div>
          );
        })}
        <button className="new-workflow-tile" onClick={createBlank}>
          <span>＋</span>
          <h3>Start a blank agent</h3>
          <p>Open an empty Agent Builder canvas and save your progress automatically.</p>
        </button>
        <button className="new-workflow-tile" onClick={browseTemplates}>
          <span>▦</span>
          <h3>Start from a template</h3>
          <p>Launch a new workspace pre-wired with its own specific nodes.</p>
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [sandbox, setSandbox] = useState(() => readSandboxLocation());
  const [userSpace, setUserSpace] = useState<UserSpace | null>(() => {
    const activeId = getActiveBuilderId();
    return activeId ? loadUserSpace(activeId) : null;
  });
  const [page, setPage] = useState<string>("Landing");
  const [activeWorkspace, setActiveWorkspace] = useState<{ workspace: SavedWorkspace; isPersisted: boolean } | null>(null);
  const [idModalOpen, setIdModalOpen] = useState(false);

  useEffect(() => {
    const sync = () => setSandbox(readSandboxLocation());
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  useEffect(() => {
    if (sandbox === "invalid") document.title = "Agent Lab · Invalid sandbox";
    else if (sandbox) document.title = `Agent Lab · Test ${sandbox.name}`;
    else if (page === "Landing") document.title = "Agent Lab · Visual AI Agent Studio";
    else if (page === "Agent Builder" && activeWorkspace) document.title = `Agent Lab · ${activeWorkspace.workspace.name}`;
    else document.title = `Agent Lab · ${page}`;
  }, [page, sandbox, activeWorkspace]);

  const handleStartNewUser = () => {
    const fresh = createUserSpace();
    setUserSpace(fresh);
    setActiveWorkspace(null);
    setIdModalOpen(false);
    setPage("Dashboard");
  };

  const handleContinueUser = () => {
    if (userSpace) {
      setPage("Dashboard");
    } else {
      handleStartNewUser();
    }
  };

  const handleResumeUserId = (rawId: string): string | null => {
    const normalized = normalizeBuilderId(rawId);
    if (!isValidBuilderId(normalized)) {
      return "Enter a valid Builder ID like AL-7K4M-9P2Q.";
    }
    const found = loadUserSpace(normalized);
    if (!found) {
      return `No workspace found for ${normalized} on this browser. Workspaces are saved locally where they were created.`;
    }
    setActiveBuilderId(normalized);
    setUserSpace(found);
    setActiveWorkspace(null);
    setIdModalOpen(false);
    setPage("Dashboard");
    return null;
  };

  const updateSpace = useCallback((updater: (prev: UserSpace) => UserSpace) => {
    setUserSpace((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveUserSpace(next);
      return next;
    });
  }, []);

  const openBlankBuilder = () => {
    const space = userSpace ?? createUserSpace();
    if (!userSpace) setUserSpace(space);
    const blank = createBlankWorkspace(space.workspaces);
    setActiveWorkspace({ workspace: blank, isPersisted: false });
    setPage("Agent Builder");
  };

  const openSavedWorkspace = (workspace: SavedWorkspace) => {
    setActiveWorkspace({ workspace, isPersisted: true });
    setPage("Agent Builder");
  };

  const openTemplate = (template: StarterTemplate) => {
    const space = userSpace ?? createUserSpace();
    const created = createWorkspaceFromTemplate(template, space.workspaces);
    const next: UserSpace = { ...space, workspaces: [created, ...space.workspaces] };
    saveUserSpace(next);
    setUserSpace(next);
    setActiveWorkspace({ workspace: created, isPersisted: true });
    setPage("Agent Builder");
  };

  const openWithDataset = (dataset: ApprovedDataset) => {
    const space = userSpace ?? createUserSpace();
    const now = new Date().toISOString();
    const created: SavedWorkspace = {
      id: generateWorkspaceId(),
      name: nextUniqueName(dataset.scenario || `${dataset.name} Agent`, space.workspaces),
      description: `Uses ${dataset.name} (${dataset.provenance.toLowerCase()}).`,
      category: dataset.category,
      color: "cyan",
      nodes: [
        { id: 1, title: "Dataset Query", subtitle: dataset.name, icon: "▤", color: "amber", x: 80, y: 200 },
      ],
      edges: [],
      instructions: { ...DEFAULT_INSTRUCTIONS },
      createdAt: now,
      updatedAt: now,
      runs: 0,
    };
    const next: UserSpace = { ...space, workspaces: [created, ...space.workspaces] };
    saveUserSpace(next);
    setUserSpace(next);
    setActiveWorkspace({ workspace: created, isPersisted: true });
    setPage("Agent Builder");
  };

  const handleSaveWorkspace = useCallback((updated: SavedWorkspace) => {
    updateSpace((prev) => {
      const existing = prev.workspaces.find((w) => w.id === updated.id);
      const merged: SavedWorkspace = {
        ...updated,
        runs: Math.max(existing?.runs ?? 0, updated.runs),
      };
      return {
        ...prev,
        workspaces: [merged, ...prev.workspaces.filter((w) => w.id !== updated.id)],
      };
    });
    setActiveWorkspace((prev) => (prev && prev.workspace.id === updated.id ? { workspace: updated, isPersisted: true } : prev));
  }, [updateSpace]);

  const handleDeleteWorkspace = (workspaceId: string) => {
    updateSpace((prev) => ({
      ...prev,
      workspaces: prev.workspaces.filter((w) => w.id !== workspaceId),
    }));
    setActiveWorkspace((prev) => (prev && prev.workspace.id === workspaceId ? null : prev));
  };

  const handleRecordRun = useCallback((run: SavedRun) => {
    updateSpace((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((w) => (w.id === run.workspaceId ? { ...w, runs: w.runs + 1 } : w)),
      recentRuns: [run, ...prev.recentRuns].slice(0, 25),
    }));
  }, [updateSpace]);

  if (sandbox === "invalid") return <InvalidSandbox />;
  if (sandbox) return <SandboxView payload={sandbox} />;

  if (page === "Landing" || !userSpace) {
    return (
      <LandingPage
        existingId={userSpace?.id ?? null}
        existingCount={userSpace?.workspaces.length ?? 0}
        onContinue={handleContinueUser}
        onStartNew={handleStartNewUser}
        onResumeId={handleResumeUserId}
        datasetCount={APPROVED_DATASETS.length}
        toolCount={AGENT_TOOLS.length}
        templateCount={STARTER_TEMPLATES.length}
      />
    );
  }

  if (page === "Agent Builder" && activeWorkspace) {
    return (
      <Builder
        key={activeWorkspace.workspace.id}
        workspace={activeWorkspace.workspace}
        isPersisted={activeWorkspace.isPersisted}
        onSave={handleSaveWorkspace}
        onRecordRun={handleRecordRun}
        onBack={() => setPage(userSpace.workspaces.length > 0 ? "My Agents" : "Dashboard")}
      />
    );
  }

  let content: ReactNode;
  if (page === "Learn") content = <Learn go={setPage} onNewBlank={openBlankBuilder} />;
  else if (page === "Starter Templates") content = <TemplatesPage openTemplate={openTemplate} />;
  else if (page === "Datasets") content = <Datasets onAddDataset={openWithDataset} />;
  else if (page === "Observability") content = <Observability runs={userSpace.recentRuns} onNewBlank={openBlankBuilder} />;
  else if (page === "Permissions") content = <Permissions workspaces={userSpace.workspaces} go={setPage} />;
  else if (page === "My Agents") {
    content = (
      <WorkflowDashboard
        userSpace={userSpace}
        open={openSavedWorkspace}
        createBlank={openBlankBuilder}
        browseTemplates={() => setPage("Starter Templates")}
        onDelete={handleDeleteWorkspace}
      />
    );
  } else {
    content = (
      <Home
        userSpace={userSpace}
        go={setPage}
        onNewBlank={openBlankBuilder}
        onOpenWorkspace={openSavedWorkspace}
        onOpenTemplate={openTemplate}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        setPage={setPage}
        onOpenBlankBuilder={openBlankBuilder}
        builderId={userSpace.id}
        workspaceCount={userSpace.workspaces.length}
        onOpenIdModal={() => setIdModalOpen(true)}
      />
      <main className="app-main">
        <Topbar page={page} builderId={userSpace.id} onOpenIdModal={() => setIdModalOpen(true)} />
        {content}
      </main>
      {idModalOpen && (
        <BuilderIdModal
          builderId={userSpace.id}
          workspaceCount={userSpace.workspaces.length}
          onClose={() => setIdModalOpen(false)}
          onStartNew={handleStartNewUser}
          onResumeId={handleResumeUserId}
          onGoLanding={() => setPage("Landing")}
        />
      )}
    </div>
  );
}
