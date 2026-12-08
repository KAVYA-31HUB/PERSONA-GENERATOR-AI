const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status, detail) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch (err) {
    throw new ApiError(
      "Unable to reach the PersonaLab AI backend server. Ensure the local backend service is running on http://127.0.0.1:8000.",
      0,
      err?.message || "Network error"
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (data && typeof data === "object") {
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (data.detail && typeof data.detail === "object") {
        message = data.detail.message || message;
      }
    }
    throw new ApiError(message, response.status, data?.detail ?? data);
  }

  return data;
}

export const api = {
  baseUrl: API_BASE,
  getHealth: () => request("/api/health"),
  getDashboardStats: () => request("/api/dashboard/stats"),
  getAnalyticsOverview: () => request("/api/analytics/overview"),

  // Personas
  getPersonaOptions: () => request("/api/personas/options"),
  getPersonas: () => request("/api/personas"),
  getPersonaDetail: (personaId) => request(`/api/personas/${encodeURIComponent(personaId)}`),
  previewCustomPersona: (payload) =>
    request("/api/personas/create-preview", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  savePersona: (payload) =>
    request("/api/personas", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  generateRandomPersona: (useAi = true) =>
    request(`/api/personas/generate?use_ai=${useAi ? "true" : "false"}`, {
      method: "POST",
    }),
  updatePersona: (personaId, payload) =>
    request(`/api/personas/${encodeURIComponent(personaId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deletePersona: (personaId) =>
    request(`/api/personas/${encodeURIComponent(personaId)}`, {
      method: "DELETE",
    }),

  // Interviews, Memory & Surveys
  getPersonaInteractions: (personaId) =>
    request(`/api/personas/${encodeURIComponent(personaId)}/interactions`),
  conductInterview: (personaId, question, useAi = true) =>
    request(`/api/personas/${encodeURIComponent(personaId)}/interview`, {
      method: "POST",
      body: JSON.stringify({ question, use_ai: useAi }),
    }),
  getPersonaSurvey: (personaId) =>
    request(`/api/personas/${encodeURIComponent(personaId)}/survey`),

  // Experiments & Evaluations
  getExperiments: () => request("/api/experiments"),
  createExperiment: (payload) =>
    request("/api/experiments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getExperimentResults: (experimentId) =>
    request(`/api/experiments/${experimentId}/results`),
  runDefaultEvaluation: () =>
    request("/api/evaluations/run", {
      method: "POST",
    }),

  // Journeys
  getJourneys: (experimentId) =>
    request(experimentId ? `/api/journeys?experiment_id=${experimentId}` : "/api/journeys"),
  getPersonaJourneyPreview: (personaId) =>
    request(`/api/personas/${encodeURIComponent(personaId)}/journey`),
  runJourneyExperiment: (payload) =>
    request("/api/journeys/run", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Feedback
  getFeedback: (params = {}) => {
    const query = new URLSearchParams();
    if (params.experimentId) query.set("experiment_id", params.experimentId);
    if (params.feedbackType) query.set("feedback_type", params.feedbackType);
    const qs = query.toString();
    return request(qs ? `/api/feedback?${qs}` : "/api/feedback");
  },
  captureFeedback: (experimentId) =>
    request(`/api/experiments/${experimentId}/feedback/capture`, {
      method: "POST",
    }),

  // Reports
  getExperimentCsvUrl: (experimentId) =>
    `${API_BASE}/api/reports/experiment/${experimentId}/csv`,
};
