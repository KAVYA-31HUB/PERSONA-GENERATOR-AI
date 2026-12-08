import { CheckCircle2, Cpu, Database, FileSpreadsheet, RefreshCw, Server, XCircle } from "lucide-react";
import { useSystem } from "../context/useSystem";
import {
  Badge,
  ErrorAlert,
  LoadingPanel,
  PageHeader,
  Panel,
  SyntheticDisclaimer,
} from "../components/UiPrimitives";

export function SystemStatusPage() {
  const { health, healthLoading, healthError, refreshHealth } = useSystem();

  const backendOk = Boolean(health && !healthError);
  const dbOk = Boolean(health?.database?.connected);
  const ollamaReachable = Boolean(health?.ollama?.reachable);
  const modelReady = Boolean(health?.ollama?.model_available);

  return (
    <>
      <PageHeader
        eyebrow="Workspace Configuration"
        title="Settings & System Status"
        description="Verify your local AI model availability, database connection, and workspace service health."
        actions={
          <button className="btn btn-secondary" onClick={refreshHealth} disabled={healthLoading}>
            <RefreshCw size={15} /> {healthLoading ? "Checking..." : "Re-verify Connections"}
          </button>
        }
      />

      <SyntheticDisclaimer text="PersonaLab AI runs pretrained llama3.2:3b locally via Ollama and simulates product responses from synthetic persona traits. No user data is sent to external AI services." />

      {healthError && (
        <div style={{ marginBottom: 20 }}>
          <ErrorAlert
            title="Backend service unreachable"
            message={healthError}
            onRetry={refreshHealth}
          />
        </div>
      )}

      {healthLoading && !health ? (
        <LoadingPanel height={240} />
      ) : (
        <div className="grid-2" style={{ marginBottom: 20 }}>
          <Panel
            title="Application Backend"
            subtitle="Local API connection"
            actions={
              <Badge tone={backendOk ? "success" : "danger"}>
                {backendOk ? (
                  <>
                    <CheckCircle2 size={12} /> Connected
                  </>
                ) : (
                  <>
                    <XCircle size={12} /> Disconnected
                  </>
                )}
              </Badge>
            }
          >
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <Server size={20} style={{ color: "var(--accent)", marginTop: 2 }} />
              <div style={{ fontSize: 13 }}>
                <div><strong>Status:</strong> {health?.status || "Unavailable"}</div>
                <div><strong>API Version:</strong> {health?.backend?.version || "—"}</div>
                <div style={{ color: "var(--text-muted)", marginTop: 4 }}>
                  Handles persona generation, interview memory, product experiments, and analytics.
                </div>
              </div>
            </div>
          </Panel>

          <Panel
            title="Local Ollama & Model Availability"
            subtitle="http://localhost:11434 · Model: llama3.2:3b"
            actions={
              <Badge tone={ollamaReachable && modelReady ? "success" : "warning"}>
                {ollamaReachable && modelReady
                  ? "Model Ready"
                  : ollamaReachable
                  ? "Model Missing"
                  : "Ollama Offline"}
              </Badge>
            }
          >
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <Cpu size={20} style={{ color: "var(--accent)", marginTop: 2 }} />
              <div style={{ fontSize: 13 }}>
                <div><strong>Service Reachable:</strong> {ollamaReachable ? "Yes" : "No"}</div>
                <div><strong>llama3.2:3b Installed:</strong> {modelReady ? "Yes" : "No"}</div>
                {health?.ollama?.installed_models?.length > 0 && (
                  <div style={{ marginTop: 4 }}>
                    <strong>Installed Models:</strong>{" "}
                    <span className="mono">{health.ollama.installed_models.join(", ")}</span>
                  </div>
                )}
                {health?.ollama?.error && (
                  <div style={{ color: "var(--warning)", marginTop: 6 }}>
                    <strong>Detail:</strong> {health.ollama.error}
                  </div>
                )}
              </div>
            </div>
          </Panel>

          <Panel
            title="Workspace Database"
            subtitle="Local persona & experiment storage"
            actions={
              <Badge tone={dbOk ? "success" : "danger"}>
                {dbOk ? "Connected" : "Error"}
              </Badge>
            }
          >
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <Database size={20} style={{ color: "var(--accent)", marginTop: 2 }} />
              <div style={{ fontSize: 13 }}>
                <div><strong>Database Connected:</strong> {dbOk ? "Yes" : "No"}</div>
                {health?.database?.counts && (
                  <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <Badge>Personas: {health.database.counts.personas}</Badge>
                    <Badge>Experiments: {health.database.counts.experiments}</Badge>
                    <Badge>Simulations: {health.database.counts.simulation_results}</Badge>
                    <Badge>Feedback: {health.database.counts.feedback}</Badge>
                  </div>
                )}
                {health?.database?.error && (
                  <div style={{ color: "var(--danger)", marginTop: 6 }}>{health.database.error}</div>
                )}
              </div>
            </div>
          </Panel>

          <Panel
            title="Persona & Memory Files"
            subtitle="Local CSV storage status"
            actions={
              <Badge tone={health?.csv_storage?.personas_file_exists ? "success" : "warning"}>
                {health?.csv_storage?.personas_file_exists ? "Available" : "Missing"}
              </Badge>
            }
          >
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <FileSpreadsheet size={20} style={{ color: "var(--accent)", marginTop: 2 }} />
              <div style={{ fontSize: 13 }}>
                <div>
                  <strong>Saved Personas:</strong>{" "}
                  {health?.csv_storage?.personas_count ?? 0} profile(s)
                </div>
                <div style={{ marginTop: 4 }}>
                  <strong>Interview Memory Records:</strong>{" "}
                  {health?.csv_storage?.interaction_history_count ?? 0} turn(s)
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}

      <Panel
        title="Platform Capabilities & Research Guidelines"
        subtitle="How synthetic research data is generated and interpreted"
      >
        <div className="grid-2" style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          <div>
            <strong style={{ color: "var(--text-primary)" }}>What You Can Do in PersonaLab AI</strong>
            <ul style={{ margin: "8px 0 0 18px", padding: 0, display: "grid", gap: 5 }}>
              <li>Create, validate, edit, and organize synthetic user personas with behavioral profiles.</li>
              <li>Generate natural-language behavioral summaries and conduct memory-aware synthetic interviews with local Ollama (<span className="mono">llama3.2:3b</span>), or run 5-question trait-based surveys.</li>
              <li>Run multi-persona product evaluations, inspect step-by-step user journeys, and analyze simulated feedback patterns.</li>
              <li>Explore workspace analytics, print summaries, and export experiment results as CSV.</li>
            </ul>
          </div>
          <div>
            <strong style={{ color: "var(--text-primary)" }}>Research Scope & Transparency</strong>
            <ul style={{ margin: "8px 0 0 18px", padding: 0, display: "grid", gap: 5 }}>
              <li>Batch evaluations test each persona independently against a product concept rather than simulating persona-to-persona multi-agent discussions.</li>
              <li>Evaluation scores (0–100) and simulated feedback are rule-based indicators intended for early-stage exploration, not scientifically validated real-world predictions.</li>
              <li>Llama 3.2 (3B) runs locally as a pretrained model without custom training or fine-tuning.</li>
            </ul>
          </div>
        </div>
      </Panel>
    </>
  );
}
