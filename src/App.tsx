import "./App.css";
import { useScanner } from "./hooks/useScanner";

function App() {
  const { currentValue, isScanning, lastScan, reset, scanCount } = useScanner({
    minLength: 3,
    maxInterKeyDelay: 45,
    idleFinalizeDelay: 90,
  });

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <p className="eyebrow">Scanner Tester</p>
        <h1>External scanner test</h1>
        <p className="lead">
          Scan any code. The app shows the full result and checks whether the
          scan ended with a terminator key.
        </p>
      </section>

      <section className="grid">
        <article className="card status-card">
          <div className="section-heading">
            <h2>Scanner status</h2>
            <span className={`badge ${isScanning ? "live" : "idle"}`}>
              {isScanning ? "scan in progress" : "waiting"}
            </span>
          </div>

          <dl className="stats">
            <div>
              <dt>Total scans</dt>
              <dd>{scanCount}</dd>
            </div>
            <div>
              <dt>Live buffer</dt>
              <dd>{currentValue || "no data"}</dd>
            </div>
          </dl>

          <button type="button" className="ghost-button" onClick={reset}>
            Clear active buffer
          </button>
        </article>

        <article className="card result-card">
          <div className="section-heading">
            <h2>Last scan</h2>
            <span className="badge neutral">
              {lastScan ? `#${lastScan.id}` : "none"}
            </span>
          </div>

          {lastScan ? (
            <div className="result-layout">
              <dl className="result-meta">
                <div>
                  <dt>Contains terminator</dt>
                  <dd>{lastScan.hasTerminator ? "Yes" : "No"}</dd>
                </div>
                <div>
                  <dt>Terminator key</dt>
                  <dd>{lastScan.terminatorKey ?? "none"}</dd>
                </div>
                <div>
                  <dt>Length</dt>
                  <dd>{lastScan.characterCount} characters</dd>
                </div>
                <div>
                  <dt>Scan time</dt>
                  <dd>{lastScan.durationMs} ms</dd>
                </div>
                <div>
                  <dt>Started</dt>
                  <dd>{lastScan.startedAt}</dd>
                </div>
                <div>
                  <dt>Finished</dt>
                  <dd>{lastScan.completedAt}</dd>
                </div>
              </dl>

              <div className="payload">
                <span className="payload-label">Full result</span>
                <pre>{lastScan.value}</pre>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <p>No scan captured yet.</p>
              <p>
                Click anywhere on the page and scan a code. The result will
                appear here as soon as the scan is finished.
              </p>
            </div>
          )}
        </article>
      </section>
    </main>
  );
}

export default App;
