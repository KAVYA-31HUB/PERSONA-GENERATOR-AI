import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, MessageSquarePlus } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
  LoadingCards,
  LoadingPanel,
  MetricCard,
  PageHeader,
  Panel,
  SentimentBadge,
  SyntheticDisclaimer,
} from "../components/UiPrimitives";

const SENTIMENT_COLORS = {
  Positive: "#059669",
  Neutral: "#d97706",
  Negative: "#dc2626",
};

export function FeedbackPage() {
  const { addToast } = useSystem();
  const [data, setData] = useState(null);
  const [experiments, setExperiments] = useState([]);
  const [experimentFilter, setExperimentFilter] = useState("");
  const [sentimentFilter, setSentimentFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [capturingId, setCapturingId] = useState(null);

  const loadFeedback = async (expId = experimentFilter, sent = sentimentFilter) => {
    setLoading(true);
    setError(null);
    try {
      const [fbRes, expRes] = await Promise.all([
        api.getFeedback({
          experimentId: expId || undefined,
          feedbackType: sent || undefined,
        }),
        api.getExperiments(),
      ]);
      setData(fbRes);
      setExperiments(expRes.experiments || []);
    } catch (err) {
      setError(err.message || "Failed to load feedback insights");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getFeedback({}), api.getExperiments()])
      .then(([fbRes, expRes]) => {
        if (!active) return;
        setData(fbRes);
        setExperiments(expRes.experiments || []);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load feedback insights");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleFilterChange = (nextExp, nextSent) => {
    setExperimentFilter(nextExp);
    setSentimentFilter(nextSent);
    loadFeedback(nextExp, nextSent);
  };

  const handleCaptureForExperiment = async (expId) => {
    setCapturingId(expId);
    try {
      const res = await api.captureFeedback(expId);
      addToast("success", "Simulated Feedback Captured", res.message);
      await loadFeedback(experimentFilter, sentimentFilter);
    } catch (err) {
      addToast("error", "Capture failed", err.message);
    } finally {
      setCapturingId(null);
    }
  };

  if (loading && !data) {
    return (
      <>
        <PageHeader eyebrow="Feedback Analysis" title="Feedback & Insights" />
        <LoadingCards count={4} />
        <LoadingPanel height={280} />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader eyebrow="Feedback Analysis" title="Feedback & Insights" />
        <ErrorAlert title="Unable to load feedback" message={error} onRetry={() => loadFeedback()} />
      </>
    );
  }

  const sentimentDist = data?.sentiment_distribution || [];
  const topConcerns = data?.top_concerns || [];
  const topSuggestions = data?.top_suggestions || [];
  const pendingExps = data?.experiments_pending_feedback || [];
  const records = (data?.records || []).filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return [r.persona_name, r.feedback_text, r.concern, r.suggestion, r.feature_name]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  const countOf = (type) =>
    sentimentDist.find((s) => s.feedback_type === type)?.count || 0;

  return (
    <>
      <PageHeader
        eyebrow="Feedback Analysis"
        title="Feedback & Insights"
        description="Review simulated feedback and identify patterns across your experiments."
      />

      <SyntheticDisclaimer text="All records on this page represent SIMULATED feedback generated from synthetic experiment evaluations, not feedback collected from real human users." />

      <div className="kpi-grid">
        <MetricCard label="Simulated Feedback Records" value={data?.total ?? 0} icon={Activity} />
        <MetricCard
          label="Avg Score (Filtered)"
          value={data?.average_score != null ? `${data.average_score} / 100` : "—"}
        />
        <MetricCard label="Positive Feedback" value={countOf("Positive")} />
        <MetricCard label="Neutral / Negative" value={`${countOf("Neutral")} / ${countOf("Negative")}`} />
      </div>

      {pendingExps.length > 0 && (
        <Panel
          title="Experiments Awaiting Simulated Feedback Capture"
          subtitle="Generate simulated feedback for experiment results that do not have feedback yet"
          className="no-print"
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {pendingExps.map((exp) => (
              <div
                key={exp.experiment_id}
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  padding: "10px 12px",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  background: "var(--bg-subtle)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>
                    #{exp.experiment_id} · {exp.feature_name}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {exp.captured_feedback} / {exp.total_results} feedback captured
                  </div>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  disabled={capturingId === exp.experiment_id}
                  onClick={() => handleCaptureForExperiment(exp.experiment_id)}
                >
                  <MessageSquarePlus size={14} />
                  {capturingId === exp.experiment_id ? "Capturing..." : "Capture"}
                </button>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <div className="grid-2" style={{ marginTop: 20, marginBottom: 20 }}>
        <Panel title="Simulated Sentiment Distribution" subtitle="Positive · Neutral · Negative">
          {sentimentDist.length === 0 ? (
            <EmptyState title="No feedback data" description="Capture feedback for an experiment to inspect sentiment." />
          ) : (
            <div style={{ width: "100%", height: 240 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={sentimentDist}
                    dataKey="count"
                    nameKey="feedback_type"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    label={({ feedback_type, count }) => `${feedback_type} (${count})`}
                  >
                    {sentimentDist.map((entry) => (
                      <Cell
                        key={entry.feedback_type}
                        fill={SENTIMENT_COLORS[entry.feedback_type] || "#64748b"}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel title="Recurring Simulated Concerns" subtitle="Grouped from feedback.concern">
          {topConcerns.length === 0 ? (
            <EmptyState title="No concerns recorded" />
          ) : (
            <div style={{ width: "100%", height: 240 }}>
              <ResponsiveContainer>
                <BarChart
                  data={topConcerns}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 10, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="concern" width={200} tick={{ fontSize: 10.5 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Mentions" fill="#b45309" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Simulated Feedback Records"
        subtitle={`Showing ${records.length} record(s)`}
        actions={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              className="input"
              style={{ width: 200 }}
              placeholder="Search text, persona..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="select"
              style={{ width: 210 }}
              value={experimentFilter}
              onChange={(e) => handleFilterChange(e.target.value, sentimentFilter)}
            >
              <option value="">All Experiments</option>
              {experiments.map((exp) => (
                <option key={exp.experiment_id} value={exp.experiment_id}>
                  #{exp.experiment_id} · {exp.feature_name}
                </option>
              ))}
            </select>
            <select
              className="select"
              style={{ width: 150 }}
              value={sentimentFilter}
              onChange={(e) => handleFilterChange(experimentFilter, e.target.value)}
            >
              <option value="">All Sentiments</option>
              <option value="Positive">Positive</option>
              <option value="Neutral">Neutral</option>
              <option value="Negative">Negative</option>
            </select>
          </div>
        }
      >
        {topSuggestions.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-muted)" }}>
              Top Suggestions:
            </span>
            {topSuggestions.map((s) => (
              <Badge key={s.suggestion} tone="info">
                {s.suggestion} ({s.count})
              </Badge>
            ))}
          </div>
        )}

        {records.length === 0 ? (
          <EmptyState
            title="No matching feedback records"
            description="Try clearing filters or capturing feedback on an experiment."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Persona</th>
                  <th>Experiment</th>
                  <th>Score</th>
                  <th>Sentiment</th>
                  <th>Simulated Feedback & Concern</th>
                  <th>Suggestion</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.feedback_id}>
                    <td>
                      <Link to={`/personas/${r.persona_id}`} style={{ fontWeight: 600 }}>
                        {r.persona_name}
                      </Link>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                        {r.experience_level}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{r.feature_name}</div>
                      <div className="mono" style={{ color: "var(--text-muted)" }}>
                        Exp #{r.experiment_id}
                      </div>
                    </td>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      {r.evaluation_score}/100
                    </td>
                    <td>
                      <SentimentBadge type={r.feedback_type} />
                    </td>
                    <td>
                      <div style={{ fontSize: 13 }}>{r.feedback_text}</div>
                      <div style={{ fontSize: 12, color: "var(--warning)", marginTop: 3 }}>
                        Concern: {r.concern}
                      </div>
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                      {r.suggestion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
