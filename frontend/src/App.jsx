import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import DashboardClima from "./pages/DashboardClima";
import Dashboard360 from "./pages/Dashboard360";
import SurveyBuilder from "./pages/SurveyBuilder";
import CampaignManager from "./pages/CampaignManager";
import SurveyPublic from "./pages/SurveyPublic";
import UsersAdmin from "./pages/UsersAdmin";
import OrganizationSettings from "./pages/OrganizationSettings";

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) {
    return (
      <div className="login-shell">
        <div className="glass-card" style={{ padding: "24px 32px", fontWeight: 600 }}>
          Cargando sesión…
        </div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard-clima" replace />;
  }
  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/survey/:linkHash" element={<SurveyPublic />} />
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard-clima" replace /> : <Login />}
      />
      <Route
        path="/dashboard-clima"
        element={
          <ProtectedRoute>
            <DashboardClima />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard-360"
        element={
          <ProtectedRoute>
            <Dashboard360 />
          </ProtectedRoute>
        }
      />
      <Route
        path="/campaigns"
        element={
          <ProtectedRoute adminOnly>
            <CampaignManager />
          </ProtectedRoute>
        }
      />
      <Route
        path="/templates"
        element={
          <ProtectedRoute adminOnly>
            <SurveyBuilder />
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute adminOnly>
            <UsersAdmin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/organization"
        element={
          <ProtectedRoute adminOnly>
            <OrganizationSettings />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to={user ? "/dashboard-clima" : "/login"} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
