
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Workspaces from "./pages/Workspaces";
import WorkspaceDetail from "./pages/WorkspaceDetail";
import NotFound from "./pages/NotFound";
import WorkspaceMembers from "./pages/WorkspaceMembers";
import ProjectTasks from "./pages/ProjectTasks";
import AcceptInvitation from "./pages/AcceptInvitation";
import VerifyEmail from "./pages/VerifyEmail";
import ProjectPermissions from "./pages/ProjectPermissions";
import MyTasks from "./pages/MyTasks";
import Notifications from "./pages/Notifications";

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return <p className="loading">Loading TeamFlow...</p>;
  }

  return (
    <Routes>
      {/* Default page: Registration */}
      <Route path="/" element={<Navigate to="/register" replace />} />

      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/invitations/accept" element={<AcceptInvitation />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/my-tasks" element={<MyTasks />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/workspaces" element={<Workspaces />} />

        <Route
          path="/workspaces/:workspaceId"
          element={<WorkspaceDetail />}
        />

        <Route
          path="/workspaces/:workspaceId/members"
          element={<WorkspaceMembers />}
        />

        <Route
          path="/workspaces/:workspaceId/projects/:projectId/tasks"
          element={<ProjectTasks />}
        />

        <Route
          path="/workspaces/:workspaceId/projects/:projectId/permissions"
          element={<ProjectPermissions />}
        />
      </Route>

      {/* Not found */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
