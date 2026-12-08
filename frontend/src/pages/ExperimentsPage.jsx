import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Download,
  FlaskConical,
  MessageSquarePlus,
  Play,
  Plus,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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
  SentimentBadge,
  SyntheticDisclaimer,
  TraitLevelBadge,
} from "../components/UiPrimitives";

export function ExperimentsPage() {
  const { addToast } = useSystem();
  const [experiments, setExperiments] = useState([]);
  const [personas, setPersonas] = useState([]);
  const [selectedExpId, setSelectedExpId] = useState(null);
  const [expDetail, setExpDetail] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState(null);

  // Create Experiment Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [featureName, setFeatureName] = useState("");
  const [description, setDescription] = useState("");
  const [experimentType, setExperimentType] = useState("evaluation");
  const [captureFeedback, setCaptureFeedback] = useState(true);
  const [selectedPersonaIds, setSelectedPersonaIds] = useState([]);
  const [personaFilter, setPersonaFilter] = useState("");
  const [running, setRunning] = useState(false);
  const [capturing, setCapturing] = useState(false);

  const loadExperiments = async (preferredId = null) => {
    setLoading(true);
    setError(null);
    try {
      const [expRes, perRes] = await Promise.all([
        api.getExperiments(),
        api.getPersonas(),
      ]);
      const list = expRes.experiments || [];
      const pList = perRes.personas || [];
      setExperiments(list);
      setPersonas(pList);
      setSelectedPersonaIds(pList.map((p) => p.persona_id));

      const targetId = preferredId || selectedExpId || (list[0]?.experiment_id ?? null);
      if (targetId) {
        setSelectedExpId(targetId);
      }
    } catch (err) {
      setError(err.message || "Failed to load experiments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getExperiments(), api.getPersonas()])
      .then(([expRes, perRes]) => {
        if (!active) return;
        const list = expRes.experiments || [];
        const pList = perRes.personas || [];
        setExperiments(list);
        setPersonas(pList);
        setSelectedPersonaIds(pList.map((p) => p.persona_id));
        if (list.length > 0) {
          setSelectedExpId(list[0].experiment_id);
        }
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load experiments");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedExpId) return;
    let active = true;
    api
      .getExperimentResults(selectedExpId)
      .then((data) => {
        if (active) setExpDetail(data);
      })
      .catch((err) => {
        if (active) addToast("error", "Failed to load experiment results", err.message);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [selectedExpId, addToast]);

  const filteredModalPersonas = useMemo(() => {
    const q = personaFilter.trim().toLowerCase();
    if (!q) return personas;
    return personas.filter(
      (p) =>
        (p.name || "").toLowerCase().includes(q) ||
        (p.experience_level || "").toLowerCase().includes(q) ||
        (p.persona_id || "").toLowerCase().includes(q)
    );
  }, [personas, personaFilter]);

  const togglePersona = (id) => {
    setSelectedPersonaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreateRun = async (e) => {
    e.preventDefault();
    if (selectedPersonaIds.length === 0) {
      addToast("warning", "Select personas", "Choose at least one persona to evaluate.");
      return;
    }
    setRunning(true);
    try {
      const res = await api.createExperiment({
        feature_name: featureName,
        description,
        persona_ids: selectedPersonaIds,
        experiment_type: experimentType,
        capture_feedback: captureFeedback,
      });
      addToast(
        "success",
        `Experiment #${res.experiment_id} Completed`,
        `Evaluated ${res.evaluated_count} synthetic persona(s).`
      );
      setCreateOpen(false);
      setFeatureName("");
      setDescription("");
      await loadExperiments(res.experiment_id);
      const refreshed = await api.getExperimentResults(res.experiment_id);
      setExpDetail(refreshed);
    } catch (err) {
      addToast("error", "Experiment failed", err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleCaptureFeedback = async () => {
    if (!selectedExpId) return;
    setCapturing(true);
    try {
      const res = await api.captureFeedback(selectedExpId);
      addToast("success", "Simulated Feedback Captured", res.message);
      const refreshed = await api.getExperimentResults(selectedExpId);
      setExpDetail(refreshed);
      await loadExperiments(selectedExpId);
    } catch (err) {
      addToast("error", "Feedback capture failed", err.message);
    } finally {
      setCapturing(false);
    }
  };

  const actionDistribution = useMemo(() => {
    if (!expDetail?.results) return [];
    const counts = {};
    for (const r of expDetail.results) {
      const key = r.simulated_action || "Unknown";
      counts[key] = (counts[key] || 0) + 1;
    }
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [expDetail]);

  const scoreDistribution = useMemo(() => {
    if (!expDetail?.results) return [];
    const buckets = {
      "Below 55 (Avoid)": 0,
      "55–74 (Review)": 0,
      "75–100 (Explore)": 0,
    };
    for (const r of expDetail.results) {
      const s = Number(r.evaluation_score);
      if (Number.isNaN(s)) continue;
      if (s < 55) buckets["Below 55 (Avoid)"] += 1;
      else if (s < 75) buckets["55–74 (Review)"] += 1;
      else buckets["75–100 (Explore)"] += 1;
    }
    return Object.entries(buckets).map(([name, count]) => ({ name, count }));
  }, [expDetail]);

  if (loading) {
    return (
      <>
        <PageHeader eyebrow="Product Evaluation" title="Experiments" />
        <LoadingPanel height={360} />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader eyebrow="Product Evaluation" title="Experiments" />
        <ErrorAlert title="Unable to load experiments" message={error} onRetry={() => loadExperiments()} />
      </>
    );
  }

  const results = expDetail?.results || [];
  const summary = expDetail?.summary || {};
  const missingFeedbackCount = results.filter((r) => !r.feedback_id).length;

  return (
    <>
      <PageHeader
        eyebrow="Product Evaluation"
        title="Experiments"
        description="Evaluate product concepts and explore how different synthetic users respond."
        actions={
          <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={15} /> Create & Run Experiment
          </button>
        }
      />

      <SyntheticDisclaimer text="Experiments run multi-persona batch evaluations (each persona is evaluated independently, not as a multi-agent conversation). Evaluation scores (0–100) are simulated from persona traits and are not real-world probabilities." />

      {experiments.length === 0 ? (
        <Panel>
          <EmptyState
            icon={FlaskConical}
            title="No experiments recorded yet"
            description="Create your first product evaluation experiment to test a feature concept across your synthetic personas."
            action={
              <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                <Plus size={15} /> Create Experiment
              </button>
            }
          />
        </Panel>
      ) : (
        <div className="grid-split-left">
          {/* Experiments List */}
          <Panel title="Experiment History" subtitle={`${experiments.length} saved experiments`}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {experiments.map((exp) => {
                const active = exp.experiment_id === selectedExpId;
                return (
                  <button
                    key={exp.experiment_id}
                    type="button"
                    onClick={() => {
                      setLoadingDetail(true);
                      setSelectedExpId(exp.experiment_id);
                    }}
                    style={{
                      textAlign: "left",
                      padding: 12,
                      borderRadius: "var(--radius-sm)",
                      border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
                      background: active ? "var(--accent-soft)" : "var(--bg-surface)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                      <span className="mono" style={{ color: "var(--text-muted)" }}>
                        #{exp.experiment_id}
                      </span>
                      <Badge tone={exp.experiment_type === "journey" ? "info" : "accent"}>
                        {exp.experiment_type === "journey" ? "Journey" : "Evaluation"}
                      </Badge>
                    </div>
                    <div style={{ fontWeight: 600, marginTop: 4, color: "var(--text-primary)" }}>
                      {exp.feature_name}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4, display: "flex", gap: 10 }}>
                      <span>{exp.result_count} runs</span>
                      <span>{exp.feedback_count} feedback</span>
                      {exp.average_score != null && <span>Avg {exp.average_score}</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </Panel>

          {/* Selected Experiment Details */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {loadingDetail ? (
              <LoadingPanel height={320} />
            ) : expDetail ? (
              <>
                <Panel
                  title={`#${expDetail.experiment.experiment_id} · ${expDetail.experiment.feature_name}`}
                  subtitle={expDetail.experiment.description}
                  actions={
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {missingFeedbackCount > 0 && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={handleCaptureFeedback}
                          disabled={capturing}
                        >
                          <MessageSquarePlus size={14} />
                          {capturing
                            ? "Capturing..."
                            : `Capture Feedback (${missingFeedbackCount})`}
                        </button>
                      )}
                      <a
                        href={api.getExperimentCsvUrl(expDetail.experiment_id)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Download size={14} /> Export CSV
                      </a>
                    </div>
                  }
                >
                  <div className="kpi-grid" style={{ marginBottom: 0 }}>
                    <MetricCard label="Personas Evaluated" value={expDetail.total} />
                    <MetricCard
                      label="Average Score"
                      value={summary.average_score != null ? `${summary.average_score} / 100` : "—"}
                    />
                    <MetricCard
                      label="Score Range"
                      value={
                        summary.min_score != null
                          ? `${summary.min_score} – ${summary.max_score}`
                          : "—"
                      }
                    />
                    <MetricCard
                      label="Captured Feedback"
                      value={`${summary.feedback_count ?? 0} / ${expDetail.total}`}
                    />
                  </div>
                </Panel>

                <div className="grid-2">
                  <Panel title="Score Tier Breakdown" subtitle="Explore (>=75) · Review (55–74) · Avoid (<55)">
                    <div style={{ width: "100%", height: 220 }}>
                      <ResponsiveContainer>
                        <BarChart data={scoreDistribution} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" name="Personas" radius={[5, 5, 0, 0]}>
                            {scoreDistribution.map((entry) => (
                              <Cell
                                key={entry.name}
                                fill={
                                  entry.name.includes("75")
                                    ? "#059669"
                                    : entry.name.includes("55")
                                    ? "#d97706"
                                    : "#dc2626"
                                }
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Panel>

                  <Panel title="Decision Outcomes" subtitle="Simulated action distribution">
                    <div style={{ width: "100%", height: 220 }}>
                      <ResponsiveContainer>
                        <BarChart
                          data={actionDistribution}
                          layout="vertical"
                          margin={{ top: 8, right: 14, left: 16, bottom: 8 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                          <YAxis type="category" dataKey="name" width={165} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" name="Personas" fill="#4338ca" radius={[0, 5, 5, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Panel>
                </div>

                <Panel
                  title="Persona-by-Persona Comparison"
                  subtitle="Evaluation scores, decision outcomes, psychological drivers, and simulated feedback"
                >
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Persona</th>
                          <th>Score</th>
                          <th>Simulated Outcome</th>
                          <th>Key Trait Drivers</th>
                          <th>Simulated Feedback</th>
                        </tr>
                      </thead>
                      <tbody>
                        {results.map((r) => (
                          <tr key={r.result_id}>
                            <td>
                              <Link to={`/personas/${r.persona_id}`} style={{ fontWeight: 600 }}>
                                {r.persona_name}
                              </Link>
                              <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                                {r.experience_level} · {r.decision_style}
                              </div>
                            </td>
                            <td className="tabular" style={{ fontWeight: 700 }}>
                              {r.evaluation_score}/100
                            </td>
                            <td>
                              <Badge
                                tone={
                                  r.evaluation_score >= 75
                                    ? "success"
                                    : r.evaluation_score >= 55
                                    ? "warning"
                                    : "danger"
                                }
                              >
                                {r.simulated_action}
                              </Badge>
                            </td>
                            <td>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                                <TraitLevelBadge label="Mot" value={r.motivation_level} />
                                <TraitLevelBadge label="Trust" value={r.trust_in_platform} />
                                <TraitLevelBadge label="Priv" value={r.privacy_concern} />
                                <TraitLevelBadge label="Open" value={r.openness_to_opportunities} />
                              </div>
                            </td>
                            <td>
                              {r.feedback_type ? (
                                <div>
                                  <SentimentBadge type={r.feedback_type} />
                                  <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
                                    {r.feedback_text}
                                  </div>
                                </div>
                              ) : (
                                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Not captured</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* Create & Run Experiment Modal */}
      {createOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card wide">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Create & Run Product Experiment</h3>
                <p className="panel-subtitle">
                  Evaluates the selected personas against your concept and saves the results.
                </p>
              </div>
              <button className="icon-btn" onClick={() => setCreateOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateRun} className="panel-body">
              <div className="form-grid">
                <div className="field full">
                  <label htmlFor="exp-name">Experiment / Feature Name</label>
                  <input
                    id="exp-name"
                    className="input"
                    value={featureName}
                    onChange={(e) => setFeatureName(e.target.value)}
                    placeholder="e.g. Salary Transparency & Verified Employer Badges"
                    required
                  />
                </div>
                <div className="field full">
                  <label htmlFor="exp-desc">Product or Feature Description</label>
                  <textarea
                    id="exp-desc"
                    className="textarea"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the feature concept being tested across synthetic job seekers..."
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="exp-type">Simulation Mode</label>
                  <select
                    id="exp-type"
                    className="select"
                    value={experimentType}
                    onChange={(e) => setExperimentType(e.target.value)}
                  >
                    <option value="evaluation">Batch Feature Evaluation (Score + Action)</option>
                    <option value="journey">User Journey Simulation (Step-by-Step Flow)</option>
                  </select>
                </div>
                <div className="field" style={{ justifyContent: "flex-end" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={captureFeedback}
                      onChange={(e) => setCaptureFeedback(e.target.checked)}
                    />
                    <span>Automatically capture simulated feedback</span>
                  </label>
                </div>
              </div>

              <div style={{ marginTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
                  <strong style={{ fontSize: 13 }}>
                    Select Personas ({selectedPersonaIds.length} / {personas.length})
                  </strong>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      className="input"
                      style={{ width: 190, padding: "5px 9px" }}
                      placeholder="Filter personas..."
                      value={personaFilter}
                      onChange={(e) => setPersonaFilter(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedPersonaIds(personas.map((p) => p.persona_id))}
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedPersonaIds([])}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    maxHeight: 190,
                    overflowY: "auto",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-sm)",
                    padding: 8,
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 6,
                  }}
                >
                  {filteredModalPersonas.map((p) => (
                    <label
                      key={p.persona_id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 12.5,
                        padding: "5px 7px",
                        borderRadius: 4,
                        background: selectedPersonaIds.includes(p.persona_id)
                          ? "var(--accent-soft)"
                          : "transparent",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedPersonaIds.includes(p.persona_id)}
                        onChange={() => togglePersona(p.persona_id)}
                      />
                      <span>
                        <strong>{p.name}</strong>{" "}
                        <span style={{ color: "var(--text-muted)" }}>({p.experience_level})</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={running}>
                  <Play size={14} />
                  {running ? "Running Simulation..." : `Run on ${selectedPersonaIds.length} Personas`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
