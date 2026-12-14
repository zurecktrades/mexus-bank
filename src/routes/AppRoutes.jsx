import React, { useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import AppShell from "../components/layout/AppShell";
import AuthPage from "../pages/AuthPage";
import Dashboard from "../pages/Dashboard";
import LandingPage from "../pages/LandingPage";
import TransferPage from "../pages/TransferPage";
import CardPage from "../pages/CardPage";
import HistoryPage from "../pages/HistoryPage";
import ProfilePage from "../pages/ProfilePage";
import SupportPage from "../pages/SupportPage";
import KycModal from "../components/modals/KycModal";
import { useAuthStore } from "../store/useAuthStore";

const TAB_TO_PATH = {
  dashboard: "/dashboard",
  transfers: "/transfers",
  cards: "/cards",
  history: "/history",
  support: "/support",
  profile: "/profile",
};

function ProtectedWorkspace({ children, transferMode = "send" }) {
  const navigate = useNavigate();
  const profile = useAuthStore((s) => s.profile);
  const [kycOpen, setKycOpen] = useState(false);

  const kycStatus = profile?.kyc_status || "unverified";

  const handleNavigateTab = (tab) => {
    const target = TAB_TO_PATH[tab] || "/dashboard";
    navigate(target);
  };

  const handleOpenTransfer = (mode = "send") => {
    navigate("/transfers", { state: { mode } });
  };

  return (
    <ProtectedRoute>
      <AppShell>
        {React.isValidElement(children)
          ? React.cloneElement(children, {
              onOpenKyc: () => setKycOpen(true),
              onOpenTransfer: handleOpenTransfer,
              onNavigateTab: handleNavigateTab,
              initialMode: transferMode,
            })
          : children}

        <KycModal
          isOpen={kycOpen}
          onClose={() => setKycOpen(false)}
          kycStatus={kycStatus}
        />
      </AppShell>
    </ProtectedRoute>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route
        path="/auth"
        element={
          <PublicRoute>
            <AuthPage />
          </PublicRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedWorkspace>
            <Dashboard />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/transfers"
        element={
          <ProtectedWorkspace>
            <TransferPage />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/cards"
        element={
          <ProtectedWorkspace>
            <CardPage />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/history"
        element={
          <ProtectedWorkspace>
            <HistoryPage />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/support"
        element={
          <ProtectedWorkspace>
            <SupportPage />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedWorkspace>
            <ProfilePage />
          </ProtectedWorkspace>
        }
      />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}