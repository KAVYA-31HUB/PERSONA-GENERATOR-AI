import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Bot,
  ChevronRight,
  Cpu,
  FlaskConical,
  GitBranch,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useSystem } from "../context/useSystem";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: "Synthetic Users",
    items: [
      { to: "/personas", label: "Personas", icon: Users },
      { to: "/create-persona", label: "Create Persona", icon: Sparkles },
      { to: "/interviews", label: "Interviews & Surveys", icon: MessageSquareText },
    ],
  },
  {
    label: "Product Research",
    items: [
      { to: "/experiments", label: "Experiments", icon: FlaskConical },
      { to: "/journeys", label: "User Journeys", icon: GitBranch },
      { to: "/feedback", label: "Feedback & Insights", icon: Activity },
    ],
  },
  {
    label: "Reports & Settings",
    items: [
      { to: "/reports", label: "Analytics & Reports", icon: BarChart3 },
      { to: "/system", label: "Settings", icon: Cpu },
    ],
  },
];

const ROUTE_LABELS = {
  "/": "Overview",
  "/personas": "Personas",
  "/create-persona": "Create Persona",
  "/interviews": "Interviews & Surveys",
  "/experiments": "Experiments",
  "/journeys": "User Journeys",
  "/feedback": "Feedback & Insights",
  "/reports": "Analytics & Reports",
  "/system": "Settings",
};

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { health, healthLoading, healthError, toasts, dismissToast } = useSystem();

  const currentLabel =
    ROUTE_LABELS[location.pathname] ||
    (location.pathname.startsWith("/personas/") ? "Persona Profile" : "Workspace");

  const backendConnected = Boolean(health && !healthError);
  const ollamaReady = Boolean(health?.ollama?.reachable && health?.ollama?.model_available);

  return (
    <div className="app-shell">
      <div
        className={`mobile-backdrop ${mobileOpen ? "open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Bot size={20} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="brand-title">PersonaLab AI</div>
            <div className="brand-subtitle">Synthetic User Platform</div>
          </div>
          <button
            className="icon-btn mobile-only"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <div className="sidebar-scroll">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <strong>Domain: Job Discovery</strong>
          <span>Synthetic User Research Platform</span>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-btn mobile-only"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div className="breadcrumbs">
              <span>PersonaLab AI</span>
              <ChevronRight size={14} />
              <strong>{currentLabel}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <NavLink to="/system" className="status-chip" title="Backend API status">
              <span
                className={`status-dot ${
                  healthLoading ? "warn" : backendConnected ? "ok" : "err"
                }`}
              />
              <span>{healthLoading ? "Checking API" : backendConnected ? "API Connected" : "API Offline"}</span>
            </NavLink>

            <NavLink to="/system" className="status-chip" title="Local Ollama llama3.2:3b status">
              <span
                className={`status-dot ${
                  healthLoading ? "warn" : ollamaReady ? "ok" : "warn"
                }`}
              />
              <span>
                {healthLoading
                  ? "Checking Ollama"
                  : ollamaReady
                  ? "Ollama · llama3.2:3b"
                  : "Ollama Unavailable"}
              </span>
            </NavLink>
          </div>
        </header>

        <main className="page-container">
          <Outlet />
        </main>
      </div>

      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((toast) => (
            <div className={`toast ${toast.type || "info"}`} key={toast.id}>
              <div>
                <strong style={{ fontSize: 13 }}>{toast.title}</strong>
                {toast.message && (
                  <p style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 2 }}>
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
