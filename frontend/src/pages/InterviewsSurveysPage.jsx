import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Bot,
  ClipboardList,
  History,
  MessageSquareText,
  Send,
} from "lucide-react";
import { api } from "../api/client";
import { useSystem } from "../context/useSystem";
import {
  Badge,
  EmptyState,
  ErrorAlert,
  LoadingPanel,
  PageHeader,
  Panel,
  SyntheticDisclaimer,
  TraitLevelBadge,
} from "../components/UiPrimitives";

const SUGGESTED_QUESTIONS = [
  "What worries you most when searching for internships or entry-level jobs?",
  "How do you decide whether a job posting is trustworthy?",
  "How important is transparent salary information before applying?",
  "What makes you abandon a job application form?",
];

export function InterviewsSurveysPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToast } = useSystem();

  const [personas, setPersonas] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("persona") || "");
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState(null);

  const [activeTab, setActiveTab] = useState("interview");
  const [useAi, setUseAi] = useState(true);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);

  const [historyData, setHistoryData] = useState(null);
  const [sessionTranscript, setSessionTranscript] = useState([]);
  const [surveyData, setSurveyData] = useState(null);
  const [loadingPersonaData, setLoadingPersonaData] = useState(false);

  useEffect(() => {
    api
      .getPersonas()
      .then((data) => {
        const list = data.personas || [];
        setPersonas(list);
        if (!selectedId && list.length > 0) {
          setSelectedId(list[0].persona_id);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingList(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectPersona = (nextId) => {
    setSelectedId(nextId);
    setSessionTranscript([]);
    setLoadingPersonaData(true);
    setSearchParams({ persona: nextId }, { replace: true });
  };

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    Promise.all([
      api.getPersonaInteractions(selectedId),
      api.getPersonaSurvey(selectedId),
    ])
      .then(([hist, survey]) => {
        if (!active) return;
        setHistoryData(hist);
        setSurveyData(survey);
      })
      .catch((err) => {
        if (active) addToast("error", "Failed to load persona context", err.message);
      })
      .finally(() => {
        if (active) setLoadingPersonaData(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, addToast]);

  const selectedPersona = personas.find((p) => p.persona_id === selectedId);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!selectedId || !question.trim()) return;
    setAsking(true);
    try {
      const res = await api.conductInterview(selectedId, question.trim(), useAi);
      setSessionTranscript((prev) => [...prev, res]);
      setHistoryData((prev) => ({
        ...(prev || {}),
        total_interactions: res.total_interactions,
        interactions: res.interactions,
        active_context: (res.interactions || []).slice(-5),
      }));
      setQuestion("");
      if (res.response_source === "ollama_unavailable_fallback") {
        addToast(
          "warning",
          "Ollama unavailable — Rule-based answer returned",
          "Rule-based fallback answers are not saved to interaction memory."
        );
      }
    } catch (err) {
      addToast("error", "Interview failed", err.message);
    } finally {
      setAsking(false);
    }
  };

  if (loadingList) {
    return (
      <>
        <PageHeader eyebrow="User Research" title="Interviews & Surveys" />
        <LoadingPanel height={360} />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader eyebrow="User Research" title="Interviews & Surveys" />
        <ErrorAlert title="Unable to load personas" message={error} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Synthetic Research"
        title="Interviews & Surveys"
        description="Ask research questions to synthetic personas with conversation memory, or review structured survey responses."
      />

      <SyntheticDisclaimer text="Interview and survey responses are synthesized from persona attributes and interaction memory. AI responses use local Ollama (llama3.2:3b); surveys map persona traits directly to structured answers." />

      <div className="grid-split-left">
        {/* Persona Selector & Memory Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Panel title="Select Synthetic Persona" subtitle={`${personas.length} personas available`}>
            <div className="field">
              <label htmlFor="interview-persona">Active Persona</label>
              <select
                id="interview-persona"
                className="select"
                value={selectedId}
                onChange={(e) => handleSelectPersona(e.target.value)}
              >
                {personas.map((p) => (
                  <option key={p.persona_id} value={p.persona_id}>
                    {p.name} ({p.experience_level} · {p.persona_id})
                  </option>
                ))}
              </select>
            </div>

            {selectedPersona && (
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: 13 }}>
                  <strong>Goal:</strong> {selectedPersona.career_goal}
                </div>
                <div style={{ fontSize: 13 }}>
                  <strong>Pain Point:</strong> {selectedPersona.pain_point}
                </div>
                <div style={{ fontSize: 13 }}>
                  <strong>Decision Style:</strong> {selectedPersona.decision_style}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                  <TraitLevelBadge label="Trust" value={selectedPersona.trust_in_platform} />
                  <TraitLevelBadge label="Privacy" value={selectedPersona.privacy_concern} />
                  <TraitLevelBadge label="Budget" value={selectedPersona.budget_sensitivity} />
                  <TraitLevelBadge label="Motivation" value={selectedPersona.motivation_level} />
                </div>
              </div>
            )}
          </Panel>

          <Panel
            title="Interaction Memory (Context)"
            subtitle="Last 5 AI interactions passed into prompt"
            actions={
              <Badge tone="accent">
                <History size={12} /> {historyData?.total_interactions ?? 0} total
              </Badge>
            }
          >
            {loadingPersonaData ? (
              <div className="skeleton" style={{ height: 120 }} />
            ) : !historyData?.interactions?.length ? (
              <EmptyState
                icon={History}
                title="No saved memory yet"
                description="Ask an AI interview question to save interactions to this persona's memory."
              />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 380, overflowY: "auto" }}>
                {historyData.interactions.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 10,
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)",
                      background: "var(--bg-subtle)",
                      fontSize: 12.5,
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>Q: {item.question}</div>
                    <div style={{ color: "var(--text-secondary)", marginTop: 4 }}>{item.response}</div>
                    <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                      {item.timestamp}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        {/* Main Interview / Survey Workspace */}
        <Panel>
          <div className="tabs">
            <button
              className={`tab-btn ${activeTab === "interview" ? "active" : ""}`}
              onClick={() => setActiveTab("interview")}
            >
              <MessageSquareText size={14} style={{ marginRight: 6, verticalAlign: "text-bottom" }} />
              Synthetic Interview
            </button>
            <button
              className={`tab-btn ${activeTab === "survey" ? "active" : ""}`}
              onClick={() => setActiveTab("survey")}
            >
              <ClipboardList size={14} style={{ marginRight: 6, verticalAlign: "text-bottom" }} />
              Synthetic Survey (5 Questions)
            </button>
          </div>

          {activeTab === "interview" ? (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  marginBottom: 14,
                }}
              >
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={useAi}
                    onChange={(e) => setUseAi(e.target.checked)}
                  />
                  <span>
                    Use Ollama (<span className="mono">llama3.2:3b</span>) with interaction memory
                  </span>
                </label>
                <Badge tone={useAi ? "accent" : "neutral"}>
                  {useAi ? "AI + Memory Mode" : "Rule-Based Keyword Mode"}
                </Badge>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setQuestion(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAsk} style={{ display: "flex", gap: 10, marginBottom: 18 }}>
                <input
                  className="input"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Enter a user research interview question..."
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={asking || !selectedId}>
                  <Send size={15} />
                  {asking ? "Generating..." : "Ask"}
                </button>
              </form>

              {sessionTranscript.length === 0 ? (
                <EmptyState
                  icon={Bot}
                  title="Start a synthetic interview"
                  description="Ask a question above or select a suggested prompt. Previous saved interactions for this persona are automatically injected as context."
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {sessionTranscript.map((turn, idx) => (
                    <div
                      key={idx}
                      style={{
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius-md)",
                        padding: 14,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                        <strong style={{ fontSize: 13.5 }}>Q: {turn.question}</strong>
                        {turn.response_source === "ollama" ? (
                          <Badge tone="success">Ollama AI · Saved to Memory</Badge>
                        ) : turn.response_source === "ollama_unavailable_fallback" ? (
                          <Badge tone="warning">
                            <AlertTriangle size={12} /> Rule-Based Fallback
                          </Badge>
                        ) : (
                          <Badge tone="info">Rule-Based Response</Badge>
                        )}
                      </div>
                      <p style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.6 }}>
                        {turn.response}
                      </p>
                      {turn.ollama_error && (
                        <div className="field-hint" style={{ color: "var(--warning)", marginTop: 6 }}>
                          Ollama fallback reason: {turn.ollama_error}
                        </div>
                      )}
                      <div className="field-hint" style={{ marginTop: 6 }}>
                        Prior memory turns passed to prompt: {turn.memory_context_used?.length || 0}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="alert alert-info" style={{ marginBottom: 16 }}>
                <span>
                  This 5-question survey translates the persona&apos;s psychological and behavioral traits into structured research responses.
                </span>
              </div>

              {loadingPersonaData ? (
                <div className="skeleton" style={{ height: 240 }} />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {(surveyData?.responses || []).map((item) => (
                    <div
                      key={item.number}
                      style={{
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius-sm)",
                        padding: 14,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                        <strong style={{ fontSize: 13.5 }}>
                          {item.number}. {item.question}
                        </strong>
                        <TraitLevelBadge label={item.trait_label} value={item.trait_value} />
                      </div>
                      <p style={{ marginTop: 6, color: "var(--text-secondary)", fontSize: 13.5 }}>
                        {item.response}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
