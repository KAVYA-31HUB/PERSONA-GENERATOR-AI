import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  FlaskConical,
  GitBranch,
  MessageSquareText,
  Plus,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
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
import {
  Badge,
  EmptyState,
  ErrorAlert,
  LoadingCards,
  LoadingPanel,
  MetricCard,
  PageHeader,
  Panel,
  SyntheticDisclaimer,
} from "../components/UiPrimitives";

const FEEDBACK_COLORS = {
  Positive: "#059669",
  Neutral: "#d97706",
  Negative: "#dc2626",
  Unknown: "#64748b",
};

const SCORE_COLORS = ["#dc2626", "#d97706", "#059669"];

export function OverviewPage() {
  const [analytics, setAnalytics] = useState(null);
  const [experiments, setExperiments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewData, expData] = await Promise.all([
        api.getAnalyticsOverview(),
        api.getExperiments(),
      ]);
      setAnalytics(overviewData);
      setExperiments(expData.experiments || []);
    } catch (err) {
      setError(err.message || "Failed to load dashboard overview");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getAnalyticsOverview(), api.getExperiments()])
      .then(([overviewData, expData]) => {
        if (!active) return;
        setAnalytics(overviewData);
        setExperiments(expData.experiments || []);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load dashboard overview");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <>
        <PageHeader
          eyebrow="Research Workspace"
          title="Workspace Overview"
          description="Monitor synthetic personas, product experiments, user journeys, and simulated feedback in one place."
        />
        <LoadingCards count={5} />
        <div className="grid-2">
          <LoadingPanel height={260} />
          <LoadingPanel height={260} />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader
          eyebrow="Research Workspace"
          title="Workspace Overview"
          description="Monitor synthetic personas, product experiments, user journeys, and simulated feedback in one place."
        />
        <ErrorAlert title="Unable to load overview" message={error} onRetry={loadData} />
      </>
    );
  }

  const kpis = analytics?.kpis || {};
  const expDist = analytics?.persona_distributions?.experience_level || [];
  const eduDist = analytics?.persona_distributions?.education || [];
  const scoreDist = analytics?.score_distribution || [];
  const feedbackDist = analytics?.feedback_distribution || [];
  const recentSims = analytics?.recent_simulations || [];

  return (
    <>
      <PageHeader
        eyebrow="Research Workspace"
        title="Workspace Overview"
        description="Create synthetic user personas, run product evaluations, simulate customer journeys, and explore behavioral insights."
        actions={
          <>
            <Link to="/experiments" className="btn btn-secondary">
              <FlaskConical size={15} /> Run Experiment
            </Link>
            <Link to="/create-persona" className="btn btn-primary">
              <Plus size={15} /> Create Persona
            </Link>
          </>
        }
      />

      <SyntheticDisclaimer />

      <div className="kpi-grid">
        <MetricCard
          label="Synthetic Personas"
          value={kpis.persona_count ?? 0}
          sub="Active research profiles"
          icon={Users}
        />
        <MetricCard
          label="Experiments"
          value={kpis.experiment_count ?? 0}
          sub="Product & journey evaluations"
          icon={FlaskConical}
        />
        <MetricCard
          label="Simulation Results"
          value={kpis.simulation_count ?? 0}
          sub="Individual persona outcomes"
          icon={Activity}
        />
        <MetricCard
          label="Simulated Feedback"
          value={kpis.feedback_count ?? 0}
          sub="Categorized concerns & suggestions"
          icon={MessageSquareText}
        />
        <MetricCard
          label="Avg Evaluation Score"
          value={kpis.average_score != null ? `${kpis.average_score} / 100` : "N/A"}
          sub="Simulated acceptance score"
          icon={TrendingUp}
        />
      </div>

      {/* Quick Actions Strip */}
      <div className="grid-3" style={{ marginBottom: 20 }}>
        <Panel
          title="Build & Interview Personas"
          subtitle="Generate profiles and behavioral summaries"
        >
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
            Create synthetic job-seeker profiles, review psychological traits, and run memory-aware interviews.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/create-persona" className="btn btn-primary btn-sm">
              <Sparkles size={14} /> Create Persona
            </Link>
            <Link to="/interviews" className="btn btn-secondary btn-sm">
              Interviews & Surveys
            </Link>
          </div>
        </Panel>

        <Panel
          title="Test Products & Journeys"
          subtitle="Evaluate concepts across user groups"
        >
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
            Test feature concepts across multiple synthetic personas or trace step-by-step product journeys.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/experiments" className="btn btn-secondary btn-sm">
              <FlaskConical size={14} /> Experiments
            </Link>
            <Link to="/journeys" className="btn btn-secondary btn-sm">
              <GitBranch size={14} /> User Journeys
            </Link>
          </div>
        </Panel>

        <Panel
          title="Analyze & Export Insights"
          subtitle="Review feedback patterns and reports"
        >
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
            Explore simulated sentiment, recurring user concerns, and export experiment summaries as CSV reports.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/feedback" className="btn btn-secondary btn-sm">
              Feedback Insights
            </Link>
            <Link to="/reports" className="btn btn-secondary btn-sm">
              Reports & Export
            </Link>
          </div>
        </Panel>
      </div>

      {/* Charts Row 1 */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <Panel
          title="Personas by Experience Level"
          subtitle="Distribution across stored synthetic personas"
        >
          {expDist.length === 0 ? (
            <EmptyState title="No persona data" description="Create a persona to view distribution." />
          ) : (
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={expDist} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Personas" fill="#4338ca" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel
          title="Evaluation Score Distribution"
          subtitle="Rule-based synthetic acceptance scores (0–100)"
        >
          {scoreDist.length === 0 ? (
            <EmptyState title="No simulation results" description="Run an experiment to generate scores." />
          ) : (
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={scoreDist} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="range_label" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Simulations" radius={[5, 5, 0, 0]}>
                    {scoreDist.map((entry, idx) => (
                      <Cell
                        key={entry.range_label}
                        fill={
                          entry.range_label.includes("75")
                            ? "#059669"
                            : entry.range_label.includes("55")
                            ? "#d97706"
                            : SCORE_COLORS[idx % SCORE_COLORS.length]
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      {/* Charts Row 2 */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <Panel
          title="Simulated Feedback Sentiment"
          subtitle="Distribution across captured feedback records"
        >
          {feedbackDist.length === 0 ? (
            <EmptyState
              title="No feedback records yet"
              description="Capture simulated feedback from an experiment to view sentiment breakdown."
            />
          ) : (
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={feedbackDist}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={92}
                    paddingAngle={3}
                    label={({ name, count }) => `${name} (${count})`}
                  >
                    {feedbackDist.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={FEEDBACK_COLORS[entry.name] || "#64748b"}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel
          title="Personas by Education"
          subtitle="Educational background distribution across personas"
        >
          {eduDist.length === 0 ? (
            <EmptyState title="No persona data" description="Generate personas to populate education metrics." />
          ) : (
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <BarChart
                  data={eduDist}
                  layout="vertical"
                  margin={{ top: 8, right: 18, left: 24, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={150}
                    tick={{ fontSize: 11, fill: "#475569" }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" name="Personas" fill="#0369a1" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      {/* Recent Tables */}
      <div className="grid-2">
        <Panel
          title="Recent Experiments"
          subtitle="Latest product evaluation and journey runs"
          actions={
            <Link to="/experiments" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          }
        >
          {experiments.length === 0 ? (
            <EmptyState
              title="No experiments yet"
              description="Create your first product evaluation experiment."
              action={
                <Link to="/experiments" className="btn btn-primary btn-sm">
                  Create Experiment
                </Link>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Experiment</th>
                    <th>Type</th>
                    <th>Runs</th>
                    <th>Avg Score</th>
                  </tr>
                </thead>
                <tbody>
                  {experiments.slice(0, 6).map((exp) => (
                    <tr key={exp.experiment_id}>
                      <td className="mono">#{exp.experiment_id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{exp.feature_name}</div>
                        <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                          {exp.created_at}
                        </div>
                      </td>
                      <td>
                        <Badge tone={exp.experiment_type === "journey" ? "info" : "accent"}>
                          {exp.experiment_type === "journey" ? "Journey" : "Evaluation"}
                        </Badge>
                      </td>
                      <td className="tabular">{exp.result_count}</td>
                      <td className="tabular">
                        {exp.average_score != null ? `${exp.average_score}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Recent Simulation Runs"
          subtitle="Latest individual persona outcomes"
          actions={
            <Link to="/personas" className="btn btn-ghost btn-sm">
              Personas <ArrowRight size={14} />
            </Link>
          }
        >
          {recentSims.length === 0 ? (
            <EmptyState title="No simulations recorded" description="Run an evaluation or journey simulation." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Persona</th>
                    <th>Score</th>
                    <th>Simulated Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSims.slice(0, 6).map((sim) => (
                    <tr key={sim.result_id}>
                      <td>
                        <Link to={`/personas/${sim.persona_id}`} style={{ fontWeight: 600 }}>
                          {sim.persona_name}
                        </Link>
                        <div className="mono" style={{ color: "var(--text-muted)" }}>
                          Exp #{sim.experiment_id}
                        </div>
                      </td>
                      <td className="tabular" style={{ fontWeight: 600 }}>
                        {sim.evaluation_score != null ? `${sim.evaluation_score}/100` : "—"}
                      </td>
                      <td>
                        <span style={{ fontSize: 12.5 }}>{sim.simulated_action}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
