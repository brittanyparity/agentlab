import { useMemo, useState } from "react";
import { TestConsole, useWorkflowRun, WorkflowCanvas } from "./builderTools";
import { payloadToEdges, payloadToNodes, sandboxHref, type SharePayload } from "./share";
import { DEFAULT_INSTRUCTIONS } from "./workspace";

export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-9999px";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(field);
      return copied;
    } catch {
      return false;
    }
  }
}

export function ShareModal({ payload, onClose }: { payload: SharePayload; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const link = useMemo(() => sandboxHref(payload), [payload]);

  const copyLink = async () => {
    const ok = await copyText(link);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="modal-backdrop share-backdrop" onClick={onClose}>
      <div className="share-modal" role="dialog" aria-labelledby="share-title" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close share dialog">×</button>
        <span className="eyebrow">SHARE WORKSPACE</span>
        <h2 id="share-title">Invite classmates to test this agent</h2>
        <p>Send a view-only sandbox. Testers can run the workflow and read the testing console, but they cannot edit nodes.</p>

        <div className="share-option selected" aria-current="true">
          <div>
            <span className="share-option-label">Sandbox link</span>
            <b>View only</b>
            <small>Includes the workspace nodes and the testing console. Testers can run the agent and leave feedback for you.</small>
          </div>
          <span className="access-pill">VIEW</span>
        </div>

        <div className="share-option disabled" aria-disabled="true">
          <div>
            <span className="share-option-label">Public link</span>
            <b>Deploy for anyone</b>
            <small>A public, shareable agent link will be added in a later build.</small>
          </div>
          <span className="coming-pill">Coming later</span>
        </div>

        <label className="share-link-field">
          <span>Sandbox URL</span>
          <div>
            <input readOnly value={link} onFocus={(event) => event.currentTarget.select()} />
            <button className="primary" onClick={copyLink}>{copied ? "Copied" : "Copy link"}</button>
          </div>
        </label>

        <div className="share-actions">
          <button className="secondary" onClick={() => window.open(link, "_blank", "noopener,noreferrer")}>Open preview</button>
          <p>Anyone with the link can test this snapshot of your nodes. Edits you make later need a new link.</p>
        </div>
      </div>
    </div>
  );
}

function FeedbackPanel({
  agentName,
  lastMessage,
  completed,
  nodeCount,
}: {
  agentName: string;
  lastMessage: string;
  completed: boolean;
  nodeCount: number;
}) {
  const [tester, setTester] = useState("");
  const [worked, setWorked] = useState("");
  const [improve, setImprove] = useState("");
  const [rating, setRating] = useState("Mostly");
  const [copied, setCopied] = useState(false);

  const summary = `Agent Lab tester feedback
Agent: ${agentName}
Tester: ${tester.trim() || "Anonymous classmate"}
Nodes tested: ${nodeCount}
Completed a run: ${completed ? "Yes" : "Not yet"}
Prompt used: ${lastMessage || "None yet"}
Did it answer the question?: ${rating}

What worked:
${worked.trim() || "(not filled in)"}

What to improve:
${improve.trim() || "(not filled in)"}
`;

  const copyFeedback = async () => {
    const ok = await copyText(summary);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <aside className="feedback-panel">
      <div className="guided-head">
        <div>
          <span>CLASSMATE FEEDBACK</span>
          <h3>Tell the builder what you found</h3>
        </div>
      </div>
      <div className="guided-body">
        <p>Run at least one test, then copy your notes so you can send them back to your classmate.</p>
        <div className={`feedback-status ${completed ? "ready" : ""}`}>
          <span>{completed ? "✓" : "○"}</span>
          <div>
            <b>{completed ? "Test complete" : "Waiting for a run"}</b>
            <small>{completed ? "Results are in the testing console." : "Use the console to run the agent first."}</small>
          </div>
        </div>
        <label className="field"><span>Your label or Builder ID (optional)</span><input value={tester} onChange={(event) => setTester(event.target.value)} placeholder="Leave blank to stay anonymous" /></label>
        <label className="field">
          <span>Did the agent answer the question?</span>
          <select value={rating} onChange={(event) => setRating(event.target.value)}>
            <option>Yes</option>
            <option>Mostly</option>
            <option>Partly</option>
            <option>No</option>
          </select>
        </label>
        <label className="field"><span>What worked</span><textarea value={worked} onChange={(event) => setWorked(event.target.value)} placeholder="The answer was clear and cited a source." /></label>
        <label className="field"><span>What to improve</span><textarea value={improve} onChange={(event) => setImprove(event.target.value)} placeholder="It should ask a follow-up before recommending a program." /></label>
      </div>
      <div className="config-actions">
        <button className="primary" onClick={copyFeedback}>{copied ? "Feedback copied" : "Copy feedback"}</button>
      </div>
    </aside>
  );
}

export function SandboxView({ payload }: { payload: SharePayload }) {
  const [nodes, setNodes] = useState(() => payloadToNodes(payload));
  const [edges, setEdges] = useState(() => payloadToEdges(payload));
  const [selected, setSelected] = useState(nodes[0]?.id ?? 0);
  const [scale, setScale] = useState(0.82);
  const { running, logs, lastMessage, lastAnswer, run, stop, reset } = useWorkflowRun(nodes, setNodes, payload.name, edges, undefined, payload.instructions ?? DEFAULT_INSTRUCTIONS);

  return (
    <div className="builder-shell sandbox-shell">
      <div className="builder-toolbar">
        <div className="agent-title">
          <div className="agent-logo">⌁</div>
          <div>
            <h2>{payload.name}</h2>
            <p><span className="status-pill locked">View only</span> Shared sandbox · {nodes.length} nodes</p>
          </div>
        </div>
        <div className="toolbar-center">
          <button onClick={() => setScale((value) => Math.max(0.55, value - 0.1))} aria-label="Zoom out">−</button>
          <span>{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale((value) => Math.min(1.15, value + 0.1))} aria-label="Zoom in">＋</button>
        </div>
        <div className="toolbar-actions">
          {running
            ? <button className="stop-agent" onClick={stop} aria-label="Stop agent execution"><span className="stop-orbit"><i /></span><span>Stop agent</span></button>
            : <button className="primary run-agent" disabled={nodes.length === 0} onClick={() => run("Run a sample test on this agent workflow.")}><span>▶</span> Run agent</button>}
        </div>
      </div>
      <div className="sandbox-banner">
        <span>⌾</span>
        <p>This is a view-only sandbox. You can run tests and inspect the console. You cannot add, delete, or rearrange nodes.</p>
      </div>
      <div className="builder-main sandbox-main">
        <main className="canvas-column sandbox-canvas">
          <WorkflowCanvas
            nodes={nodes}
            setNodes={setNodes}
            edges={edges}
            setEdges={setEdges}
            selected={selected}
            setSelected={setSelected}
            scale={scale}
            remove={() => undefined}
            duplicate={() => undefined}
            running={running}
            readOnly
          />
          <TestConsole running={running} logs={logs} run={run} reset={reset} answer={lastAnswer} agentName={payload.name} />
        </main>
        <FeedbackPanel agentName={payload.name} lastMessage={lastMessage} completed={Boolean(lastAnswer)} nodeCount={nodes.length} />
      </div>
    </div>
  );
}

export function InvalidSandbox() {
  return (
    <div className="invalid-sandbox">
      <span>⌁</span>
      <h1>This sandbox link is not valid</h1>
      <p>Ask your classmate for a new view-only link from Share in Agent Lab.</p>
      <a className="primary" href="/">Back to Agent Lab</a>
    </div>
  );
}
