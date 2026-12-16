// PublicRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import MexusLoadingIndicator from "../components/MexusLoadingIndicator";

export default function PublicRoute({ children }) {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const loading = useAuthStore((state) => state.loading);

  if (loading || (user && !profile)) {
    return (
      <div className="min-h-screen bg-mexus-background dark:bg-mexus-darkBg flex items-center justify-center p-6">
        <MexusLoadingIndicator size={52} contained label="Loading" />
      </div>
    );
  }

  if (user) {
    return (
      <Navigate
        to={profile?.role === "admin" ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  return children;
}
