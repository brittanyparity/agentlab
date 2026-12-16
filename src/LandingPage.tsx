import { useState, type FormEvent } from "react";

type LandingPageProps = {
  existingId: string | null;
  existingCount: number;
  onContinue: () => void;
  onStartNew: () => void;
  onResumeId: (rawId: string) => string | null;
  datasetCount: number;
  toolCount: number;
  templateCount: number;
};

export function LandingPage({
  existingId,
  existingCount,
  onContinue,
  onStartNew,
  onResumeId,
  datasetCount,
  toolCount,
  templateCount,
}: LandingPageProps) {
  const [showResume, setShowResume] = useState(false);
  const [idInput, setIdInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const message = onResumeId(idInput);
    if (message) {
      setError(message);
    } else {
      setError(null);
      setIdInput("");
      setShowResume(false);
    }
  };

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="brand landing-brand">
            <span className="brand-mark"><span>✦</span></span>
            <span>Agent <b>Lab</b></span>
          </div>
          <nav className="landing-links" aria-label="Platform sections">
            <a href="#how-it-works">How it works</a>
            <a href="#included">What's included</a>
            <a href="#privacy">Privacy</a>
          </nav>
          <div className="landing-nav-actions">
            <button type="button" className="text-button" onClick={() => { setShowResume((prev) => !prev); setError(null); }}>
              Resume with ID
            </button>
            <button type="button" className="primary" onClick={existingId ? onContinue : onStartNew}>
              {existingId ? "Open workspace" : "Start building"}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-container landing-hero-grid">
            <div className="landing-hero-copy">
              <span className="eyebrow">CLASSROOM AI AGENT STUDIO</span>
              <h1>Design, test, and understand <em>AI agents.</em></h1>
              <p className="landing-lead">
                Agent Lab is a visual workspace where students build AI agent workflows step by step—using approved datasets, classroom-safe tools, and simulated testing, with no account required.
              </p>

              <div className="landing-cta-row">
                {existingId ? (
                  <>
                    <button type="button" className="primary large" onClick={onContinue}>
                      Continue workspace <span>→</span>
                    </button>
                    <button type="button" className="secondary large" onClick={onStartNew}>
                      Start a new workspace
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" className="primary large" onClick={onStartNew}>
                      Start a new workspace <span>→</span>
                    </button>
                    <button type="button" className="secondary large" onClick={() => { setShowResume((prev) => !prev); setError(null); }}>
                      Resume with a Builder ID
                    </button>
                  </>
                )}
              </div>

              {existingId && (
                <div className="landing-returning">
                  <span>Active on this browser: <code>{existingId}</code> · {existingCount} saved {existingCount === 1 ? "workspace" : "workspaces"}.</span>
                  <button type="button" className="text-button" onClick={() => { setShowResume((prev) => !prev); setError(null); }}>
                    {showResume ? "Hide ID lookup" : "Enter a different ID"}
                  </button>
                </div>
              )}

              {showResume && (
                <form className="landing-resume" onSubmit={handleSubmit}>
                  <label htmlFor="landing-builder-id">Enter your anonymous Builder ID</label>
                  <div className="landing-resume-row">
                    <input
                      id="landing-builder-id"
                      value={idInput}
                      onChange={(event) => { setIdInput(event.target.value); if (error) setError(null); }}
                      placeholder="AL-7K4M-9P2Q"
                      autoComplete="off"
                      spellCheck={false}
                      autoFocus
                    />
                    <button type="submit" className="primary">Resume</button>
                  </div>
                  {error ? <p className="landing-error" role="alert">{error}</p> : <small>Loads workspaces saved under that ID on this browser.</small>}
                </form>
              )}

              <p className="landing-trust">
                No names, emails, or logins · Every learner receives a unique anonymous Builder ID · Saved privately in this browser
              </p>
            </div>

            <div className="landing-preview" aria-label="Preview of an Agent Lab workflow">
              <div className="landing-preview-bar">
                <span className="status-pill live"><i /> Simulated</span>
                <span className="landing-preview-title">Agent Builder</span>
                <span className="landing-preview-tag">Read-only data</span>
              </div>
              <div className="landing-preview-canvas">
                <div className="preview-node pv-violet">
                  <span className="preview-node-icon">↗</span>
                  <div><b>User Message</b><small>Capture a learner question</small></div>
                </div>
                <span className="preview-connector" aria-hidden="true" />
                <div className="preview-node pv-amber">
                  <span className="preview-node-icon">▤</span>
                  <div><b>Dataset Query</b><small>Pick from {datasetCount} approved datasets</small></div>
                </div>
                <span className="preview-connector" aria-hidden="true" />
                <div className="preview-node pv-cyan">
                  <span className="preview-node-icon">⌕</span>
                  <div><b>Safe Tools</b><small>{toolCount} tools · no sending or booking</small></div>
                </div>
                <span className="preview-connector" aria-hidden="true" />
                <div className="preview-node pv-green">
                  <span className="preview-node-icon">□</span>
                  <div><b>Chat Output</b><small>Trace every step in the console</small></div>
                </div>
              </div>
              <div className="landing-preview-foot">
                <span>✓ 4 steps traced</span>
                <span>0 external actions sent</span>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="landing-section">
          <div className="landing-container">
            <div className="landing-section-head">
              <span className="eyebrow">HOW IT WORKS</span>
              <h2>From blank canvas to tested agent.</h2>
              <p>Start fresh in seconds—designed for individual practice and shared classroom devices.</p>
            </div>
            <div className="landing-steps">
              <article className="landing-card">
                <span className="landing-step-num">01</span>
                <h3>Get an anonymous Builder ID</h3>
                <p>Click start to create a brand-new dashboard with a unique ID like <code>AL-7K4M-9P2Q</code>. No names, emails, or passwords needed.</p>
              </article>
              <article className="landing-card">
                <span className="landing-step-num">02</span>
                <h3>Build from scratch or a template</h3>
                <p>Open an empty Agent Builder canvas to connect your own nodes, or launch one of {templateCount} starter templates with its own tailored workflow.</p>
              </article>
              <article className="landing-card">
                <span className="landing-step-num">03</span>
                <h3>Test and share safely</h3>
                <p>Run prompts in the simulated testing console, inspect execution traces, and share a view-only sandbox link for classmate feedback.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="included" className="landing-section landing-section-alt">
          <div className="landing-container">
            <div className="landing-section-head">
              <span className="eyebrow">BUILT FOR LEARNING</span>
              <h2>Everything you need, with guardrails built in.</h2>
            </div>
            <div className="landing-stats">
              <article className="landing-stat">
                <b>{datasetCount}</b>
                <h3>Approved datasets</h3>
                <p>Public and original synthetic datasets with sample previews, sources, and read-only access.</p>
              </article>
              <article className="landing-stat">
                <b>{toolCount}</b>
                <h3>Safe builder tools</h3>
                <p>Search, RAG, dataset query, visualization, email drafts (no sending), and sandboxed code.</p>
              </article>
              <article className="landing-stat">
                <b>{templateCount}</b>
                <h3>Starter templates</h3>
                <p>Each template opens with its own specific nodes, role instructions, datasets, and test prompts.</p>
              </article>
              <article className="landing-stat">
                <b>0</b>
                <h3>Personal data collected</h3>
                <p>No student accounts, no tracking profiles, and no live external messaging or booking.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="privacy" className="landing-section">
          <div className="landing-container">
            <div className="landing-privacy-banner">
              <div>
                <span className="eyebrow landing-eyebrow-light">PRIVACY &amp; STORAGE</span>
                <h2>Private by default—saved under your ID.</h2>
                <p>
                  Every workspace you build is saved automatically inside this browser under your anonymous Builder ID.
                  If someone else shares this computer, click <b>Start a new workspace</b> so they get their own fresh space—and write down your ID to switch back on this browser later.
                </p>
              </div>
              <button type="button" className="primary large" onClick={onStartNew}>
                Start a new workspace <span>→</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
