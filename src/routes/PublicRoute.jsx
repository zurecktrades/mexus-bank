import React from "react";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";

export default function PublicRoute({ children }) {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);

  if (loading) {
    return (
      <div className="min-h-screen bg-mexus-background dark:bg-mexus-darkBg flex items-center justify-center p-6">
        <div className="w-10 h-10 rounded-xl bg-mexus-navy flex items-center justify-center text-white font-bold animate-pulse">
          M
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}