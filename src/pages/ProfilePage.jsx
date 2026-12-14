import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  User,
  ShieldCheck,
  Fingerprint,
  Sun,
  Moon,
  LogOut,
  Plus,
  Mail,
  Hash,
  MapPin,
} from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useThemeStore } from "../store/useThemeStore";

export default function ProfilePage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const passkeys = useAuthStore((s) => s.passkeys);
  const registerPasskey = useAuthStore((s) => s.registerPasskey);
  const signOut = useAuthStore((s) => s.signOut);

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const [enrollingKey, setEnrollingKey] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const kycStatus = profile?.kyc_status || "unverified";
  const displayName =
    profile?.full_name ||
    [profile?.legal_first_name, profile?.legal_last_name]
      .filter(Boolean)
      .join(" ") ||
    user?.email ||
    "Mexus Member";

  const handleEnrollPasskey = async () => {
    setEnrollingKey(true);
    const res = await registerPasskey();
    setEnrollingKey(false);

    if (res.success) {
      toast.success("Passkey registered!");
    } else {
      toast.error(res.error || "Operation failed.");
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await signOut();
    setLoggingOut(false);
    navigate("/auth", { replace: true });
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
            Profile Settings
          </h1>
        </div>
      </div>

      {/* Identity & KYC Card */}
      <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mexus-blue/12 text-mexus-blue">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-mexus-navy dark:text-white">
                {displayName}
              </h2>
              <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted flex items-center gap-1.5 mt-0.5">
                <Mail className="w-3.5 h-3.5" />
                <span>{profile?.email || user?.email}</span>
              </p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
              kycStatus === "verified"
                ? "bg-mexus-success/15 text-mexus-success"
                : kycStatus === "pending"
                ? "bg-mexus-warning/15 text-mexus-warning"
                : "bg-mexus-blue/15 text-mexus-blue"
            }`}
          >
            KYC: {kycStatus}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
          <div className="p-3.5 rounded-2xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder">
            <p className="text-mexus-muted dark:text-mexus-darkMuted flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-mexus-blue" />
              <span>Account Number</span>
            </p>
            <p className="font-mono font-bold text-mexus-navy dark:text-white mt-1">
              {profile?.account_number || "Pending"}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder">
            <p className="text-mexus-muted dark:text-mexus-darkMuted flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-mexus-blue" />
              <span>Address</span>
            </p>
            <p className="font-semibold text-mexus-navy dark:text-white mt-1 truncate">
              {profile?.street_address
                ? `${profile?.street_address}, ${profile?.city || ""}`
                : "No address saved"}
            </p>
          </div>
        </div>

        {kycStatus !== "verified" && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-mexus-blue shrink-0" />
              <span>
                {kycStatus === "pending"
                  ? "Your KYC submission is currently under review."
                  : "Complete KYC with your details, ID document, and selfie to unlock unlimited limits."}
              </span>
            </p>

            <button
              type="button"
              onClick={() => navigate("/kyc")}
              className="bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
            >
              {kycStatus === "pending"
                ? "View / Update KYC"
                : "Verify Identity (KYC)"}
            </button>
          </div>
        )}
      </div>

      {/* Passkeys & Appearance */}
      <div className="grid grid-cols-1 gap-6">
        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-mexus-navy dark:text-white flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-mexus-blue" />
              <span>Passkeys ({passkeys.length})</span>
            </h2>

            <button
              type="button"
              onClick={handleEnrollPasskey}
              disabled={enrollingKey}
              className="inline-flex items-center gap-1 bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue hover:bg-mexus-blue hover:text-white text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{enrollingKey ? "Enrolling..." : "Add Passkey"}</span>
            </button>
          </div>

          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted leading-relaxed">
            Use Face ID, Touch ID, or your device passkey to sign in quickly
            without typing your password.
          </p>
        </div>

        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
              Appearance
            </h2>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1">
              Switch between light and dark banking workspace modes.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-xs font-semibold hover:border-mexus-blue transition cursor-pointer"
          >
            {theme === "light" ? (
              <div className="w-max h-4 rounded-full flex flex-row gap-2">
                <Moon className="w-4 h-4 text-mexus-navy" />
                <span className="text-xs font-semibold">Dark Mode</span>
              </div>
            ) : (
              <div className="w-max h-4 rounded-full flex flex-row gap-6">
                <Sun className="w-4 h-4 text-mexus-warning" />
                <span className="text-xs font-semibold">Light Mode</span>
              </div>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-6 space-y-4">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-2 group rounded-xl border border-mexus-danger/30 bg-mexus-danger/10 hover:bg-red-50 text-mexus-danger px-4 py-2.5 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-4 h-4 group-hover:rotate-12 ease-in-out transition-all duration-300" />
            <span>{loggingOut ? "Logging out..." : "Log Out"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}