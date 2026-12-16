// ProtectedRoute.jsx
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import MexusLoadingIndicator from "../components/MexusLoadingIndicator";

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const loading = useAuthStore((state) => state.loading);
  const location = useLocation();

  if (loading || (user && !profile)) {
    return (
      <div className="min-h-screen bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText flex items-center justify-center p-6">
        <MexusLoadingIndicator
          size={56}
          contained
          label="Verifying session"
          sublabel="Verifying session..."
        />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  if (requireAdmin && profile?.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
