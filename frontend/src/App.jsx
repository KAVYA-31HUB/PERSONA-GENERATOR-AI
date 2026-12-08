import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SystemProvider } from "./context/SystemContext";
import { Layout } from "./components/Layout";
import { OverviewPage } from "./pages/OverviewPage";
import { PersonasPage } from "./pages/PersonasPage";
import { PersonaDetailPage } from "./pages/PersonaDetailPage";
import { CreatePersonaPage } from "./pages/CreatePersonaPage";
import { InterviewsSurveysPage } from "./pages/InterviewsSurveysPage";
import { ExperimentsPage } from "./pages/ExperimentsPage";
import { JourneysPage } from "./pages/JourneysPage";
import { FeedbackPage } from "./pages/FeedbackPage";
import { ReportsPage } from "./pages/ReportsPage";
import { SystemStatusPage } from "./pages/SystemStatusPage";

export default function App() {
  return (
    <SystemProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/personas" element={<PersonasPage />} />
            <Route path="/personas/:personaId" element={<PersonaDetailPage />} />
            <Route path="/create-persona" element={<CreatePersonaPage />} />
            <Route path="/interviews" element={<InterviewsSurveysPage />} />
            <Route path="/experiments" element={<ExperimentsPage />} />
            <Route path="/journeys" element={<JourneysPage />} />
            <Route path="/feedback" element={<FeedbackPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/system" element={<SystemStatusPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SystemProvider>
  );
}
