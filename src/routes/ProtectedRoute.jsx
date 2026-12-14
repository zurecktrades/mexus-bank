import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";

export default function ProtectedRoute({ children }) {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText flex flex-col items-center justify-center gap-3 p-6">
        <div className="w-11 h-11 rounded-2xl bg-mexus-navy flex items-center justify-center text-white font-bold text-lg animate-pulse">
          M
        </div>
        <div className="flex items-center gap-2 text-xs text-mexus-muted dark:text-mexus-darkMuted">
          <ShieldCheck className="w-4 h-4 text-mexus-blue" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  return children;
}