import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import AppShell from "../components/layout/AppShell";
import AuthPage from "../pages/AuthPage";
import Dashboard from "../pages/Dashboard";
import LandingPage from "../pages/LandingPage";

function SimpleTabPlaceholder({ title, subtitle }) {
  return (
    <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-6 mt-2">
      <h1 className="text-xl font-bold text-mexus-navy dark:text-white">{title}</h1>
      <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1">{subtitle}</p>
    </div>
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
          <ProtectedRoute>
            <AppShell>
              <Dashboard />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route
        path="/transfers"
        element={
          <ProtectedRoute>
            <AppShell>
              <SimpleTabPlaceholder
                title="Transfers"
                subtitle="Send money to Mexus accounts within your current tier limit."
              />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route
        path="/cards"
        element={
          <ProtectedRoute>
            <AppShell>
              <SimpleTabPlaceholder
                title="Mexus Cards"
                subtitle="Manage virtual cards, freeze status, and spending controls."
              />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <AppShell>
              <SimpleTabPlaceholder
                title="Transaction History"
                subtitle="Filter transactions and export or email your statement."
              />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <AppShell>
              <SimpleTabPlaceholder
                title="Profile & Settings"
                subtitle="View KYC status, account limits, theme mode, and sign out."
              />
            </AppShell>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}