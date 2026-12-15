import React from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import AppShell from "../components/layout/AppShell";
import LandingPage from "../pages/LandingPage";
import AuthPage from "../pages/AuthPage";
import Dashboard from "../pages/Dashboard";
import KycPage from "../pages/KycPage";
import DepositPage from "../pages/DepositPage";
import TransferPage from "../pages/TransferPage";
import InternationalTransferPage from "../pages/InternationalTransferPage";
import CardsPage from "../pages/CardPage";
import HistoryPage from "../pages/HistoryPage";
import ProfilePage from "../pages/ProfilePage";
import SupportChatPage from "../pages/SupportPage";
import FloatingSupportWidget from "../components/support/FloatingSupportWidget";

const TAB_TO_PATH = {
  dashboard: "/dashboard",
  transfers: "/transfers",
  transfer: "/transfers",
  international: "/transfers/international",
  wire: "/transfers/international",
  deposit: "/deposit",
  cards: "/cards",
  history: "/history",
  profile: "/profile",
  kyc: "/kyc",
  support: "/support",
};

function FullScreenSpinner({ label = "Loading..." }) {
  return (
    <div className="min-h-screen bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-7 h-7 animate-spin text-mexus-blue" />
      <p className="text-xs font-medium text-mexus-muted dark:text-mexus-darkMuted">
        {label}
      </p>
    </div>
  );
}

function ProtectedWorkspace({ children }) {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const loading = useAuthStore((s) => s.loading);
  const location = useLocation();
  const navigate = useNavigate();

  if (!initialized || (loading && !user)) {
    return <FullScreenSpinner label="Loading workspace..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  const handleNavigateTab = (tab) => {
    if (!tab) return;
    if (String(tab).startsWith("/")) {
      navigate(tab);
      return;
    }
    const target = TAB_TO_PATH[String(tab).toLowerCase()] || "/dashboard";
    navigate(target);
  };

  const childWithNav = React.isValidElement(children)
    ? React.cloneElement(children, { onNavigateTab: handleNavigateTab })
    : children;

  return (
    <>
      <AppShell>{childWithNav}</AppShell>
      <FloatingSupportWidget />
    </>
  );
}

function PublicOnlyAuthRoute() {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const location = useLocation();

  if (!initialized) {
    return <FullScreenSpinner label="Preparing sign-in..." />;
  }

  if (user) {
    const dest = location.state?.from || "/dashboard";
    return <Navigate to={dest} replace />;
  }

  return <AuthPage />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route path="/auth" element={<PublicOnlyAuthRoute />} />
      <Route path="/login" element={<Navigate to="/auth" replace />} />
      <Route path="/signup" element={<Navigate to="/auth" replace />} />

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
        path="/transfers/international"
        element={
          <ProtectedWorkspace>
            <InternationalTransferPage />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/international-transfer"
        element={
          <Navigate to="/transfers/international" replace />
        }
      />

      <Route
        path="/deposit"
        element={
          <ProtectedWorkspace>
            <DepositPage />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/cards"
        element={
          <ProtectedWorkspace>
            <CardsPage />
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
        path="/profile"
        element={
          <ProtectedWorkspace>
            <ProfilePage />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/kyc"
        element={
          <ProtectedWorkspace>
            <KycPage />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/support"
        element={
          <ProtectedWorkspace>
            <SupportChatPage />
          </ProtectedWorkspace>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}