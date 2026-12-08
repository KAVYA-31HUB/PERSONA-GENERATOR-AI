import { useEffect, useState } from "react";
import { Database, Download, FileSpreadsheet, Printer } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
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
  LoadingPanel,
  MetricCard,
  PageHeader,
  Panel,
  SentimentBadge,
  SyntheticDisclaimer,
} from "../components/UiPrimitives";

export function ReportsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [experiments, setExperiments] = useState([]);
  const [selectedExpId, setSelectedExpId] = useState(null);
  const [expReport, setExpReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, exps] = await Promise.all([
        api.getAnalyticsOverview(),
        api.getExperiments(),
      ]);
      setAnalytics(ov);
      const list = exps.experiments || [];
      setExperiments(list);
      if (list.length > 0) {
        setSelectedExpId(list[0].experiment_id);
      }
    } catch (err) {
      setError(err.message || "Failed to load analytics & reports");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getAnalyticsOverview(), api.getExperiments()])
      .then(([ov, exps]) => {
        if (!active) return;
        setAnalytics(ov);
        const list = exps.experiments || [];
        setExperiments(list);
        if (list.length > 0) {
          setSelectedExpId(list[0].experiment_id);
        }
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load analytics & reports");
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
    api
      .getExperimentResults(selectedExpId)
      .then((res) => setExpReport(res))
      .catch(() => setExpReport(null));
  }, [selectedExpId]);

  if (loading) {
    return (
      <>
        <PageHeader eyebrow="Analytics & Export" title="Analytics & Reports" />
        <LoadingPanel height={360} />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader eyebrow="Analytics & Export" title="Analytics & Reports" />
        <ErrorAlert title="Unable to load reports" message={error} onRetry={loadAll} />
      </>
    );
  }

  const decisionDist = analytics?.persona_distributions?.decision_style || [];
  const expTrends = (analytics?.experiment_trends || []).map((e) => ({
    ...e,
    label: `#${e.experiment_id}`,
  }));
  const datasets = analytics?.datasets || [];

  return (
    <>
      <PageHeader
        eyebrow="Analytics & Export"
        title="Analytics & Reports"
        description="Explore evaluation outcomes, persona characteristics, simulation insights, and exportable reports."
        actions={
          <div style={{ display: "flex", gap: 8 }}>
            {selectedExpId && (
              <a
                href={api.getExperimentCsvUrl(selectedExpId)}
                className="btn btn-secondary"
              >
                <Download size={15} /> Export Selected CSV
              </a>
            )}
            <button className="btn btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print Report
            </button>
          </div>
        }
      />

      <SyntheticDisclaimer text="Reports summarize synthetic personas and simulated product evaluations. You can export experiment results as CSV or print this summary using your browser." />

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <Panel
          title="Average Score by Experiment"
          subtitle="Chronological trend across stored experiments"
        >
          {expTrends.length === 0 ? (
            <EmptyState title="No experiments yet" />
          ) : (
            <div style={{ width: "100%", height: 250 }}>
              <ResponsiveContainer>
                <LineChart data={expTrends} margin={{ top: 10, right: 16, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val) => [`${val} / 100`, "Avg Score"]}
                    labelFormatter={(lbl, payload) =>
                      payload?.[0]?.payload?.feature_name || lbl
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="average_score"
                    stroke="#4338ca"
                    strokeWidth={2.4}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel
          title="Decision Style Distribution"
          subtitle="Behavioral decision-making styles across all personas"
        >
          {decisionDist.length === 0 ? (
            <EmptyState title="No persona data" />
          ) : (
            <div style={{ width: "100%", height: 250 }}>
              <ResponsiveContainer>
                <BarChart
                  data={decisionDist}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 10, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={190} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Personas" fill="#059669" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      {/* Dataset Inventory */}
      <Panel
        title="Workspace Data & Datasets"
        subtitle="Active persona records, simulation storage, and reference datasets"
        className="no-print"
      >
        <div className="grid-3">
          <div style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
              <Database size={16} /> Simulation Storage
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
              Active local workspace database
            </div>
            <div style={{ marginTop: 8, fontSize: 12.5 }}>
              {analytics?.kpis?.persona_count} personas · {analytics?.kpis?.experiment_count} experiments · {analytics?.kpis?.simulation_count} simulations
            </div>
          </div>

          <div style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
              <FileSpreadsheet size={16} /> Persona & Interview History
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
              Saved profiles and conversation context
            </div>
            <div style={{ marginTop: 8, fontSize: 12.5 }}>
              Synchronized across workspace storage
            </div>
          </div>

          <div style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
              <FileSpreadsheet size={16} /> Reference Job Datasets ({datasets.length})
            </div>
            <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 6 }}>
              {datasets.map((d) => (
                <Badge key={d.name}>
                  {d.name} ({d.size_mb} MB)
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      {/* Experiment Report Builder */}
      <Panel
        title="Experiment Summary Report"
        subtitle="Select an experiment to inspect its complete printable summary and export CSV"
        className=""
        actions={
          experiments.length > 0 && (
            <select
              className="select"
              style={{ width: 320 }}
              value={selectedExpId || ""}
              onChange={(e) => setSelectedExpId(Number(e.target.value))}
            >
              {experiments.map((exp) => (
                <option key={exp.experiment_id} value={exp.experiment_id}>
                  #{exp.experiment_id} · {exp.feature_name}
                </option>
              ))}
            </select>
          )
        }
      >
        {!expReport ? (
          <EmptyState title="No experiment selected" description="Create an experiment to generate a report." />
        ) : (
          <div>
            <div style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700 }}>
                #{expReport.experiment.experiment_id} — {expReport.experiment.feature_name}
              </h3>
              <p style={{ color: "var(--text-secondary)", marginTop: 4 }}>
                {expReport.experiment.description}
              </p>
              <div className="mono" style={{ color: "var(--text-muted)", marginTop: 4 }}>
                Created: {expReport.experiment.created_at} · Status: {expReport.experiment.status}
              </div>
            </div>

            <div className="kpi-grid">
              <MetricCard label="Total Personas Evaluated" value={expReport.total} />
              <MetricCard
                label="Average Score"
                value={
                  expReport.summary?.average_score != null
                    ? `${expReport.summary.average_score} / 100`
                    : "—"
                }
              />
              <MetricCard
                label="Score Min / Max"
                value={
                  expReport.summary?.min_score != null
                    ? `${expReport.summary.min_score} / ${expReport.summary.max_score}`
                    : "—"
                }
              />
              <MetricCard
                label="Feedback Records"
                value={expReport.summary?.feedback_count ?? 0}
              />
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Persona</th>
                    <th>Experience</th>
                    <th>Score</th>
                    <th>Simulated Action</th>
                    <th>Feedback</th>
                    <th>Summary / Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {(expReport.results || []).map((r) => (
                    <tr key={r.result_id}>
                      <td>
                        <strong>{r.persona_name}</strong>
                        <div className="mono" style={{ color: "var(--text-muted)" }}>
                          {r.persona_id}
                        </div>
                      </td>
                      <td>{r.experience_level}</td>
                      <td className="tabular">{r.evaluation_score}/100</td>
                      <td>{r.simulated_action}</td>
                      <td>
                        {r.feedback_type ? <SentimentBadge type={r.feedback_type} /> : "—"}
                      </td>
                      <td style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                        {r.response_summary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Panel>
    </>
  );
}
