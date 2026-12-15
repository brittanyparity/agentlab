import { useEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type PointerEvent, type ReactNode, type SetStateAction } from "react";

type NodeStatus = "idle" | "running" | "success" | "failed";
type FlowNode = {
  id: number;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  x: number;
  y: number;
  status: NodeStatus;
};

type AgentProject = {
  id: string;
  name: string;
  description: string;
  category: string;
  nodes: number;
  updated: string;
  color: string;
  starterNodes: FlowNode[];
};

const COLORS: Record<string, string> = {
  violet: "#8b5cf6",
  blue: "#5b8cff",
  pink: "#e879f9",
  cyan: "#22d3ee",
  amber: "#f59e0b",
  green: "#34d399",
  orange: "#fb923c",
};

const library = [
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
    items: [
      ["Calculator", "Solves number problems", "＋"],
      ["Text Summarizer", "Turns long text into key points", "≋"],
    ],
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

const initialNodes: FlowNode[] = [
  { id: 1, title: "User Message", subtitle: "When chat message received", icon: "↗", color: "violet", x: 42, y: 210, status: "idle" },
  { id: 2, title: "Agent Instructions", subtitle: "Community Navigator", icon: "≡", color: "blue", x: 260, y: 210, status: "idle" },
  { id: 3, title: "Intent Classifier", subtitle: "5 resource categories", icon: "⑂", color: "blue", x: 478, y: 210, status: "idle" },
  { id: 4, title: "Community Resources", subtitle: "Approved dataset · 24 rows", icon: "▤", color: "amber", x: 696, y: 210, status: "idle" },
  { id: 5, title: "Filter Results", subtitle: "Match resource category", icon: "▽", color: "amber", x: 914, y: 210, status: "idle" },
  { id: 6, title: "Generate Response", subtitle: "Friendly + sources", icon: "✦", color: "green", x: 1132, y: 210, status: "idle" },
  { id: 7, title: "Chat Output", subtitle: "Show response", icon: "□", color: "green", x: 1350, y: 210, status: "idle" },
];

const templates = [
  ["Research Assistant", "Search approved sources and turn findings into a cited summary.", "6 nodes", "Research"],
  ["Homework Study Assistant", "Explain concepts and create low-stakes practice questions.", "7 nodes", "Education"],
  ["Career Exploration Agent", "Match interests to career paths using an approved dataset.", "8 nodes", "Careers"],
  ["Environmental Data Assistant", "Compare sustainability records and explain patterns.", "7 nodes", "Science"],
  ["Misinformation Awareness", "Flag claims that need checking and communicate uncertainty.", "9 nodes", "AI literacy"],
  ["Accessibility Assistant", "Transform approved text into clear, structured formats.", "6 nodes", "Accessibility"],
];

const templateSteps: [string, string, string, string][][] = [
  [["Research Question", "Capture the topic to investigate", "↗", "violet"], ["Research Instructions", "Use approved sources and cite evidence", "≡", "blue"], ["Source Search", "Search the approved research index", "⌕", "cyan"], ["Research Library", "Public-domain science and history sources", "▤", "amber"], ["Source Validator", "Check relevance and source details", "✓", "orange"], ["Cited Summary", "Synthesize findings with references", "✦", "green"]],
  [["Student Question", "Capture the concept or assignment", "↗", "violet"], ["Tutor Instructions", "Explain without completing graded work", "≡", "blue"], ["Topic Classifier", "Identify subject and difficulty", "⑂", "blue"], ["Study Skills Library", "Approved lessons and examples", "▤", "amber"], ["Explanation Builder", "Create a step-by-step explanation", "✦", "green"], ["Practice Questions", "Generate a low-stakes knowledge check", "?", "pink"], ["Chat Output", "Show the lesson and practice", "□", "green"]],
  [["Interest Survey", "Collect interests and favorite subjects", "↗", "violet"], ["Career Coach Instructions", "Offer exploratory, non-prescriptive guidance", "≡", "blue"], ["Interest Classifier", "Group interests and strengths", "⑂", "blue"], ["Future Careers Explorer", "Approved career pathways dataset", "▤", "amber"], ["Skills Matcher", "Compare interests with example skills", "⌘", "cyan"], ["Pathway Comparison", "Compare education options", "▽", "orange"], ["Human Review", "Review recommendations for fairness", "✓", "pink"], ["Career Recommendations", "Display several possible pathways", "□", "green"]],
  [["Data Question", "Choose a sustainability measure", "↗", "violet"], ["Analyst Instructions", "Explain trends without overstating results", "≡", "blue"], ["Sustainability Dataset", "Monthly environmental indicators", "▤", "amber"], ["Data Filter", "Select dates and measurements", "▽", "orange"], ["Calculator", "Calculate averages and differences", "+", "cyan"], ["Pattern Summary", "Explain visible trends and limitations", "✦", "green"], ["Chart Output", "Display comparison and sources", "▥", "green"]],
  [["Claim Input", "Capture a claim for examination", "↗", "violet"], ["Literacy Instructions", "Communicate uncertainty clearly", "≡", "blue"], ["Claim Classifier", "Identify checkable statements", "⑂", "blue"], ["Reference Search", "Search approved reference material", "⌕", "cyan"], ["Evidence Dataset", "AI literacy and source examples", "▤", "amber"], ["Source Comparison", "Compare wording and evidence", "⌘", "orange"], ["Uncertainty Check", "Avoid definitive truth judgments", "?", "pink"], ["Safety Review", "Check tone and limitations", "✓", "pink"], ["Evidence Summary", "Show what needs verification", "□", "green"]],
  [["Text Input", "Receive approved text to transform", "↗", "violet"], ["Accessibility Instructions", "Preserve meaning and important details", "≡", "blue"], ["Reading Analyzer", "Estimate structure and complexity", "⑂", "blue"], ["Plain Language Tool", "Simplify sentences and vocabulary", "✦", "cyan"], ["Format Builder", "Create headings and concise lists", "≡", "orange"], ["Accessible Output", "Display structured alternatives", "□", "green"]],
];

const makeWorkflowNodes = (steps: [string, string, string, string][]) => steps.map(([title, subtitle, icon, color], index) => ({
  id: index + 1, title, subtitle, icon, color, x: 42 + index * 218, y: 210, status: "idle" as NodeStatus,
}));

const modules = [
  ["01", "Agent Architecture", "Understand how instructions, models, tools, and outputs work together.", 100],
  ["02", "Tool Calling", "Learn when and why an agent should use a specialized tool.", 72],
  ["03", "APIs", "Explore requests, responses, endpoints, and JSON with safe examples.", 35],
  ["04", "Integrations", "Connect approved datasets and services with limited access.", 0],
  ["05", "Testing", "Find edge cases and improve your agent's reliability.", 0],
  ["06", "Deployment", "Move a tested prototype into a simulated classroom.", 0],
  ["07", "Observability", "Read execution traces and diagnose failed nodes.", 0],
  ["08", "Permissions", "Use least privilege, consent, and human approval.", 0],
];

const datasets = [
  ["Community Resource Directory", "24", "Fictional", "Organization, category, service, area, contact", "Community"],
  ["Future Careers Explorer", "86", "Public-domain compilation", "Title, skills, pathway, industry, salary range", "Careers"],
  ["Study Skills Library", "42", "Agent Lab original", "Topic, strategy, example, age range", "Education"],
  ["City Sustainability Snapshot", "120", "Synthetic educational data", "Month, energy, water, recycling, AQI", "Environment"],
  ["Monthly Budget Scenarios", "30", "Fictional", "Income, expense, category, savings goal", "Finance"],
  ["Responsible AI Glossary", "64", "Agent Lab original", "Term, definition, example, risk", "AI literacy"],
];

const datasetSamples: Record<string, Record<string, string | number>[]> = {
  "Community Resource Directory": [
    { organization: "Northside Tech Connect", category: "Technology access", service: "Free coding workshops for ages 13–18", area: "North District", contact: "Fictional example only" },
    { organization: "Harbor Learning Hub", category: "Tutoring", service: "Drop-in math and science tutoring", area: "Harbor District", contact: "Fictional example only" },
  ],
  "Future Careers Explorer": [
    { title: "Environmental Data Technician", skills: "Data analysis, observation, communication", pathway: "Certificate or associate degree", industry: "Sustainability", salary_range: "Illustrative: $42k–$61k" },
    { title: "UX Accessibility Specialist", skills: "Research, inclusive design, testing", pathway: "Portfolio plus degree or certificate", industry: "Technology", salary_range: "Illustrative: $58k–$84k" },
  ],
  "Study Skills Library": [
    { topic: "Retrieval practice", strategy: "Recall key ideas without looking at notes", example: "Write three facts after closing the textbook", age_range: "13–18" },
    { topic: "Spaced review", strategy: "Review material over several short sessions", example: "Practice on Monday, Wednesday, and Saturday", age_range: "13–18" },
  ],
  "City Sustainability Snapshot": [
    { month: "April", energy_kwh: 18420, water_gallons: 95200, recycling_rate: "48%", aqi: 37 },
    { month: "May", energy_kwh: 17680, water_gallons: 98800, recycling_rate: "51%", aqi: 42 },
  ],
  "Monthly Budget Scenarios": [
    { scenario: "First summer job", income: 640, expense: 390, category: "Transportation and savings", savings_goal: 150 },
    { scenario: "School club event", income: 900, expense: 725, category: "Supplies and venue", savings_goal: 100 },
  ],
  "Responsible AI Glossary": [
    { term: "Hallucination", definition: "A confident-sounding output that is unsupported or incorrect", example: "Inventing a source that does not exist", risk: "Misinformation" },
    { term: "Least privilege", definition: "Giving a system only the access needed for its task", example: "Read-only access to one approved dataset", risk: "Excessive data access" },
  ],
};

const nav = [
  ["Dashboard", "⌂"],
  ["Learn", "◫"],
  ["My Agents", "◇"],
  ["Agent Builder", "⌘"],
  ["Starter Templates", "▦"],
  ["Datasets", "▤"],
  ["Testing Lab", "⌁"],
];

function AppIcon({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`app-icon ${className}`}>{children}</span>;
}

function Sidebar({ page, setPage }: { page: string; setPage: (page: string) => void }) {
  return (
    <aside className="main-sidebar">
      <button className="brand" onClick={() => setPage("Dashboard")}>
        <span className="brand-mark"><span>✦</span></span>
        <span>Agent <b>Lab</b></span>
      </button>
      <div className="workspace-chip">
        <span className="avatar mini">AS</span>
        <span><b>Alex's Workspace</b><small>Student account</small></span>
        <span>⌄</span>
      </div>
      <nav>
        {nav.slice(0, 6).filter(([label]) => label !== "Learn").map(([label, icon]) => (
          <button key={label} className={page === label ? "nav-item active" : "nav-item"} onClick={() => setPage(label)}>
            <AppIcon>{icon}</AppIcon>{label}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className="nav-item" onClick={() => setPage("Observability")}><AppIcon>⌁</AppIcon>Observability</button>
        <button className="nav-item" onClick={() => setPage("Permissions")}><AppIcon>⌾</AppIcon>Safety & permissions</button>
        <div className="streak">
          <span>⚡</span>
          <div><b>4 day build streak</b><small>Keep experimenting!</small></div>
        </div>
        <div className="user-row"><span className="avatar">AS</span><span><b>Alex Smith</b><small>Level 4 · Builder</small></span><button>•••</button></div>
      </div>
    </aside>
  );
}

function Topbar({ page }: { page: string }) {
  return (
    <header className="topbar">
      <div>
        <span className="crumb">Agent Lab</span><span className="crumb-sep">/</span><b>{page}</b>
      </div>
      <div className="top-actions">
        <span className="sync"><i /> All changes saved</span>
        <button className="icon-button" title="Help">?</button>
        <button className="icon-button notification" title="Notifications">♧<i /></button>
      </div>
    </header>
  );
}

function Home({ go, openTemplate }: { go: (page: string) => void; openTemplate: (index: number) => void }) {
  return (
    <div className="page-scroll">
      <section className="welcome">
        <div>
          <span className="eyebrow">WELCOME BACK, ALEX</span>
          <h1>Build something <em>intelligent.</em></h1>
          <p>Continue an active project or turn a new idea into a working agent.</p>
          <button className="primary large" onClick={() => go("Agent Builder")}>✦ Build an Agent <span>→</span></button>
        </div>
      </section>
      <section className="content-section">
        <div className="section-head"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2>Your active agent</h2></div><button className="text-button" onClick={() => go("My Agents")}>View all agents →</button></div>
        <div className="active-project">
          <div className="project-icon">⌁</div>
          <div className="project-copy"><div><span className="status-pill live"><i /> Prototype</span><span className="muted">Edited 18 minutes ago</span></div><h3>Community Resource Navigator</h3><p>Helps people find tutoring, food assistance, career workshops, and technology programs.</p><div className="mini-flow"><span>User message</span><b>→</b><span>Classify</span><b>→</b><span>Search data</span><b>→</b><span>Respond</span></div></div>
          <button className="secondary" onClick={() => go("Agent Builder")}>Open builder →</button>
        </div>
      </section>
      <div className="home-grid single">
        <section className="card-panel">
          <div className="section-head compact"><div><span className="eyebrow">THIS WEEK</span><h2>Builder milestones</h2></div></div>
          <div className="metric-row"><div><b>12</b><small>Nodes connected</small></div><div><b>7</b><small>Successful runs</small></div><div><b>2</b><small>Skills earned</small></div></div>
          <div className="tip"><span>✦</span><p><b>Next milestone</b><br />Inspect a failed execution trace in Observability.</p><button onClick={() => go("Observability")}>Go</button></div>
        </section>
      </div>
      <section className="content-section">
        <div className="section-head"><div><span className="eyebrow">START WITH A PROVEN PATTERN</span><h2>Popular templates</h2></div><button className="text-button" onClick={() => go("Starter Templates")}>Browse all →</button></div>
        <div className="template-grid mini">
          {templates.slice(0, 3).map((t, i) => <TemplateCard key={t[0]} data={t} index={i} onBuild={() => openTemplate(i)} />)}
        </div>
      </section>
    </div>
  );
}

function TemplateCard({ data, index, onBuild }: { data: string[]; index: number; onBuild: () => void }) {
  return (
    <article className="template-card" role="button" tabIndex={0} onClick={onBuild} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onBuild(); }}>
      <div className={`template-visual visual-${index % 3}`}>
        <span className="floating-node n1">↗</span><span className="line-dot" /><span className="floating-node n2">{index === 1 ? "＋" : "▤"}</span><span className="floating-node n3">✦</span>
      </div>
      <div className="template-body"><span className="tag">{data[3]}</span><h3>{data[0]}</h3><p>{data[1]}</p><div className="template-foot"><span>{data[2]}</span><button onClick={(event) => { event.stopPropagation(); onBuild(); }}>Build this agent →</button></div></div>
    </article>
  );
}

const projects: AgentProject[] = [
  { id: "community", name: "Community Resource Navigator", description: "Helps people find tutoring, food assistance, career workshops, and technology programs.", category: "Community", nodes: 7, updated: "18 minutes ago", color: "violet", starterNodes: initialNodes },
  { id: "study", name: "Homework Study Assistant", description: "Explains science concepts and creates practice questions from approved learning materials.", category: "Education", nodes: 7, updated: "Yesterday", color: "cyan", starterNodes: makeWorkflowNodes(templateSteps[1]) },
  { id: "career", name: "Career Exploration Agent", description: "Matches student interests to career paths and educational options.", category: "Careers", nodes: 8, updated: "3 days ago", color: "green", starterNodes: makeWorkflowNodes(templateSteps[2]) },
];

const templateProjects: AgentProject[] = templates.map((template, index) => ({
  id: `template-${template[0].toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  name: template[0],
  description: template[1],
  category: template[3],
  nodes: templateSteps[index].length,
  updated: "Just opened",
  color: ["violet", "cyan", "green", "cyan", "orange", "violet"][index],
  starterNodes: makeWorkflowNodes(templateSteps[index]),
}));

const guidedSteps = [
  { title: "Start with the user's message", text: "Every workflow needs a starting point. This trigger captures the question and passes it into your agent.", task: "Select the User Message node and notice its output connector.", node: 0, concept: "Triggers" },
  { title: "Give your agent a purpose", text: "Instructions define the agent's role, objective, boundaries, and communication style.", task: "Review the role and objective in the Setup tab.", node: 1, concept: "Instructions" },
  { title: "Understand the request", text: "The classifier sorts the message into a resource category so the next steps know what to search.", task: "Inspect the sample classification in the Output tab.", node: 2, concept: "Reasoning" },
  { title: "Connect approved knowledge", text: "This read-only dataset gives the agent reliable, fictional community information without open web access.", task: "Confirm that the dataset permission is read-only.", node: 3, concept: "Data" },
  { title: "Keep only useful results", text: "Filtering removes records that do not match the user's request. This makes the final answer focused.", task: "Follow the connection from the dataset into Filter Results.", node: 4, concept: "Logic" },
  { title: "Create and display the answer", text: "The final nodes turn matching records into a friendly response and safely display it to the user.", task: "Run the example question and watch each connection light up.", node: 5, concept: "Output" },
];

function NodeLibrary({ onAdd, onCollapse }: { onAdd: (title: string, subtitle: string, icon: string, color: string) => void; onCollapse: () => void }) {
  const [search, setSearch] = useState("");
  return (
    <aside className="node-library">
      <div className="panel-title"><div><h3>Node library</h3><p>Drag or click to add</p></div><button title="Collapse node library" aria-label="Collapse node library" onClick={onCollapse}>‹</button></div>
      <label className="search"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search nodes..." /><kbd>⌘K</kbd></label>
      <div className="node-list">
        {library.map((group) => {
          const items = group.items.filter((x) => x[0].toLowerCase().includes(search.toLowerCase()));
          if (!items.length) return null;
          return <div className="library-group" key={group.category}>
            <p><i style={{ background: COLORS[group.color] }} />{group.category}<span>⌃</span></p>
            {items.map(([title, description, icon]) => <button key={title} draggable onDragEnd={() => onAdd(title, description, icon, group.color)} onClick={() => onAdd(title, description, icon, group.color)} title={description}>
              <AppIcon><span style={{ color: COLORS[group.color] }}>{icon}</span></AppIcon>
              <span><b>{title}</b><small>{description}</small></span><span className="drag-dots">⠿</span>
            </button>)}
          </div>;
        })}
      </div>
    </aside>
  );
}

function WorkflowCanvas({ nodes, setNodes, selected, setSelected, scale, remove, duplicate, running }: {
  nodes: FlowNode[]; setNodes: Dispatch<SetStateAction<FlowNode[]>>; selected: number; setSelected: (id: number) => void; scale: number; remove: (id: number) => void; duplicate: (id: number) => void; running: boolean;
}) {
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const [menuNode, setMenuNode] = useState<number | null>(null);
  const onPointerMove = (e: PointerEvent) => {
    if (!drag.current) return;
    const d = drag.current;
    const rect = e.currentTarget.getBoundingClientRect();
    setNodes((prev) => prev.map((n) => n.id === d.id ? { ...n, x: (e.clientX - rect.left) / scale - d.dx, y: (e.clientY - rect.top) / scale - d.dy } : n));
  };
  return (
    <div className="canvas-viewport" onPointerDown={() => setMenuNode(null)} onPointerMove={onPointerMove} onPointerUp={() => drag.current = null} onPointerLeave={() => drag.current = null}>
      <div className="canvas-world" style={{ transform: `scale(${scale})` }}>
        <svg className="connections" width="1600" height="700">
          {nodes.slice(0, -1).map((node, i) => {
            const next = nodes[i + 1];
            const active = running && (node.status === "success" || node.status === "running");
            return <g key={`${node.id}-${next.id}`} className={active ? "edge active" : "edge"}>
              <path d={`M ${node.x + 178} ${node.y + 53} C ${node.x + 196} ${node.y + 53}, ${next.x - 18} ${next.y + 53}, ${next.x} ${next.y + 53}`} />
              {active && <circle r="3"><animateMotion dur=".8s" repeatCount="indefinite" path={`M ${node.x + 178} ${node.y + 53} C ${node.x + 196} ${node.y + 53}, ${next.x - 18} ${next.y + 53}, ${next.x} ${next.y + 53}`} /></circle>}
            </g>;
          })}
        </svg>
        {nodes.map((node) => <div key={node.id} className={`flow-node ${selected === node.id ? "selected" : ""} ${node.status}`} style={{ left: node.x, top: node.y, "--node-color": COLORS[node.color] } as CSSProperties}
          onPointerDown={(e) => { setSelected(node.id); drag.current = { id: node.id, dx: e.nativeEvent.offsetX, dy: e.nativeEvent.offsetY }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}>
          <span className="port input" /><span className="port output" />
          <div className="node-icon">{node.status === "running" ? <span className="spinner" /> : node.status === "success" ? "✓" : node.icon}</div>
          <div><b>{node.title}</b><small>{node.subtitle}</small></div><button className="node-menu" aria-label={`Actions for ${node.title}`} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setSelected(node.id); setMenuNode(menuNode === node.id ? null : node.id); }}>•••</button>
          {menuNode === node.id && <div className="node-context-menu" onPointerDown={(e) => e.stopPropagation()}>
            <button onClick={() => { duplicate(node.id); setMenuNode(null); }}>⧉ Duplicate</button>
            <button className="danger" onClick={() => { remove(node.id); setMenuNode(null); }}>⌫ Delete node</button>
          </div>}
          {node.status === "running" && <span className="run-label">RUNNING</span>}
        </div>)}
      </div>
    </div>
  );
}

function ConfigPanel({ node, update, remove, duplicate, onClose }: { node?: FlowNode; update: (patch: Partial<FlowNode>) => void; remove: () => void; duplicate: () => void; onClose: () => void }) {
  const [tab, setTab] = useState("Setup");
  if (!node) return <aside className="config-panel empty"><button className="empty-panel-close" aria-label="Close configuration panel" onClick={onClose}>×</button><span>◇</span><h3>Select a node</h3><p>Choose a node on the canvas to inspect and configure it.</p></aside>;
  return (
    <aside className="config-panel">
      <div className="config-head"><div className="config-icon" style={{ background: `${COLORS[node.color]}22`, color: COLORS[node.color] }}>{node.icon}</div><div><h3>{node.title}</h3><p>{node.subtitle}</p></div><button aria-label="Close configuration panel" title="Close panel" onClick={onClose}>×</button></div>
      <div className="config-tabs">{["Setup", "Explain", "Output"].map((x) => <button className={tab === x ? "active" : ""} onClick={() => setTab(x)} key={x}>{x}</button>)}</div>
      <div className="config-body">
        {tab === "Explain" ? <div className="explain-box"><span>✦</span><h4>Why this node matters</h4><p>This step gives the agent a clear purpose and boundaries. Strong instructions make its behavior more reliable and easier to test.</p></div> : tab === "Output" ? <div className="output-preview"><span>LAST SIMULATED OUTPUT</span><pre>{`{\n  "intent": "technology_access",\n  "confidence": 0.94,\n  "records": 2\n}`}</pre></div> : <>
          <label className="field"><span>Node name</span><input value={node.title} onChange={(e) => update({ title: e.target.value })} /></label>
          {node.title.includes("Instructions") ? <>
            <label className="field"><span>Agent role</span><input defaultValue="Community resource guide" /></label>
            <label className="field"><span>Objective</span><textarea defaultValue="Help students and families find free, approved community services that match their needs." /></label>
            <label className="field"><span>Response style</span><select defaultValue="Friendly and clear"><option>Friendly and clear</option><option>Concise</option><option>Step-by-step</option></select></label>
          </> : node.title.includes("Dataset") || node.title.includes("Resources") ? <>
            <label className="field"><span>Approved dataset</span><select><option>Community Resource Directory</option><option>Study Skills Library</option></select></label>
            <div className="data-access"><span>DATA ACCESS</span><p><b>Read-only</b><small>4 of 5 fields allowed</small></p><button>Review fields</button></div>
          </> : <>
            <label className="field"><span>Description</span><textarea value={node.subtitle} onChange={(e) => update({ subtitle: e.target.value })} /></label>
            <label className="field"><span>When this runs</span><select><option>After the previous step</option><option>Only when a condition matches</option></select></label>
          </>}
          <div className="learning-tip"><span>i</span><p><b>Builder tip</b><br />Clear names make execution traces much easier to understand.</p></div>
        </>}
      </div>
      <div className="config-actions"><button onClick={duplicate}>⧉ Duplicate</button><button className="danger" onClick={remove}>⌫ Delete</button></div>
    </aside>
  );
}

function GuidedPanel({ step, setStep, nodes, select, onClose, run }: { step: number; setStep: (step: number) => void; nodes: FlowNode[]; select: (id: number) => void; onClose: () => void; run: () => void }) {
  const item = guidedSteps[step];
  const last = step === guidedSteps.length - 1;
  const move = (next: number) => {
    setStep(next);
    const target = nodes[guidedSteps[next].node];
    if (target) select(target.id);
  };
  return <aside className="guided-panel">
    <div className="guided-head"><div><span>GUIDED MODE</span><h3>Build your first resource agent</h3></div><button aria-label="Exit guided mode" title="Exit guided mode" onClick={onClose}>×</button></div>
    <div className="guided-progress"><div><i style={{ width: `${((step + 1) / guidedSteps.length) * 100}%` }} /></div><span>Step {step + 1} of {guidedSteps.length}</span></div>
    <div className="guided-body">
      <span className="guided-concept">{item.concept}</span>
      <div className="guided-illustration"><span>{nodes[item.node]?.icon || "✦"}</span><i /><span className="small">→</span></div>
      <h2>{item.title}</h2>
      <p>{item.text}</p>
      <div className="guided-task"><span>✓</span><div><b>YOUR TASK</b><p>{item.task}</p></div></div>
      <button className="focus-node" onClick={() => nodes[item.node] && select(nodes[item.node].id)}>◎ Focus {nodes[item.node]?.title || "node"} on canvas</button>
      {last && <button className="primary guided-run" onClick={run}>▶ Run guided test</button>}
      <div className="guided-why"><b>Why this matters</b><p>{step < 2 ? "Clear inputs and instructions make an agent predictable and testable." : "Each step should have one understandable job. That makes errors easier to find."}</p></div>
    </div>
    <div className="guided-actions"><button disabled={step === 0} onClick={() => move(step - 1)}>← Back</button><button className="primary" disabled={last} onClick={() => move(step + 1)}>{last ? "Lesson complete" : "Next step →"}</button></div>
  </aside>;
}

function TestConsole({ running, logs, run, reset }: { running: boolean; logs: { title: string; text: string; time: string }[]; run: (message: string) => void; reset: () => void }) {
  const [message, setMessage] = useState("Where can I find free technology classes?");
  const [open, setOpen] = useState(true);
  return (
    <section className={`test-console ${open ? "" : "collapsed"}`}>
      <header onClick={() => setOpen(!open)}><div><span className="console-mark">⌁</span><b>Testing console</b><span className={running ? "status-pill running" : "status-pill ready"}><i />{running ? "Running workflow" : "Ready to test"}</span></div><div><button onClick={(e) => { e.stopPropagation(); reset(); }}>↻ Reset</button><button>{open ? "⌄" : "⌃"}</button></div></header>
      {open && <div className="console-content">
        <div className="chat-test">
          <div className="example-row"><span>EXAMPLE TESTS</span>{["Technology classes", "Food assistance", "Career workshops"].map((x) => <button key={x} onClick={() => setMessage(x === "Technology classes" ? "Where can I find free technology classes?" : `Can you help me find ${x.toLowerCase()}?`)}>{x}</button>)}</div>
          <div className="prompt-box"><textarea value={message} onChange={(e) => setMessage(e.target.value)} /><button disabled={running} onClick={() => run(message)}>{running ? <span className="spinner" /> : "▶"} Run</button></div>
          {logs.length > 0 && <div className="agent-answer"><div className="agent-dot">✦</div><div><span>COMMUNITY NAVIGATOR · SIMULATED</span><p>I found <b>two free technology programs</b> in the approved directory:</p><p><b>1. Byte Back Community Lab</b> — Beginner computer and internet skills, Tuesdays at 4 PM.<br /><b>2. Northside Tech Connect</b> — Free coding workshops for ages 13–18, Saturdays.</p><small>Source: Fictional Community Resource Directory · Always confirm details with the organization.</small></div></div>}
        </div>
        <div className="execution-log"><div className="log-head"><span>EXECUTION TRACE</span><b>{logs.length ? "7 steps · 2.4s" : "No run yet"}</b></div>
          {logs.length ? logs.map((log, i) => <div className="log-row" key={log.title}><span className="log-check">✓</span><div><b>{log.title}</b><small>{log.text}</small></div><time>{log.time}</time>{i === logs.length - 1 && <span className="final-tag">OUTPUT</span>}</div>) : <div className="empty-log">Run a test to inspect each step.</div>}
        </div>
      </div>}
    </section>
  );
}

function Builder({ project, onBack }: { project: AgentProject; onBack: () => void }) {
  const [nodes, setNodes] = useState<FlowNode[]>(() => {
    try { return JSON.parse(localStorage.getItem(`agent-lab-flow-${project.id}`) || "null") || project.starterNodes.map((n) => ({ ...n })); } catch { return project.starterNodes.map((n) => ({ ...n })); }
  });
  const [selected, setSelected] = useState(2);
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<{ title: string; text: string; time: string }[]>([]);
  const [scale, setScale] = useState(.82);
  const [libraryOpen, setLibraryOpen] = useState(true);
  const [configOpen, setConfigOpen] = useState(true);
  const [mode, setMode] = useState<"builder" | "guided">("builder");
  const [guideStep, setGuideStep] = useState(0);
  const executionTimers = useRef<number[]>([]);
  const selectedNode = nodes.find((n) => n.id === selected);
  const addNode = (title: string, subtitle: string, icon: string, color: string) => {
    const id = Math.max(0, ...nodes.map((n) => n.id)) + 1;
    setNodes((prev) => [...prev, { id, title, subtitle, icon, color, x: 400 + prev.length * 20, y: 380, status: "idle" }]);
    setSelected(id);
  };
  const removeNode = (id: number) => {
    setNodes((p) => p.filter((n) => n.id !== id));
    if (selected === id) setSelected(0);
  };
  const duplicateNode = (id: number) => {
    const source = nodes.find((n) => n.id === id);
    if (!source) return;
    const newId = Math.max(0, ...nodes.map((n) => n.id)) + 1;
    setNodes((p) => [...p, { ...source, id: newId, title: `${source.title} copy`, x: source.x + 28, y: source.y + 135, status: "idle" }]);
    setSelected(newId);
  };
  const run = (message: string) => {
    if (!message.trim() || running) return;
    executionTimers.current.forEach(window.clearTimeout);
    executionTimers.current = [];
    setRunning(true); setLogs([]); setNodes((p) => p.map((n) => ({ ...n, status: "idle" })));
    const notes = ["Message received", "Role and safety rules loaded", "Intent: technology access", "2 matching resources found", "Restricted fields removed", "Friendly answer generated", "Response displayed"];
    nodes.forEach((node, i) => {
      executionTimers.current.push(window.setTimeout(() => setNodes((p) => p.map((n) => n.id === node.id ? { ...n, status: "running" } : n)), i * 420));
      executionTimers.current.push(window.setTimeout(() => {
        setNodes((p) => p.map((n) => n.id === node.id ? { ...n, status: "success" } : n));
        setLogs((p) => [...p, { title: node.title, text: notes[i] || "Step completed", time: `${Math.round(80 + i * 55)}ms` }]);
        if (i === nodes.length - 1) {
          setRunning(false);
          executionTimers.current = [];
        }
      }, i * 420 + 360));
    });
  };
  const stop = () => {
    executionTimers.current.forEach(window.clearTimeout);
    executionTimers.current = [];
    setRunning(false);
    setNodes((p) => p.map((n) => n.status === "running" ? { ...n, status: "idle" } : n));
  };
  useEffect(() => () => executionTimers.current.forEach(window.clearTimeout), []);
  const save = () => { localStorage.setItem(`agent-lab-flow-${project.id}`, JSON.stringify(nodes.map((n) => ({ ...n, status: "idle" })))); };
  const openGuided = () => {
    setMode("guided"); setConfigOpen(true); setGuideStep(0);
    if (nodes[0]) setSelected(nodes[0].id);
  };
  return (
    <div className="builder-shell">
      <div className="builder-toolbar">
        <div className="agent-title"><button aria-label="Back to workflows" title="Back to workflows" onClick={() => { save(); onBack(); }}>‹</button><div className="agent-logo">⌁</div><div><h2>{project.name} <span>⌄</span></h2><p><span className="status-pill live"><i /> Prototype</span> Last saved just now</p></div></div>
        <div className="toolbar-center"><button title="Undo">↶</button><button title="Redo">↷</button><i /><button onClick={() => setScale((s) => Math.max(.55, s - .1))}>−</button><span>{Math.round(scale * 100)}%</span><button onClick={() => setScale((s) => Math.min(1.15, s + .1))}>＋</button><button title="Auto-arrange" onClick={() => setNodes((p) => p.map((n, i) => ({ ...n, x: 42 + i * 218, y: 210 })))}>⌗</button></div>
        <div className="toolbar-actions"><button className="share">Share</button><button className="secondary" onClick={save}>✓ Save</button>{running
          ? <button className="stop-agent" onClick={stop} aria-label="Stop agent execution"><span className="stop-orbit"><i /></span><span>Stop agent</span></button>
          : <button className="primary run-agent" onClick={() => run("Where can I find free technology classes?")}><span>▶</span> Run agent</button>}</div>
      </div>
      <div className={`builder-main ${!libraryOpen ? "library-closed" : ""} ${!configOpen ? "config-closed" : ""}`}>
        {libraryOpen && <NodeLibrary onAdd={addNode} onCollapse={() => setLibraryOpen(false)} />}
        <main className="canvas-column">
          <div className="mode-bar"><div><button className={mode === "builder" ? "active" : ""} onClick={() => { setMode("builder"); setConfigOpen(true); }}>Builder</button><button className={mode === "guided" ? "active" : ""} onClick={openGuided}>Guided <span>NEW</span></button></div><p><span>i</span> This prototype uses simulated AI and approved fictional data.</p><div className="panel-openers">{!libraryOpen && <button onClick={() => setLibraryOpen(true)}>☰ Nodes</button>}{!configOpen && <button onClick={() => setConfigOpen(true)}>◧ {mode === "guided" ? "Guide" : "Inspector"}</button>}<button>Canvas map ◲</button></div></div>
          <WorkflowCanvas nodes={nodes} setNodes={setNodes} selected={selected} setSelected={(id) => { setSelected(id); if (mode === "builder") setConfigOpen(true); }} scale={scale} remove={removeNode} duplicate={duplicateNode} running={running} />
          <TestConsole running={running} logs={logs} run={run} reset={() => { setLogs([]); setNodes((p) => p.map((n) => ({ ...n, status: "idle" }))); }} />
        </main>
        {configOpen && (mode === "guided"
          ? <GuidedPanel step={guideStep} setStep={setGuideStep} nodes={nodes} select={setSelected} onClose={() => setConfigOpen(false)} run={() => run("Where can I find free technology classes?")} />
          : <ConfigPanel node={selectedNode} update={(patch) => setNodes((p) => p.map((n) => n.id === selected ? { ...n, ...patch } : n))} remove={() => removeNode(selected)} duplicate={() => duplicateNode(selected)} onClose={() => setConfigOpen(false)} />)}
      </div>
    </div>
  );
}

function Learn({ go }: { go: (page: string) => void }) {
  return <div className="page-scroll standard-page"><div className="page-heading"><span className="eyebrow">YOUR LEARNING PATH</span><h1>Learn by building.</h1><p>Eight hands-on modules take you from your first workflow to a safe, tested prototype.</p></div><div className="module-grid">{modules.map((m, i) => <article className="module-card" key={m[0]}><span className="module-number">{m[0]}</span><div className="module-icon">{["⌁", "✦", "{ }", "⌘", "✓", "↗", "⌕", "⌾"][i]}</div><span className={+m[3] === 100 ? "status-pill complete" : +m[3] ? "status-pill progress" : "status-pill locked"}>{+m[3] === 100 ? "✓ Complete" : +m[3] ? "In progress" : "Not started"}</span><h3>{m[1]}</h3><p>{m[2]}</p><div className="module-progress"><i style={{ width: `${m[3]}%` }} /></div><button onClick={() => go(i < 3 ? "Agent Builder" : i === 6 ? "Observability" : "Permissions")}>{+m[3] ? "Continue module" : "Start module"} →</button></article>)}</div></div>;
}

function TemplatesPage({ openTemplate }: { openTemplate: (index: number) => void }) {
  return <div className="page-scroll standard-page"><div className="page-heading row"><div><span className="eyebrow">STARTER LIBRARY</span><h1>Begin with a blueprint.</h1><p>Every template uses approved data and includes a guided testing challenge.</p></div><label className="search page-search"><span>⌕</span><input placeholder="Search templates" /></label></div><div className="filter-row"><button className="active">All templates</button>{["Research", "Education", "Community", "Science", "AI literacy"].map((x) => <button key={x}>{x}</button>)}</div><div className="template-grid">{templates.map((t, i) => <TemplateCard key={t[0]} data={t} index={i} onBuild={() => openTemplate(i)} />)}</div></div>;
}

function Datasets({ go }: { go: (page: string) => void }) {
  const [preview, setPreview] = useState<string[] | null>(null);
  return <div className="page-scroll standard-page"><div className="page-heading row"><div><span className="eyebrow">APPROVED DATA LIBRARY</span><h1>Explore safe datasets.</h1><p>Realistic, fictional or public-domain records ready for learning.</p></div><label className="search page-search"><span>⌕</span><input placeholder="Search by topic or field" /></label></div><div className="dataset-table"><div className="table-head"><span>DATASET</span><span>RECORDS</span><span>PROVENANCE</span><span>AVAILABLE FIELDS</span><span /></div>{datasets.map((d, i) => <div className="data-row" key={d[0]}><div><span className={`dataset-icon ds-${i % 3}`}>▤</span><span><b>{d[0]}</b><small>{d[4]} · Educational use</small></span></div><span><b>{d[1]}</b></span><span>{d[2]}</span><span>{d[3]}</span><div><button className="text-button" onClick={() => setPreview(d)}>Preview</button><button className="secondary small" onClick={() => go("Agent Builder")}>+ Add to agent</button></div></div>)}</div>{preview && <div className="modal-backdrop" onClick={() => setPreview(null)}><div className="dataset-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setPreview(null)}>×</button><span className="eyebrow">DATASET PREVIEW</span><h2>{preview[0]}</h2><p>{preview[2]} · Educational use. Available fields: {preview[3]}.</p><div className="sample-record"><span>SAMPLE RECORDS</span><pre>{JSON.stringify(datasetSamples[preview[0]], null, 2)}</pre></div><button className="primary" onClick={() => go("Agent Builder")}>+ Add this dataset to agent</button></div></div>}</div>;
}

function Observability() {
  const [run, setRun] = useState("failed");
  const steps = run === "failed" ? [["User Message", "success", "Input accepted"], ["Intent Classifier", "success", "Intent: food_assistance"], ["Community Resources", "failed", "Dataset field 'eligibility' was unavailable"], ["Generate Response", "waiting", "Skipped because an earlier step failed"]] : [["User Message", "success", "Input accepted"], ["Intent Classifier", "success", "Intent: technology_access"], ["Community Resources", "success", "2 records returned"], ["Generate Response", "success", "Answer generated safely"]];
  return <div className="page-scroll standard-page"><div className="page-heading"><span className="eyebrow">OBSERVABILITY</span><h1>See what your agent sees.</h1><p>Inspect simulated runs, timings, tool calls, and errors node by node.</p></div><div className="stat-grid"><div><span>Total runs</span><b>28</b><small>↑ 8 this week</small></div><div><span>Successful</span><b>24</b><small className="green">85.7% success</small></div><div><span>Failed</span><b>4</b><small className="orange">Needs review</small></div><div><span>Avg. response</span><b>2.4s</b><small>Within target</small></div></div><div className="observe-grid"><section className="runs-panel"><h3>Recent executions</h3><button className={run === "success" ? "selected" : ""} onClick={() => setRun("success")}><span className="run-state success">✓</span><span><b>Technology classes</b><small>Today, 10:42 AM · 2.4s</small></span><em>Success</em></button><button className={run === "failed" ? "selected" : ""} onClick={() => setRun("failed")}><span className="run-state fail">!</span><span><b>Food assistance nearby</b><small>Yesterday, 3:16 PM · 0.8s</small></span><em className="failed">Failed</em></button><button><span className="run-state success">✓</span><span><b>Weekend career workshop</b><small>Monday, 1:09 PM · 1.9s</small></span><em>Success</em></button></section><section className="trace-panel"><div className="trace-head"><div><span className={run === "failed" ? "run-state fail" : "run-state success"}>{run === "failed" ? "!" : "✓"}</span><span><b>{run === "failed" ? "Failed execution" : "Successful execution"}</b><small>SIM-RUN-0028 · Simulated</small></span></div><button>Export trace</button></div>{steps.map((s, i) => <div className={`trace-step ${s[1]}`} key={s[0]}><span>{s[1] === "success" ? "✓" : s[1] === "failed" ? "!" : "○"}</span><div><b>{i + 1}. {s[0]}</b><p>{s[2]}</p>{s[1] === "failed" && <div className="error-box"><b>How to fix it</b><p>Open the Dataset node and allow the eligibility field, or remove it from the filter rule.</p></div>}</div><time>{s[1] === "waiting" ? "Skipped" : `${120 + i * 160}ms`}</time></div>)}</section></div></div>;
}

function Permissions() {
  const [approval, setApproval] = useState(true);
  const [tools, setTools] = useState({ dataset: true, search: false, notify: false });
  return <div className="page-scroll standard-page"><div className="page-heading"><span className="eyebrow">SAFETY CENTER</span><h1>Give access with intention.</h1><p>Use the least access your agent needs, and require a person for consequential actions.</p></div><div className="safety-banner"><span>⌾</span><div><b>Your agent has a safe permission setup</b><p>It can read one approved dataset. It cannot write data, browse the open web, or send messages.</p></div><span className="status-pill complete">✓ Protected</span></div><div className="permissions-grid"><section className="permission-card"><div className="permission-title"><span className="perm-icon">▤</span><div><h3>Data access</h3><p>What information can the agent read?</p></div></div><div className="permission-row"><div><b>Community Resource Directory</b><small>Read-only · 4 fields · Fictional data</small></div><span className="access-pill">READ</span></div><button className="add-permission">+ Add approved dataset</button></section><section className="permission-card"><div className="permission-title"><span className="perm-icon cyan">⌘</span><div><h3>Tools & actions</h3><p>What can the agent do?</p></div></div>{[["dataset", "Search approved datasets", "Find matching records"], ["search", "Restricted web search", "Only teacher-approved sources"], ["notify", "Send notification", "Simulated only — no real message"]].map(([key, title, desc]) => <div className="toggle-row" key={key}><div><b>{title}</b><small>{desc}</small></div><button aria-label={`Toggle ${title}`} className={tools[key as keyof typeof tools] ? "toggle on" : "toggle"} onClick={() => setTools((t) => ({ ...t, [key]: !t[key as keyof typeof t] }))}><i /></button></div>)}</section><section className="permission-card wide"><div className="permission-title"><span className="perm-icon orange">✓</span><div><h3>Human approval</h3><p>Pause before sensitive or consequential actions.</p></div><button aria-label="Toggle approval" className={approval ? "toggle on" : "toggle"} onClick={() => setApproval(!approval)}><i /></button></div><div className="approval-rule"><span>IF</span><p><b>The agent tries to send, publish, or change information</b><small>Teacher or student approval is required before the workflow can continue.</small></p><span>THEN</span><b>Pause & ask</b></div></section></div></div>;
}

function WorkflowDashboard({ open, create }: { open: (project: AgentProject) => void; create: () => void }) {
  return <div className="page-scroll standard-page workflow-dashboard">
    <div className="page-heading row">
      <div><span className="eyebrow">MY WORKFLOWS</span><h1>Choose what to build.</h1><p>Open a workflow to keep editing its nodes, settings, tests, and permissions.</p></div>
      <button className="primary large" onClick={create}>＋ New workflow</button>
    </div>
    <div className="workflow-summary"><div><b>3</b><span>Active workflows</span></div><div><b>21</b><span>Nodes connected</span></div><div><b>42</b><span>Simulated runs</span></div><div><b>1</b><span>Ready for review</span></div></div>
    <div className="workflow-grid">
      {projects.map((project, i) => <button className="workflow-tile" key={project.id} onClick={() => open(project)}>
        <div className={`workflow-preview preview-${project.color}`}>
          <div className="workflow-mini-flow"><span>↗</span><i /><span>{i === 0 ? "▤" : i === 1 ? "✦" : "⑂"}</span><i /><span>□</span></div>
          <span className="status-pill live"><i /> Prototype</span>
          <span className="tile-menu">•••</span>
        </div>
        <div className="workflow-tile-body"><span className="tag">{project.category}</span><h3>{project.name}</h3><p>{project.description}</p><div><span>{project.nodes} nodes</span><span>Edited {project.updated}</span><b>Open workspace →</b></div></div>
      </button>)}
      <button className="new-workflow-tile" onClick={create}><span>＋</span><h3>Start a new workflow</h3><p>Build from a template or begin with a blank canvas.</p></button>
    </div>
    <section className="dashboard-learning-tip"><span>✦</span><div><b>Not sure where to continue?</b><p>Open a workflow and switch to Guided mode for a step-by-step tour of its architecture.</p></div><button onClick={() => open(projects[0])}>Continue guided build →</button></section>
  </div>;
}

function SimplePage({ title, label, children, action, go }: { title: string; label: string; children: string; action: string; go: (p: string) => void }) {
  return <div className="page-scroll standard-page"><div className="page-heading"><span className="eyebrow">{label}</span><h1>{title}</h1><p>{children}</p><button className="primary large" onClick={() => go(action === "Open testing console" ? "Agent Builder" : "Starter Templates")}>{action} →</button></div><div className="empty-feature"><span>⌁</span><h2>Your Community Resource Navigator is ready</h2><p>Continue building, testing, and documenting what you learn.</p><div><span>Architecture configured</span><span>7 nodes connected</span><span>28 simulated tests</span></div></div></div>;
}

export default function App() {
  const [page, setPage] = useState("Agent Builder");
  const [activeProject, setActiveProject] = useState(projects[0]);
  const fullBuilder = page === "Agent Builder";
  const openProject = (project: AgentProject) => { setActiveProject(project); setPage("Agent Builder"); };
  const openTemplate = (index: number) => openProject(templateProjects[index]);
  useEffect(() => { document.title = `Agent Lab · ${page}`; }, [page]);
  const content = useMemo(() => {
    if (page === "Dashboard") return <Home go={setPage} openTemplate={openTemplate} />;
    if (page === "Learn") return <Learn go={setPage} />;
    if (page === "Starter Templates") return <TemplatesPage openTemplate={openTemplate} />;
    if (page === "Datasets") return <Datasets go={setPage} />;
    if (page === "Observability") return <Observability />;
    if (page === "Permissions") return <Permissions />;
    if (page === "Testing Lab") return <SimplePage title="Test with purpose." label="TESTING LAB" action="Open testing console" go={setPage}>Compare expected and actual behavior, check edge cases, and record improvements.</SimplePage>;
    if (page === "My Agents") return <WorkflowDashboard open={openProject} create={() => setPage("Starter Templates")} />;
    return <Home go={setPage} openTemplate={openTemplate} />;
  }, [page]);
  if (fullBuilder) return <Builder key={activeProject.id} project={activeProject} onBack={() => setPage("My Agents")} />;
  return <div className="app-shell"><Sidebar page={page} setPage={setPage} /><main className="app-main"><Topbar page={page} />{content}</main></div>;
}
