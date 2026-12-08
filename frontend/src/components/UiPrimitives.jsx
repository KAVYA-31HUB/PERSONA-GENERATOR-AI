import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <div className="page-eyebrow">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions no-print">{actions}</div>}
    </div>
  );
}

export function SyntheticDisclaimer({ text }) {
  return (
    <div className="disclaimer-bar">
      <Info size={16} />
      <div>
        <strong>Synthetic Research Notice:</strong>{" "}
        {text ||
          "PersonaLab AI generates synthetic users and simulated feedback for early-stage product exploration. Outputs are not real human research or scientifically validated predictions."}
      </div>
    </div>
  );
}

export function MetricCard({ label, value, sub, icon: Icon }) {
  return (
    <div className="kpi-card">
      <div className="kpi-header">
        <span>{label}</span>
        {Icon && <Icon size={16} />}
      </div>
      <div className="kpi-value">{value ?? "—"}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, actions, children, className = "" }) {
  return (
    <section className={`panel ${className}`}>
      {(title || actions) && (
        <div className="panel-header">
          <div>
            {title && <h2 className="panel-title">{title}</h2>}
            {subtitle && <p className="panel-subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="no-print">{actions}</div>}
        </div>
      )}
      <div className="panel-body">{children}</div>
    </section>
  );
}

export function Badge({ tone = "neutral", children }) {
  const toneClass = tone === "neutral" ? "" : `badge-${tone}`;
  return <span className={`badge ${toneClass}`}>{children}</span>;
}

export function SentimentBadge({ type }) {
  const norm = (type || "").toLowerCase();
  if (norm === "positive") return <Badge tone="success">Positive</Badge>;
  if (norm === "negative") return <Badge tone="danger">Negative</Badge>;
  if (norm === "neutral") return <Badge tone="warning">Neutral</Badge>;
  return <Badge>{type || "Unknown"}</Badge>;
}

export function TraitLevelBadge({ label, value }) {
  const norm = (value || "").toLowerCase();
  let tone = "neutral";
  if (norm === "high") tone = label?.toLowerCase().includes("privacy") ? "warning" : "success";
  if (norm === "low") tone = label?.toLowerCase().includes("privacy") ? "success" : "danger";
  if (norm === "medium") tone = "info";
  return (
    <Badge tone={tone}>
      {label}: {value || "—"}
    </Badge>
  );
}

export function EmptyState({ icon: Icon = Info, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={20} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorAlert({ title = "Something went wrong", message, onRetry }) {
  return (
    <div className="alert alert-error" role="alert">
      <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
      <div style={{ flex: 1 }}>
        <strong>{title}</strong>
        <div style={{ marginTop: 2 }}>{message}</div>
      </div>
      {onRetry && (
        <button className="btn btn-secondary btn-sm" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function LoadingCards({ count = 4 }) {
  return (
    <div className="kpi-grid">
      {Array.from({ length: count }).map((_, idx) => (
        <div className="kpi-card" key={idx}>
          <div className="skeleton" style={{ height: 14, width: "55%", marginBottom: 12 }} />
          <div className="skeleton" style={{ height: 28, width: "40%", marginBottom: 8 }} />
          <div className="skeleton" style={{ height: 12, width: "70%" }} />
        </div>
      ))}
    </div>
  );
}

export function LoadingPanel({ height = 220 }) {
  return (
    <div className="panel">
      <div className="panel-body">
        <div className="skeleton" style={{ height: 18, width: "32%", marginBottom: 14 }} />
        <div className="skeleton" style={{ height }} />
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="panel-header">
          <h3 className="panel-title">{title}</h3>
          <button className="icon-btn" onClick={onCancel} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="panel-body">
          <p style={{ color: "var(--text-secondary)", marginBottom: 18 }}>{message}</p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button className="btn btn-secondary" onClick={onCancel} disabled={loading}>
              Cancel
            </button>
            <button
              className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
              onClick={onConfirm}
              disabled={loading}
            >
              {loading ? "Processing..." : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StatusBanner({ ok, text }) {
  return (
    <div className={`alert ${ok ? "alert-success" : "alert-warning"}`}>
      {ok ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
      <span>{text}</span>
    </div>
  );
}
