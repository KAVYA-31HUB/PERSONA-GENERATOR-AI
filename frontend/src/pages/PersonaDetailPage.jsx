import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  MessageSquareText,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { api } from "../api/client";
import { useSystem } from "../context/useSystem";
import {
  Badge,
  ConfirmModal,
  EmptyState,
  ErrorAlert,
  LoadingPanel,
  PageHeader,
  Panel,
  SentimentBadge,
  TraitLevelBadge,
} from "../components/UiPrimitives";

export function PersonaDetailPage() {
  const { personaId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useSystem();

  const [detail, setDetail] = useState(null);
  const [options, setOptions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, opts] = await Promise.all([
        api.getPersonaDetail(personaId),
        api.getPersonaOptions(),
      ]);
      setDetail(data);
      setForm(data.persona);
      setOptions(opts);
    } catch (err) {
      setError(err.message || "Failed to load persona details");
    } finally {
      setLoading(false);
    }
  }, [personaId]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getPersonaDetail(personaId), api.getPersonaOptions()])
      .then(([data, opts]) => {
        if (!active) return;
        setDetail(data);
        setForm(data.persona);
        setOptions(opts);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load persona details");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [personaId]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updatePersona(personaId, form);
      addToast("success", "Persona updated", res.message);
      setEditing(false);
      await loadDetail();
    } catch (err) {
      const extra = Array.isArray(err.detail?.errors)
        ? err.detail.errors.join("; ")
        : err.message;
      addToast("error", "Update failed", extra);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await api.deletePersona(personaId);
      addToast("success", "Persona deleted", res.message);
      navigate("/personas");
    } catch (err) {
      addToast("error", "Cannot delete persona", err.message);
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <>
        <PageHeader eyebrow="Persona Profile" title="Loading persona..." />
        <LoadingPanel height={320} />
      </>
    );
  }

  if (error || !detail) {
    return (
      <>
        <PageHeader
          eyebrow="Persona Profile"
          title="Persona Unavailable"
          actions={
            <Link to="/personas" className="btn btn-secondary">
              <ArrowLeft size={15} /> Back to Personas
            </Link>
          }
        />
        <ErrorAlert title="Unable to load persona" message={error} onRetry={loadDetail} />
      </>
    );
  }

  const { persona, validation_errors, attribute_warnings, behavior_warnings, interactions, simulations } = detail;
  const allWarnings = [...(attribute_warnings || []), ...(behavior_warnings || [])];

  return (
    <>
      <PageHeader
        eyebrow={`Persona Profile · ${persona.persona_id}`}
        title={persona.name}
        description={`${persona.age} years old · ${persona.experience_level} · ${persona.education}`}
        actions={
          <>
            <Link to="/personas" className="btn btn-secondary">
              <ArrowLeft size={15} /> All Personas
            </Link>
            <Link to={`/interviews?persona=${persona.persona_id}`} className="btn btn-secondary">
              <MessageSquareText size={15} /> Interview & Survey
            </Link>
            {!editing && (
              <button className="btn btn-secondary" onClick={() => setEditing(true)}>
                <Edit3 size={15} /> Edit
              </button>
            )}
            <button className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={15} /> Delete
            </button>
          </>
        }
      />

      {/* Validation & Consistency */}
      {(validation_errors?.length > 0 || allWarnings.length > 0) && (
        <div className="alert alert-warning" style={{ marginBottom: 18 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Validation & Consistency Notes</strong>
            <ul style={{ margin: "6px 0 0 18px", padding: 0 }}>
              {validation_errors.map((err, i) => (
                <li key={`v-${i}`}>{err}</li>
              ))}
              {allWarnings.map((w, i) => (
                <li key={`w-${i}`}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {editing ? (
        <Panel
          title="Edit Persona Attributes"
          subtitle="Updates are validated for attribute consistency and saved to your workspace."
          actions={
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setEditing(false);
                setForm(persona);
              }}
            >
              <X size={15} /> Cancel
            </button>
          }
        >
          <form onSubmit={handleSave}>
            <div className="form-grid">
              <div className="field">
                <label>Name</label>
                <input
                  className="input"
                  value={form.name || ""}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Age</label>
                <input
                  type="number"
                  min={18}
                  max={100}
                  className="input"
                  value={form.age || ""}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Education</label>
                <select
                  className="select"
                  value={form.education || ""}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                >
                  {(options?.education || []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Experience Level</label>
                <select
                  className="select"
                  value={form.experience_level || ""}
                  onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                >
                  {(options?.experience_level || []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Career Goal</label>
                <input
                  className="input"
                  value={form.career_goal || ""}
                  onChange={(e) => setForm({ ...form, career_goal: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Skills</label>
                <input
                  className="input"
                  value={form.skills || ""}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Job Preference</label>
                <select
                  className="select"
                  value={form.job_preference || ""}
                  onChange={(e) => setForm({ ...form, job_preference: e.target.value })}
                >
                  {(options?.job_preference || []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Pain Point</label>
                <input
                  className="input"
                  value={form.pain_point || ""}
                  onChange={(e) => setForm({ ...form, pain_point: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Decision Style</label>
                <select
                  className="select"
                  value={form.decision_style || ""}
                  onChange={(e) => setForm({ ...form, decision_style: e.target.value })}
                >
                  {(options?.decision_style || []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              {[
                ["motivation", "Motivation"],
                ["motivation_level", "Motivation Level"],
                ["risk_tolerance", "Risk Tolerance"],
                ["budget_sensitivity", "Budget Sensitivity"],
                ["openness_to_opportunities", "Openness to Opportunities"],
                ["privacy_concern", "Privacy Concern"],
                ["trust_in_platform", "Trust in Platform"],
              ].map(([key, label]) => (
                <div className="field" key={key}>
                  <label>{label}</label>
                  <select
                    className="select"
                    value={form[key] || ""}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  >
                    {["Low", "Medium", "High"].map((lvl) => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>
              ))}
              <div className="field full">
                <label>Behavioral Summary</label>
                <textarea
                  className="textarea"
                  rows={4}
                  value={form.behavior_summary || ""}
                  onChange={(e) => setForm({ ...form, behavior_summary: e.target.value })}
                  required
                />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setEditing(false);
                  setForm(persona);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} /> {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </Panel>
      ) : (
        <div className="grid-split">
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Panel
              title="Behavioral Summary"
              subtitle="Natural-language synthesis of job-search habits, decision patterns, and concerns"
              actions={
                validation_errors.length === 0 && allWarnings.length === 0 ? (
                  <Badge tone="success">
                    <CheckCircle2 size={12} /> Consistent Profile
                  </Badge>
                ) : (
                  <Badge tone="warning">Has Consistency Warnings</Badge>
                )
              }
            >
              <p style={{ fontSize: 14.5, lineHeight: 1.65, color: "var(--text-primary)" }}>
                {persona.behavior_summary}
              </p>
              <div style={{ marginTop: 14, fontSize: 12, color: "var(--text-muted)" }}>
                Created: <span className="mono">{persona.created_at || "Unknown"}</span>
              </div>
            </Panel>

            <Panel
              title="Demographic & Professional Attributes"
              subtitle="Background, career goals, and skills"
            >
              <div className="form-grid">
                <div>
                  <div className="field-hint">Age</div>
                  <div style={{ fontWeight: 600 }}>{persona.age}</div>
                </div>
                <div>
                  <div className="field-hint">Education</div>
                  <div style={{ fontWeight: 600 }}>{persona.education}</div>
                </div>
                <div>
                  <div className="field-hint">Experience Level</div>
                  <div style={{ fontWeight: 600 }}>{persona.experience_level}</div>
                </div>
                <div>
                  <div className="field-hint">Job Preference</div>
                  <div style={{ fontWeight: 600 }}>{persona.job_preference}</div>
                </div>
                <div className="field full">
                  <div className="field-hint">Career Goal</div>
                  <div style={{ fontWeight: 600 }}>{persona.career_goal}</div>
                </div>
                <div className="field full">
                  <div className="field-hint">Skills</div>
                  <div style={{ fontWeight: 500 }}>{persona.skills}</div>
                </div>
                <div className="field full">
                  <div className="field-hint">Primary Pain Point</div>
                  <div style={{ fontWeight: 500 }}>{persona.pain_point}</div>
                </div>
              </div>
            </Panel>

            <Panel
              title="Interaction Memory & Context"
              subtitle="Previous interview responses retained as context for consistent follow-up answers"
              actions={
                <Link to={`/interviews?persona=${persona.persona_id}`} className="btn btn-secondary btn-sm">
                  Open Interview
                </Link>
              }
            >
              {interactions.length === 0 ? (
                <EmptyState
                  title="No interview history yet"
                  description="AI-generated interview responses for this persona are stored here and passed (up to last 5 turns) as memory context."
                  action={
                    <Link to={`/interviews?persona=${persona.persona_id}`} className="btn btn-primary btn-sm">
                      Conduct Interview
                    </Link>
                  }
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {interactions.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius-sm)",
                        padding: 12,
                        background: "var(--bg-subtle)",
                      }}
                    >
                      <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
                        Q: {item.question}
                      </div>
                      <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                        {item.response}
                      </div>
                      <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>
                        {item.timestamp}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Panel
              title="Psychological & Behavioral Traits"
              subtitle="Factors used during product evaluations and user journey simulations"
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <div className="field-hint">Decision Style</div>
                  <div style={{ fontWeight: 600, marginTop: 2 }}>{persona.decision_style}</div>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <TraitLevelBadge label="Motivation" value={persona.motivation} />
                  <TraitLevelBadge label="Motivation Level" value={persona.motivation_level} />
                  <TraitLevelBadge label="Trust in Platform" value={persona.trust_in_platform} />
                  <TraitLevelBadge label="Privacy Concern" value={persona.privacy_concern} />
                  <TraitLevelBadge label="Risk Tolerance" value={persona.risk_tolerance} />
                  <TraitLevelBadge label="Budget Sensitivity" value={persona.budget_sensitivity} />
                  <TraitLevelBadge label="Openness" value={persona.openness_to_opportunities} />
                </div>
              </div>
            </Panel>

            <Panel
              title="Simulation History"
              subtitle={`${simulations.length} recorded simulation run(s)`}
            >
              {simulations.length === 0 ? (
                <EmptyState
                  title="Not yet evaluated"
                  description="Include this persona in an experiment or journey simulation."
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {simulations.map((sim) => (
                    <div
                      key={sim.result_id}
                      style={{
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius-sm)",
                        padding: 12,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <strong style={{ fontSize: 13 }}>{sim.feature_name}</strong>
                        <Badge tone="accent">{sim.evaluation_score}/100</Badge>
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                        Action: <strong>{sim.simulated_action}</strong>
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                        {sim.response_summary}
                      </div>
                      {sim.feedback_type && (
                        <div style={{ marginTop: 6 }}>
                          <SentimentBadge type={sim.feedback_type} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteOpen}
        title="Delete Synthetic Persona"
        message={`Are you sure you want to delete ${persona.name} (${persona.persona_id})? Note: personas linked to existing experiment results cannot be deleted so experiment history stays intact.`}
        confirmLabel="Delete Persona"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </>
  );
}
