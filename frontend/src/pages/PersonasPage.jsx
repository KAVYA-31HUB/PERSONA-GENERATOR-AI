import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpDown,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { api } from "../api/client";
import { useSystem } from "../context/useSystem";
import {
  Badge,
  EmptyState,
  ErrorAlert,
  LoadingCards,
  PageHeader,
  Panel,
  SyntheticDisclaimer,
  TraitLevelBadge,
} from "../components/UiPrimitives";

export function PersonasPage() {
  const navigate = useNavigate();
  const { addToast } = useSystem();
  const [personas, setPersonas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quickGenerating, setQuickGenerating] = useState(false);

  const [search, setSearch] = useState("");
  const [experienceFilter, setExperienceFilter] = useState("All");
  const [educationFilter, setEducationFilter] = useState("All");
  const [trustFilter, setTrustFilter] = useState("All");
  const [privacyFilter, setPrivacyFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("grid");

  const loadPersonas = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getPersonas();
      setPersonas(data.personas || []);
    } catch (err) {
      setError(err.message || "Failed to load personas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .getPersonas()
      .then((data) => {
        if (!active) return;
        setPersonas(data.personas || []);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load personas");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const experienceOptions = useMemo(
    () => ["All", ...new Set(personas.map((p) => p.experience_level).filter(Boolean))],
    [personas]
  );
  const educationOptions = useMemo(
    () => ["All", ...new Set(personas.map((p) => p.education).filter(Boolean))],
    [personas]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = personas.filter((p) => {
      if (experienceFilter !== "All" && p.experience_level !== experienceFilter) return false;
      if (educationFilter !== "All" && p.education !== educationFilter) return false;
      if (trustFilter !== "All" && p.trust_in_platform !== trustFilter) return false;
      if (privacyFilter !== "All" && p.privacy_concern !== privacyFilter) return false;
      if (!q) return true;
      return [
        p.persona_id,
        p.name,
        p.career_goal,
        p.skills,
        p.education,
        p.experience_level,
        p.pain_point,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });

    list.sort((a, b) => {
      if (sortBy === "newest") return (b.created_at || "").localeCompare(a.created_at || "");
      if (sortBy === "oldest") return (a.created_at || "").localeCompare(b.created_at || "");
      if (sortBy === "name_asc") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "age_asc") return Number(a.age || 0) - Number(b.age || 0);
      if (sortBy === "age_desc") return Number(b.age || 0) - Number(a.age || 0);
      return 0;
    });

    return list;
  }, [personas, search, experienceFilter, educationFilter, trustFilter, privacyFilter, sortBy]);

  const handleQuickRandom = async () => {
    setQuickGenerating(true);
    try {
      const res = await api.generateRandomPersona(true);
      const method =
        res.generation_method === "ollama"
          ? "Generated with Ollama llama3.2:3b"
          : "Ollama unavailable — saved with rule-based profile";
      addToast(
        res.generation_method === "ollama" ? "success" : "warning",
        `Created ${res.persona.name}`,
        method
      );
      await loadPersonas();
    } catch (err) {
      addToast("error", "Generation failed", err.message);
    } finally {
      setQuickGenerating(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Persona Library"
        title="Personas"
        description="Browse, organize, search, and explore your synthetic user profiles."
        actions={
          <>
            <button
              className="btn btn-secondary"
              onClick={handleQuickRandom}
              disabled={quickGenerating}
            >
              <Sparkles size={15} />
              {quickGenerating ? "Generating..." : "Quick Random Persona"}
            </button>
            <Link to="/create-persona" className="btn btn-primary">
              <Plus size={15} /> Create Custom Persona
            </Link>
          </>
        }
      />

      <SyntheticDisclaimer text="All profiles listed below are synthetic job-seeker personas generated for user research and product simulation." />

      <Panel
        title="Search & Filters"
        subtitle={`Showing ${filtered.length} of ${personas.length} personas`}
        actions={
          <div style={{ display: "flex", gap: 6 }}>
            <button
              className={`btn btn-sm ${viewMode === "grid" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setViewMode("grid")}
              type="button"
            >
              <LayoutGrid size={14} /> Cards
            </button>
            <button
              className={`btn btn-sm ${viewMode === "table" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setViewMode("table")}
              type="button"
            >
              <List size={14} /> Table
            </button>
          </div>
        }
      >
        <div className="form-grid" style={{ gridTemplateColumns: "2fr repeat(4, 1fr) 1fr" }}>
          <div className="field">
            <label htmlFor="persona-search">Search</label>
            <div style={{ position: "relative" }}>
              <Search
                size={15}
                style={{
                  position: "absolute",
                  left: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-muted)",
                }}
              />
              <input
                id="persona-search"
                className="input"
                style={{ paddingLeft: 32 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, ID, skills, career goal..."
              />
            </div>
          </div>

          <div className="field">
            <label>Experience</label>
            <select
              className="select"
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
            >
              {experienceOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Education</label>
            <select
              className="select"
              value={educationFilter}
              onChange={(e) => setEducationFilter(e.target.value)}
            >
              {educationOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Platform Trust</label>
            <select
              className="select"
              value={trustFilter}
              onChange={(e) => setTrustFilter(e.target.value)}
            >
              {["All", "High", "Medium", "Low"].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Privacy Concern</label>
            <select
              className="select"
              value={privacyFilter}
              onChange={(e) => setPrivacyFilter(e.target.value)}
            >
              {["All", "High", "Medium", "Low"].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>
              <ArrowUpDown size={12} style={{ marginRight: 4 }} />
              Sort
            </label>
            <select className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name_asc">Name (A–Z)</option>
              <option value="age_asc">Age (Low–High)</option>
              <option value="age_desc">Age (High–Low)</option>
            </select>
          </div>
        </div>
      </Panel>

      <div style={{ marginTop: 18 }}>
        {loading ? (
          <LoadingCards count={6} />
        ) : error ? (
          <ErrorAlert title="Unable to load personas" message={error} onRetry={loadPersonas} />
        ) : filtered.length === 0 ? (
          <Panel>
            <EmptyState
              icon={Users}
              title={personas.length === 0 ? "No personas stored yet" : "No personas match your filters"}
              description={
                personas.length === 0
                  ? "Generate your first synthetic job-seeker persona to begin."
                  : "Try clearing one or more search or trait filters."
              }
              action={
                personas.length === 0 ? (
                  <Link to="/create-persona" className="btn btn-primary btn-sm">
                    Create Persona
                  </Link>
                ) : (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setSearch("");
                      setExperienceFilter("All");
                      setEducationFilter("All");
                      setTrustFilter("All");
                      setPrivacyFilter("All");
                    }}
                  >
                    Reset Filters
                  </button>
                )
              }
            />
          </Panel>
        ) : viewMode === "grid" ? (
          <div className="persona-grid">
            {filtered.map((p) => {
              const initials = (p.name || "SP")
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <div className="persona-card" key={p.persona_id}>
                  <div className="persona-card-head">
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <div className="persona-avatar">{initials}</div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14.5 }}>{p.name}</div>
                        <div className="mono" style={{ color: "var(--text-muted)" }}>
                          {p.persona_id}
                        </div>
                      </div>
                    </div>
                    <Badge tone="accent">Age {p.age}</Badge>
                  </div>

                  <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                    <strong>{p.experience_level}</strong> · {p.education}
                  </div>

                  <div style={{ fontSize: 12.5 }}>
                    <span style={{ color: "var(--text-muted)" }}>Goal: </span>
                    <span>{p.career_goal}</span>
                  </div>

                  <p className="persona-summary-clamp">{p.behavior_summary}</p>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <TraitLevelBadge label="Trust" value={p.trust_in_platform} />
                    <TraitLevelBadge label="Privacy" value={p.privacy_concern} />
                    <TraitLevelBadge label="Motivation" value={p.motivation_level} />
                  </div>

                  <div
                    style={{
                      marginTop: "auto",
                      paddingTop: 10,
                      borderTop: "1px solid var(--border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                      {p.created_at ? p.created_at.slice(0, 10) : "Saved"}
                    </span>
                    <Link to={`/personas/${p.persona_id}`} className="btn btn-secondary btn-sm">
                      Inspect Profile
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Panel>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Persona</th>
                    <th>Age</th>
                    <th>Experience</th>
                    <th>Education</th>
                    <th>Career Goal</th>
                    <th>Psychological Traits</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr
                      key={p.persona_id}
                      className="clickable"
                      onClick={() => navigate(`/personas/${p.persona_id}`)}
                    >
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.name}</div>
                        <div className="mono" style={{ color: "var(--text-muted)" }}>
                          {p.persona_id}
                        </div>
                      </td>
                      <td className="tabular">{p.age}</td>
                      <td>{p.experience_level}</td>
                      <td>{p.education}</td>
                      <td>{p.career_goal}</td>
                      <td>
                        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                          <TraitLevelBadge label="Trust" value={p.trust_in_platform} />
                          <TraitLevelBadge label="Privacy" value={p.privacy_concern} />
                        </div>
                      </td>
                      <td className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                        {p.created_at ? p.created_at.slice(0, 10) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}
