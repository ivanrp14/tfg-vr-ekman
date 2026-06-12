import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { FilterProvider } from "./hooks/FilterContext";
import { useAuth } from "./hooks/useAuth";
import AnalyticsPage from "./pages/AnalyticsPage";
import ExportsPage from "./pages/ExportsPage";
import FormResponsesAnalyticsPage from "./pages/FormResponsesAnalyticsPage";
import FormsPage from "./pages/FormsPage";
import ImagesPage from "./pages/ImagesPage";
import LoginPage from "./pages/LoginPage";
import OverviewPage from "./pages/OverviewPage";
import ParticipantCreationPage from "./pages/ParticipantCreationPage";
import ParticipantsPage from "./pages/ParticipantsPage";
import SessionDetailPage from "./pages/SessionDetailPage";
import SessionsPage from "./pages/SessionsPage";
import SettingsPage from "./pages/SettingsPage";

function PrivateRoute() {
  const { ready } = useAuth();
  if (!ready) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

function ResearchShell() {
  return (
    <FilterProvider>
      <AppLayout />
    </FilterProvider>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<PrivateRoute />}>
        <Route element={<ResearchShell />}>
          <Route index element={<OverviewPage />} />
          <Route path="participants/new" element={<ParticipantCreationPage />} />
          <Route path="participants" element={<ParticipantsPage />} />
          <Route path="sessions/:sessionId" element={<SessionDetailPage />} />
          <Route path="sessions" element={<SessionsPage />} />
          <Route path="images" element={<ImagesPage />} />
          <Route path="forms" element={<FormsPage />} />
          <Route path="analytics/forms" element={<FormResponsesAnalyticsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="exports" element={<ExportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
