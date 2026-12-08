import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Dice5,
  Save,
  Sparkles,
} from "lucide-react";
import { api } from "../api/client";
import { useSystem } from "../context/useSystem";
import {
  Badge,
  ErrorAlert,
  LoadingPanel,
  PageHeader,
  Panel,
  SyntheticDisclaimer,
  TraitLevelBadge,
} from "../components/UiPrimitives";

const INITIAL_FORM = {
  name: "Aarav Menon",
  age: 22,
  education: "B.Tech Information Technology",
  experience_level: "Internship seeker",
  career_goal: "Find a software development internship",
  skills: "Python; SQL; HTML; CSS",
  job_preference: "Remote",
  motivation: "High",
  pain_point: "Many listings ask for prior experience",
  decision_style: "Careful and evidence-based",
  risk_tolerance: "Medium",
  budget_sensitivity: "High",
  openness_to_opportunities: "High",
  privacy_concern: "Medium",
  motivation_level: "High",
  trust_in_platform: "Medium",
  use_ai: true,
};

export function CreatePersonaPage() {
  const navigate = useNavigate();
  const { addToast, health } = useSystem();

  const [options, setOptions] = useState(null);
  const [loadingOpts, setLoadingOpts] = useState(true);
  const [optsError, setOptsError] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [genError, setGenError] = useState(null);
  const [previewResult, setPreviewResult] = useState(null);

  useEffect(() => {
    api
      .getPersonaOptions()
      .then((data) => setOptions(data))
      .catch((err) => setOptsError(err.message))
      .finally(() => setLoadingOpts(false));
  }, []);

  const ageValidationError = useMemo(() => {
    const ageNum = Number(form.age);
    if (!Number.isInteger(ageNum) || ageNum < 18 || ageNum > 100) {
      return "Age must be a whole number between 18 and 100.";
    }
    const range = options?.age_ranges?.[form.experience_level];
    if (range && (ageNum < range[0] || ageNum > range[1])) {
      return `For "${form.experience_level}", expected age range is ${range[0]}–${range[1]} years.`;
    }
    return null;
  }, [form.age, form.experience_level, options]);

  const attributeConflictWarning = useMemo(() => {
    if (
      form.career_goal.toLowerCase().includes("remote job") &&
      form.job_preference.toLowerCase() === "on-site"
    ) {
      return "Career goal mentions a remote job, while Job Preference is On-site.";
    }
    return null;
  }, [form.career_goal, form.job_preference]);

  const handleRandomFill = () => {
    if (!options) return;
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const exp = pick(options.experience_level);
    const [minA, maxA] = options.age_ranges[exp] || [20, 26];
    const age = Math.floor(Math.random() * (maxA - minA + 1)) + minA;
    setForm((prev) => ({
      ...prev,
      name: pick(options.names),
      age,
      education: pick(options.education),
      experience_level: exp,
      career_goal: pick(options.career_goal),
      skills: pick(options.skills),
      job_preference: pick(options.job_preference),
      motivation: pick(options.motivation),
      pain_point: pick(options.pain_point),
      decision_style: pick(options.decision_style),
      risk_tolerance: pick(options.risk_tolerance),
      budget_sensitivity: pick(options.budget_sensitivity),
      openness_to_opportunities: pick(options.openness_to_opportunities),
      privacy_concern: pick(options.privacy_concern),
      motivation_level: pick(options.motivation_level),
      trust_in_platform: pick(options.trust_in_platform),
    }));
    setPreviewResult(null);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenError(null);
    setGenerating(true);
    try {
      const res = await api.previewCustomPersona(form);
      setPreviewResult(res);
      if (res.generation_method === "ollama") {
        addToast("success", "AI Behavioral Summary Generated", "Generated via local Ollama (llama3.2:3b). Review and save below.");
      } else if (res.generation_method === "ollama_unavailable_fallback") {
        addToast("warning", "Ollama Unavailable — Rule-Based Fallback Used", res.ollama_error || "Could not reach Ollama.");
      } else {
        addToast("info", "Rule-Based Summary Generated", "Generated using trait-based rules.");
      }
    } catch (err) {
      const msg = Array.isArray(err.detail?.errors)
        ? err.detail.errors.join(" · ")
        : err.message;
      setGenError(msg);
      addToast("error", "Generation failed", msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!previewResult?.persona) return;
    setSaving(true);
    try {
      const res = await api.savePersona(previewResult.persona);
      addToast("success", "Persona Saved", `${res.persona.name} (${res.persona.persona_id}) added to your persona library.`);
      navigate(`/personas/${res.persona.persona_id}`);
    } catch (err) {
      addToast("error", "Save failed", err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loadingOpts) {
    return (
      <>
        <PageHeader eyebrow="Behavioral Profiles" title="Create Persona" />
        <LoadingPanel height={400} />
      </>
    );
  }

  if (optsError) {
    return (
      <>
        <PageHeader eyebrow="Behavioral Profiles" title="Create Persona" />
        <ErrorAlert title="Unable to load generator options" message={optsError} />
      </>
    );
  }

  const ollamaOnline = Boolean(health?.ollama?.reachable && health?.ollama?.model_available);

  return (
    <>
      <PageHeader
        eyebrow="Behavioral Profiles"
        title="Create Persona"
        description="Generate a synthetic user profile with unique characteristics, preferences, and AI-assisted behavioral patterns."
        actions={
          <button type="button" className="btn btn-secondary" onClick={handleRandomFill}>
            <Dice5 size={15} /> Fill Random Sample
          </button>
        }
      />

      <SyntheticDisclaimer text="Ollama runs the pretrained llama3.2:3b model locally to synthesize behavioral summaries from your attributes. No model fine-tuning is performed, and generated personas are fictional." />

      <div className="grid-split">
        <form onSubmit={handleGenerate}>
          {/* 1. Basic Profile */}
          <div className="form-section">
            <div className="form-section-title">1. Basic Profile</div>
            <div className="form-section-desc">Core demographic and educational background.</div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-name">Full Name</label>
                <input
                  id="p-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="p-age">Age</label>
                <input
                  id="p-age"
                  type="number"
                  min={18}
                  max={100}
                  className="input"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  required
                />
                {ageValidationError && <span className="field-error">{ageValidationError}</span>}
              </div>

              <div className="field full">
                <label htmlFor="p-edu">Education</label>
                <select
                  id="p-edu"
                  className="select"
                  value={form.education}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                >
                  {options.education.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 2. Professional Profile */}
          <div className="form-section">
            <div className="form-section-title">2. Professional Profile</div>
            <div className="form-section-desc">Experience tier, career objective, skills, and work mode preference.</div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-exp">Experience Level</label>
                <select
                  id="p-exp"
                  className="select"
                  value={form.experience_level}
                  onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                >
                  {options.experience_level.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                <span className="field-hint">
                  Valid age range:{" "}
                  {options.age_ranges[form.experience_level]?.join("–") || "18–100"} yrs
                </span>
              </div>

              <div className="field">
                <label htmlFor="p-pref">Job Preference</label>
                <select
                  id="p-pref"
                  className="select"
                  value={form.job_preference}
                  onChange={(e) => setForm({ ...form, job_preference: e.target.value })}
                >
                  {options.job_preference.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="field full">
                <label htmlFor="p-goal">Career Goal</label>
                <input
                  id="p-goal"
                  className="input"
                  list="goal-suggestions"
                  value={form.career_goal}
                  onChange={(e) => setForm({ ...form, career_goal: e.target.value })}
                  required
                />
                <datalist id="goal-suggestions">
                  {options.career_goal.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </div>

              <div className="field full">
                <label htmlFor="p-skills">Skills</label>
                <input
                  id="p-skills"
                  className="input"
                  list="skill-suggestions"
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  required
                />
                <datalist id="skill-suggestions">
                  {options.skills.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          {/* 3. Behavioral Preferences */}
          <div className="form-section">
            <div className="form-section-title">3. Behavioral Preferences</div>
            <div className="form-section-desc">Job-search friction points, decision-making style, and economic sensitivity.</div>
            <div className="form-grid">
              <div className="field full">
                <label htmlFor="p-pain">Primary Pain Point</label>
                <input
                  id="p-pain"
                  className="input"
                  list="pain-suggestions"
                  value={form.pain_point}
                  onChange={(e) => setForm({ ...form, pain_point: e.target.value })}
                  required
                />
                <datalist id="pain-suggestions">
                  {options.pain_point.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>

              <div className="field">
                <label htmlFor="p-decision">Decision Style</label>
                <select
                  id="p-decision"
                  className="select"
                  value={form.decision_style}
                  onChange={(e) => setForm({ ...form, decision_style: e.target.value })}
                >
                  {options.decision_style.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="p-budget">Budget Sensitivity</label>
                <select
                  id="p-budget"
                  className="select"
                  value={form.budget_sensitivity}
                  onChange={(e) => setForm({ ...form, budget_sensitivity: e.target.value })}
                >
                  {options.budget_sensitivity.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="p-risk">Risk Tolerance</label>
                <select
                  id="p-risk"
                  className="select"
                  value={form.risk_tolerance}
                  onChange={(e) => setForm({ ...form, risk_tolerance: e.target.value })}
                >
                  {options.risk_tolerance.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="p-mot-base">Base Motivation</label>
                <select
                  id="p-mot-base"
                  className="select"
                  value={form.motivation}
                  onChange={(e) => setForm({ ...form, motivation: e.target.value })}
                >
                  {options.motivation.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 4. Psychological Profile */}
          <div className="form-section">
            <div className="form-section-title">4. Psychological Profile</div>
            <div className="form-section-desc">Attitudes and confidence traits that shape how this persona evaluates products.</div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-openness">Openness to Opportunities</label>
                <select
                  id="p-openness"
                  className="select"
                  value={form.openness_to_opportunities}
                  onChange={(e) => setForm({ ...form, openness_to_opportunities: e.target.value })}
                >
                  {options.openness_to_opportunities.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="p-privacy">Privacy Concern</label>
                <select
                  id="p-privacy"
                  className="select"
                  value={form.privacy_concern}
                  onChange={(e) => setForm({ ...form, privacy_concern: e.target.value })}
                >
                  {options.privacy_concern.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="p-trust">Trust in Platform</label>
                <select
                  id="p-trust"
                  className="select"
                  value={form.trust_in_platform}
                  onChange={(e) => setForm({ ...form, trust_in_platform: e.target.value })}
                >
                  {options.trust_in_platform.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="p-mot-lvl">Motivation Level</label>
                <select
                  id="p-mot-lvl"
                  className="select"
                  value={form.motivation_level}
                  onChange={(e) => setForm({ ...form, motivation_level: e.target.value })}
                >
                  {options.motivation_level.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 5. Generation Context & Engine */}
          <div className="form-section">
            <div className="form-section-title">5. Context & Behavioral Summary Generation</div>
            <div className="form-section-desc">
              Choose whether to generate a natural-language behavioral summary with local Ollama (<span className="mono">llama3.2:3b</span>) or trait-based rules.
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={form.use_ai}
                onChange={(e) => setForm({ ...form, use_ai: e.target.checked })}
              />
              <span>
                <strong>Use Ollama AI (llama3.2:3b)</strong>{" "}
                <span style={{ color: "var(--text-muted)" }}>
                  — falls back to rule-based summary if Ollama is offline
                </span>
              </span>
            </label>

            {!ollamaOnline && form.use_ai && (
              <div className="alert alert-warning" style={{ marginTop: 12 }}>
                <AlertTriangle size={16} />
                <span>
                  Ollama service / <span className="mono">llama3.2:3b</span> is currently not verified as reachable. Generation will fall back to rule-based rules if Ollama fails.
                </span>
              </div>
            )}

            {attributeConflictWarning && (
              <div className="alert alert-warning" style={{ marginTop: 12 }}>
                <AlertTriangle size={16} />
                <span>Attribute Warning: {attributeConflictWarning}</span>
              </div>
            )}

            {genError && (
              <div style={{ marginTop: 12 }}>
                <ErrorAlert title="Validation or generation error" message={genError} />
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={generating || Boolean(ageValidationError)}
              >
                <Sparkles size={15} />
                {generating ? "Generating Persona..." : "Generate Persona"}
              </button>
            </div>
          </div>
        </form>

        {/* Preview & Save Output Column */}
        <div style={{ position: "sticky", top: 82 }}>
          <Panel
            title="Generated Persona Preview"
            subtitle="Review the generated profile and behavioral summary before saving"
          >
            {!previewResult ? (
              <div style={{ padding: "28px 10px", textAlign: "center", color: "var(--text-muted)" }}>
                <Bot size={32} style={{ marginBottom: 10, opacity: 0.6 }} />
                <div style={{ fontWeight: 600, color: "var(--text-primary)", marginBottom: 4 }}>
                  Ready to Generate
                </div>
                <p style={{ fontSize: 13 }}>
                  Complete the profile sections and click <strong>Generate Persona</strong> to preview the behavioral summary and baseline evaluation before saving.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{previewResult.persona.name}</div>
                    <div className="mono" style={{ color: "var(--text-muted)" }}>
                      {previewResult.persona.persona_id}
                    </div>
                  </div>
                  {previewResult.generation_method === "ollama" ? (
                    <Badge tone="success">
                      <CheckCircle2 size={12} /> AI-Generated (Ollama llama3.2:3b)
                    </Badge>
                  ) : previewResult.generation_method === "ollama_unavailable_fallback" ? (
                    <Badge tone="warning">
                      <AlertTriangle size={12} /> Rule-Based Fallback (Ollama Failed)
                    </Badge>
                  ) : (
                    <Badge tone="info">Rule-Based Profile</Badge>
                  )}
                </div>

                {previewResult.ollama_error && (
                  <div className="alert alert-warning">
                    <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                    <div>
                      <strong>Ollama Error:</strong> {previewResult.ollama_error}. Rule-based summary was generated instead.
                    </div>
                  </div>
                )}

                <div
                  style={{
                    background: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-sm)",
                    padding: 14,
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 600, textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 6 }}>
                    Behavioral Summary
                  </div>
                  <p style={{ fontSize: 13.5, lineHeight: 1.6 }}>
                    {previewResult.persona.behavior_summary}
                  </p>
                </div>

                <div style={{ fontSize: 13, display: "grid", gap: 6 }}>
                  <div><strong>Career Goal:</strong> {previewResult.persona.career_goal}</div>
                  <div><strong>Main Pain Point:</strong> {previewResult.persona.pain_point}</div>
                  <div><strong>Decision Style:</strong> {previewResult.persona.decision_style}</div>
                  <div><strong>Skills:</strong> {previewResult.persona.skills}</div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  <TraitLevelBadge label="Trust" value={previewResult.persona.trust_in_platform} />
                  <TraitLevelBadge label="Privacy" value={previewResult.persona.privacy_concern} />
                  <TraitLevelBadge label="Risk" value={previewResult.persona.risk_tolerance} />
                  <TraitLevelBadge label="Budget" value={previewResult.persona.budget_sensitivity} />
                  <TraitLevelBadge label="Openness" value={previewResult.persona.openness_to_opportunities} />
                  <TraitLevelBadge label="Motivation" value={previewResult.persona.motivation_level} />
                </div>

                {previewResult.preview_evaluation && (
                  <div
                    style={{
                      borderTop: "1px solid var(--border)",
                      paddingTop: 12,
                      fontSize: 12.5,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 600 }}>Baseline Simulation Preview</span>
                      <Badge tone="accent">
                        {previewResult.preview_evaluation.score} / 100
                      </Badge>
                    </div>
                    <div style={{ color: "var(--text-secondary)", marginTop: 4 }}>
                      Simulated Action: <strong>{previewResult.preview_evaluation.action}</strong>
                    </div>
                    <div style={{ color: "var(--text-muted)", fontSize: 11.5, marginTop: 2 }}>
                      {previewResult.preview_evaluation.note}
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", gap: 10, paddingTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={handleSave}
                    disabled={saving}
                  >
                    <Save size={15} />
                    {saving ? "Saving Persona..." : "Save Persona"}
                  </button>
                  <Link to="/personas" className="btn btn-secondary">
                    Discard
                  </Link>
                </div>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
