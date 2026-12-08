import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, GitBranch, Play, Sparkles, XCircle } from "lucide-react";
import { api } from "../api/client";
import { useSystem } from "../context/useSystem";
import {
  Badge,
  EmptyState,
  ErrorAlert,
  LoadingPanel,
  MetricCard,
  PageHeader,
  Panel,
  SyntheticDisclaimer,
  TraitLevelBadge,
} from "../components/UiPrimitives";

export function JourneysPage() {
  const { addToast } = useSystem();
  const [data, setData] = useState(null);
  const [personas, setPersonas] = useState([]);
  const [selectedExpId, setSelectedExpId] = useState(null);
  const [selectedJourney, setSelectedJourney] = useState(null);
  const [outcomeFilter, setOutcomeFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Single persona quick preview
  const [previewPersonaId, setPreviewPersonaId] = useState("");
  const [runningBatch, setRunningBatch] = useState(false);

  const loadJourneys = async (expId = null) => {
    setLoading(true);
    setError(null);
    try {
      const [jData, pData] = await Promise.all([
        api.getJourneys(expId),
        api.getPersonas(),
      ]);
      setData(jData);
      setPersonas(pData.personas || []);
      setSelectedExpId(jData.selected_experiment_id);
      setSelectedJourney((jData.journeys || [])[0] || null);
      if (!previewPersonaId && (pData.personas || []).length > 0) {
        setPreviewPersonaId(pData.personas[0].persona_id);
      }
    } catch (err) {
      setError(err.message || "Failed to load user journeys");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getJourneys(null), api.getPersonas()])
      .then(([jData, pData]) => {
        if (!active) return;
        setData(jData);
        setPersonas(pData.personas || []);
        setSelectedExpId(jData.selected_experiment_id);
        setSelectedJourney((jData.journeys || [])[0] || null);
        if ((pData.personas || []).length > 0) {
          setPreviewPersonaId(pData.personas[0].persona_id);
        }
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load user journeys");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectExperiment = async (expId) => {
    setSelectedExpId(expId);
    try {
      const jData = await api.getJourneys(expId);
      setData(jData);
      setSelectedJourney((jData.journeys || [])[0] || null);
    } catch (err) {
      addToast("error", "Failed to switch journey experiment", err.message);
    }
  };

  const handleQuickPreview = async () => {
    if (!previewPersonaId) return;
    try {
      const res = await api.getPersonaJourneyPreview(previewPersonaId);
      setSelectedJourney({
        result_id: `preview-${res.persona_id}`,
        persona_id: res.persona_id,
        persona_name: res.persona_name,
        journey_steps: res.journey_steps,
        simulated_action: res.final_action,
        evaluation_score: res.evaluation_score,
        response_summary: res.journey_summary,
        outcome_category: res.final_action.toLowerCase().includes("exit")
          ? "Abandoned / Exited"
          : res.final_action.toLowerCase().includes("started")
          ? "Converted / Applied"
          : "Saved / Exploring",
        is_preview: true,
      });
      addToast("info", "Live Journey Simulated", `${res.persona_name}: ${res.final_action}`);
    } catch (err) {
      addToast("error", "Preview failed", err.message);
    }
  };

  const handleRunBatchJourney = async () => {
    setRunningBatch(true);
    try {
      const res = await api.runJourneyExperiment({
        feature_name: "Job Discovery User Journey Simulation",
        description:
          "Simulates how synthetic job seekers discover, evaluate, and decide on job recommendations.",
        capture_feedback: true,
      });
      addToast("success", "Journey Simulation Completed", `Simulated ${res.evaluated_count} persona journeys.`);
      await loadJourneys(res.experiment_id);
    } catch (err) {
      addToast("error", "Batch journey run failed", err.message);
    } finally {
      setRunningBatch(false);
    }
  };

  const journeys = useMemo(() => data?.journeys || [], [data]);
  const filteredJourneys = useMemo(() => {
    if (outcomeFilter === "All") return journeys;
    return journeys.filter((j) => j.outcome_category === outcomeFilter);
  }, [journeys, outcomeFilter]);

  const outcomeCounts = useMemo(() => {
    const map = {
      "Converted / Applied": 0,
      "Saved / Exploring": 0,
      Postponed: 0,
      "Abandoned / Exited": 0,
    };
    for (const j of journeys) {
      map[j.outcome_category] = (map[j.outcome_category] || 0) + 1;
    }
    return map;
  }, [journeys]);

  if (loading) {
    return (
      <>
        <PageHeader eyebrow="Journey Simulation" title="User Journeys" />
        <LoadingPanel height={360} />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader eyebrow="Journey Simulation" title="User Journeys" />
        <ErrorAlert title="Unable to load journeys" message={error} onRetry={() => loadJourneys()} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Journey Simulation"
        title="User Journeys"
        description="Explore simulated user decisions and interactions across a product journey."
        actions={
          <button
            className="btn btn-primary"
            onClick={handleRunBatchJourney}
            disabled={runningBatch}
          >
            <Play size={15} />
            {runningBatch ? "Simulating..." : "Run New Batch Journey"}
          </button>
        }
      />

      <SyntheticDisclaimer text="Journey steps and completion or abandonment outcomes are simulated from synthetic persona traits (trust, privacy concern, openness, and decision style)." />

      <div className="kpi-grid">
        <MetricCard label="Simulated Journeys" value={journeys.length} icon={GitBranch} />
        <MetricCard label="Started Application" value={outcomeCounts["Converted / Applied"]} icon={CheckCircle2} />
        <MetricCard label="Saved / Exploring" value={outcomeCounts["Saved / Exploring"]} />
        <MetricCard label="Postponed / Exited" value={outcomeCounts.Postponed + outcomeCounts["Abandoned / Exited"]} icon={XCircle} />
      </div>

      {/* Controls Bar */}
      <Panel style={{ marginBottom: 20 }}>
        <div className="form-grid" style={{ gridTemplateColumns: "1.4fr 1fr 1.6fr" }}>
          <div className="field">
            <label>Stored Journey Experiment</label>
            <select
              className="select"
              value={selectedExpId || ""}
              onChange={(e) => handleSelectExperiment(Number(e.target.value))}
            >
              {(data?.experiments || []).map((exp) => (
                <option key={exp.experiment_id} value={exp.experiment_id}>
                  #{exp.experiment_id} · {exp.feature_name} ({exp.created_at.slice(0, 10)})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Filter by Outcome</label>
            <select
              className="select"
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value)}
            >
              {["All", "Converted / Applied", "Saved / Exploring", "Postponed", "Abandoned / Exited"].map(
                (o) => (
                  <option key={o} value={o}>{o}</option>
                )
              )}
            </select>
          </div>

          <div className="field">
            <label>Live Single-Persona Preview (Unsaved)</label>
            <div style={{ display: "flex", gap: 8 }}>
              <select
                className="select"
                value={previewPersonaId}
                onChange={(e) => setPreviewPersonaId(e.target.value)}
              >
                {personas.map((p) => (
                  <option key={p.persona_id} value={p.persona_id}>
                    {p.name} ({p.decision_style})
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-secondary" onClick={handleQuickPreview}>
                <Sparkles size={14} /> Simulate
              </button>
            </div>
          </div>
        </div>
      </Panel>

      {journeys.length === 0 && !selectedJourney ? (
        <Panel>
          <EmptyState
            icon={GitBranch}
            title="No journey simulations stored yet"
            description="Run a batch journey simulation across all personas or preview a single persona journey above."
            action={
              <button className="btn btn-primary" onClick={handleRunBatchJourney}>
                Run Batch Journey
              </button>
            }
          />
        </Panel>
      ) : (
        <div className="grid-split-left">
          <Panel
            title="Persona Journeys"
            subtitle={`Showing ${filteredJourneys.length} of ${journeys.length} personas`}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 540, overflowY: "auto" }}>
              {filteredJourneys.map((j) => {
                const active = selectedJourney?.persona_id === j.persona_id && !selectedJourney?.is_preview;
                return (
                  <button
                    key={j.result_id}
                    type="button"
                    onClick={() => setSelectedJourney(j)}
                    style={{
                      textAlign: "left",
                      padding: 11,
                      borderRadius: "var(--radius-sm)",
                      border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
                      background: active ? "var(--accent-soft)" : "var(--bg-surface)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <strong style={{ fontSize: 13.5, color: "var(--text-primary)" }}>{j.persona_name}</strong>
                      <Badge
                        tone={
                          j.outcome_category === "Converted / Applied"
                            ? "success"
                            : j.outcome_category === "Abandoned / Exited"
                            ? "danger"
                            : j.outcome_category === "Postponed"
                            ? "warning"
                            : "info"
                        }
                      >
                        {j.outcome_category}
                      </Badge>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
                      {j.simulated_action}
                    </div>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel
            title={
              selectedJourney
                ? `${selectedJourney.persona_name} — Journey Flow`
                : "Select a Persona Journey"
            }
            subtitle={
              selectedJourney
                ? selectedJourney.is_preview
                  ? "Live unsaved journey preview"
                  : `Result #${selectedJourney.result_id} · Score ${selectedJourney.evaluation_score}/100`
                : "Choose a persona on the left to inspect their journey steps."
            }
            actions={
              selectedJourney && (
                <Link to={`/personas/${selectedJourney.persona_id}`} className="btn btn-secondary btn-sm">
                  View Persona Profile
                </Link>
              )
            }
          >
            {!selectedJourney ? (
              <EmptyState title="No journey selected" description="Click a persona from the list." />
            ) : (
              <div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 18 }}>
                  <Badge tone="accent">Outcome: {selectedJourney.simulated_action}</Badge>
                  {selectedJourney.trust_in_platform && (
                    <TraitLevelBadge label="Trust" value={selectedJourney.trust_in_platform} />
                  )}
                  {selectedJourney.privacy_concern && (
                    <TraitLevelBadge label="Privacy" value={selectedJourney.privacy_concern} />
                  )}
                  {selectedJourney.openness_to_opportunities && (
                    <TraitLevelBadge label="Openness" value={selectedJourney.openness_to_opportunities} />
                  )}
                  {selectedJourney.decision_style && (
                    <Badge>{selectedJourney.decision_style}</Badge>
                  )}
                </div>

                <div className="journey-timeline">
                  {(selectedJourney.journey_steps || []).map((step, idx, arr) => {
                    const isLast = idx === arr.length - 1;
                    const isAbandoned =
                      isLast &&
                      (selectedJourney.outcome_category === "Abandoned / Exited" ||
                        selectedJourney.outcome_category === "Postponed");
                    return (
                      <div
                        key={idx}
                        className={`journey-step ${isLast ? (isAbandoned ? "abandoned" : "terminal") : ""}`}
                      >
                        <div className="journey-node">{idx + 1}</div>
                        <div className="journey-step-card">
                          <div style={{ fontSize: 11.5, color: "var(--text-muted)", fontWeight: 600 }}>
                            STEP {idx + 1} {isLast ? "· FINAL ACTION" : ""}
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>{step}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}
