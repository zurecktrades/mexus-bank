import React from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useAuthStore } from "../store/useAuthStore";
import AppShell from "../components/layout/AppShell";
import BrandLogo from "../components/brand/BrandLogo";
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
import AdminPage from "../pages/AdminPage";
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
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative min-h-screen overflow-hidden bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText flex flex-col items-center justify-center px-6"
    >
      {/* Subtle ambient aura */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: [1, 1.14, 1],
                opacity: [0.35, 0.6, 0.35],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: 3.2,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
        className="pointer-events-none absolute w-72 h-72 rounded-full bg-mexus-blue/15 dark:bg-mexus-blue/20 blur-3xl"
      />

      <div className="relative flex flex-col items-center gap-5">
        {/* Orbiting ring + BrandLogo badge */}
        <div className="relative w-28 h-28 flex items-center justify-center">
          {/* Outer slow clockwise arc */}
          <motion.svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full text-mexus-blue"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 2.4, repeat: Infinity, ease: "linear" }
            }
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeWidth="3"
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="72 212"
            />
          </motion.svg>

          {/* Inner counter-rotating accent arc */}
          <motion.svg
            viewBox="0 0 100 100"
            className="absolute inset-2.5 w-[calc(100%-1.25rem)] h-[calc(100%-1.25rem)] text-mexus-navy dark:text-sky-400"
            animate={prefersReducedMotion ? undefined : { rotate: -360 }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 3.6, repeat: Infinity, ease: "linear" }
            }
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="34 250"
              strokeOpacity="0.75"
            />
          </motion.svg>

         
        </div>

        {/* Status label + sleek sliding accent bar */}
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs font-semibold tracking-wide text-mexus-navy dark:text-white">
            {label}
          </p>

          <div className="w-36 h-1 rounded-full bg-mexus-border/70 dark:bg-mexus-darkBorder overflow-hidden">
            <motion.div
              className="h-full w-1/2 rounded-full bg-gradient-to-r from-mexus-navy via-mexus-blue to-sky-400"
              animate={
                prefersReducedMotion
                  ? { x: "50%" }
                  : { x: ["-60%", "160%"] }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      duration: 1.45,
                      repeat: Infinity,
                      ease: [0.4, 0, 0.2, 1],
                    }
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProtectedWorkspace({ children }) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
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

  // Redirect admins to /admin if they land on user routes
  if (profile?.role === "admin") {
    return <Navigate to="/admin" replace />;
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

function AdminWorkspace({ children }) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const initialized = useAuthStore((s) => s.initialized);
  const loading = useAuthStore((s) => s.loading);
  const location = useLocation();

  if (!initialized || loading || (user && !profile)) {
    return <FullScreenSpinner label="Verifying admin access..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  if (profile?.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function PublicOnlyAuthRoute() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const initialized = useAuthStore((s) => s.initialized);
  const location = useLocation();

  if (!initialized || (user && !profile)) {
    return <FullScreenSpinner label="Preparing sign-in..." />;
  }

  if (user) {
    const isAdmin = profile?.role === "admin";
    const fallbackDest = isAdmin ? "/admin" : "/dashboard";
    const requested = location.state?.from;
    const dest =
      requested && (isAdmin || !requested.startsWith("/admin"))
        ? requested
        : fallbackDest;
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
        path="/admin/*"
        element={
          <AdminWorkspace>
            <AdminPage />
          </AdminWorkspace>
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
        path="/transfers/international"
        element={
          <ProtectedWorkspace>
            <InternationalTransferPage />
          </ProtectedWorkspace>
        }
      />

      <Route
        path="/international-transfer"
        element={<Navigate to="/transfers/international" replace />}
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
