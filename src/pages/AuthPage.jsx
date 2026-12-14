import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  Sun,
  Moon,
  ShieldCheck,
  Mail,
  Lock,
  Fingerprint,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import BrandLogo from "../components/brand/BrandLogo";
import { useAuthStore } from "../store/useAuthStore";
import { useThemeStore } from "../store/useThemeStore";
import { supabase } from "../lib/supabase";

export const UNVERIFIED_LIMITS = {
  max_balance_limit: 100000.0,
  single_transfer_limit: 10000.0,
};

export default function AuthPage() {
  const navigate = useNavigate();
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const signInWithPasskey = useAuthStore((s) => s.signInWithPasskey);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const [mode, setMode] = useState("login"); // 'login' | 'signup' | 'forgot'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [localError, setLocalError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);

  const notifyError = (msg) => {
    setLocalError(msg);
    toast.error(msg);
  };

  const switchMode = (nextMode) => {
    clearError?.();
    setLocalError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
    setMode(nextMode);
  };

  const handlePasskeyLogin = async () => {
    setLocalError("");
    setNotice("");
    clearError?.();
    setPasskeyLoading(true);

    const res = await signInWithPasskey();
    setPasskeyLoading(false);

    if (res.success) {
      toast.success("Signed in with your passkey.");
      navigate("/dashboard", { replace: true });
    } else {
      const shortMsg = res.error || "Operation canceled or failed.";
      setLocalError(shortMsg);
      toast.error(shortMsg);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setNotice("");
    clearError?.();

    const cleanEmail = email.trim().toLowerCase();

    if (mode === "signup") {
      if (!cleanEmail) {
        notifyError("Please enter your email address.");
        return;
      }
      if (password.length < 6) {
        notifyError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        notifyError("Passwords do not match.");
        return;
      }

      const fallbackName = cleanEmail.split("@")[0] || "Mexus Customer";

      setSubmitting(true);
      const res = await signUp({
        email: cleanEmail,
        password,
        fullName: fallbackName,
        metadata: {
          kyc_status: "unverified",
          ...UNVERIFIED_LIMITS,
        },
      });
      setSubmitting(false);

      if (!res.success) {
        notifyError(res.error || "Unable to create account.");
        return;
      }

      if (res.data?.session) {
        toast.success("Welcome to Mexus Bank!");
        navigate("/dashboard", { replace: true });
      } else {
        const msg =
          "Account created! Check your email to confirm your address, then sign in.";
        setNotice(msg);
        toast.success("Account created! Please verify your email.");
        setPassword("");
        setConfirmPassword("");
        setMode("login");
      }
      return;
    }

    if (mode === "forgot") {
      if (!cleanEmail) {
        notifyError("Enter your registered email address.");
        return;
      }

      setSubmitting(true);
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        { redirectTo: `${window.location.origin}/auth` }
      );
      setSubmitting(false);

      if (resetErr) {
        notifyError(resetErr.message);
      } else {
        setNotice("Password reset link sent. Check your inbox.");
        toast.success("Password reset link sent to your email.");
      }
      return;
    }

    if (!cleanEmail || !password) {
      notifyError("Enter your email and password.");
      return;
    }

    setSubmitting(true);
    const res = await signIn({ email: cleanEmail, password });
    setSubmitting(false);

    if (res.success) {
      toast.success("Signed in to Mexus Bank.");
      navigate("/dashboard", { replace: true });
    } else if (res.error) {
      setLocalError(res.error);
      toast.error(res.error);
    }
  };

  const activeError = localError || error;
  const busy = loading || submitting || passkeyLoading;

  return (
    <div className="min-h-screen bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText flex flex-col justify-between px-4 py-6 transition-colors duration-200">
      <header className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link to="/" className="inline-flex items-center">
          <BrandLogo className="h-9 w-auto object-contain" alt="Mexus Bank" />
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard hover:border-mexus-blue transition cursor-pointer"
        >
          {theme === "light" ? (
            <Moon className="w-4 h-4 text-mexus-navy" />
          ) : (
            <Sun className="w-4 h-4 text-mexus-warning" />
          )}
        </button>
      </header>

      <main className="max-w-md w-full mx-auto my-6">
        <div className="bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder rounded-xl p-6 shadow-sm">
          {mode !== "forgot" && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-mexus-background dark:bg-mexus-darkBg mb-6">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  mode === "login"
                    ? "bg-mexus-white dark:bg-mexus-darkCard text-mexus-navy dark:text-white shadow-2xs"
                    : "text-mexus-muted dark:text-mexus-darkMuted"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  mode === "signup"
                    ? "bg-mexus-white dark:bg-mexus-darkCard text-mexus-navy dark:text-white shadow-2xs"
                    : "text-mexus-muted dark:text-mexus-darkMuted"
                }`}
              >
                Open Account
              </button>
            </div>
          )}

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white">
              {mode === "forgot"
                ? "Reset password"
                : mode === "signup"
                ? "Create your account"
                : "Welcome back"}
            </h1>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1.5 leading-relaxed">
              {mode === "forgot"
                ? "Enter your registered email to receive a password recovery link."
                : mode === "signup"
                ? "Start with $100,000.00 max balance and $10,000.00 single transfer limit. Complete KYC later anytime."
                : "Sign in with your email and password, or tap the fingerprint icon."}
            </p>
          </div>

          {activeError && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-xl bg-mexus-danger/10 border border-mexus-danger/30 text-mexus-danger text-xs font-medium"
            >
              {activeError}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mt-4 p-3 rounded-xl bg-mexus-success/10 border border-mexus-success/30 text-mexus-success text-xs font-medium flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setLocalError("");
                    if (error) clearError?.();
                    setEmail(e.target.value);
                  }}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                />
              </div>
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold">
                    Password *
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-semibold text-mexus-blue hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(e) => {
                      setLocalError("");
                      if (error) clearError?.();
                      setPassword(e.target.value);
                    }}
                    placeholder={
                      mode === "signup" ? "Min. 6 characters" : "••••••••"
                    }
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="text-mexus-muted hover:text-mexus-text dark:hover:text-white absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {mode === "signup" && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setLocalError("");
                      setConfirmPassword(e.target.value);
                    }}
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                  />
                </div>
              </div>
            )}

            {mode === "login" ? (
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
                >
                  <span>
                    {submitting || loading ? "Please wait..." : "Sign In"}
                  </span>
                  {!(submitting || loading) && (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePasskeyLogin}
                  title="Sign in with passkey"
                  aria-label="Sign in with passkey"
                  className="shrink-0 flex items-center justify-center w-12 h-12 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg hover:border-mexus-blue text-mexus-navy dark:text-white disabled:opacity-60 transition cursor-pointer"
                >
                  {passkeyLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin text-mexus-blue" />
                  ) : (
                    <Fingerprint className="w-5 h-5 text-mexus-blue" />
                  )}
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={busy}
                className="w-full flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
              >
                <span>
                  {busy
                    ? "Please wait..."
                    : mode === "forgot"
                    ? "Send Reset Link"
                    : "Create Account"}
                </span>
                {!busy && <ArrowRight className="w-4 h-4" />}
              </button>
            )}
          </form>

          <div className="mt-5 text-center text-xs text-mexus-muted dark:text-mexus-darkMuted">
            {mode === "forgot" ? (
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-mexus-blue font-semibold hover:underline cursor-pointer"
              >
                Back to Sign In
              </button>
            ) : mode === "login" ? (
              <>
                New to Mexus Bank?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="text-mexus-blue font-semibold hover:underline cursor-pointer"
                >
                  Open an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="text-mexus-blue font-semibold hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="max-w-md w-full mx-auto flex items-center justify-center gap-1.5 text-xs text-mexus-muted dark:text-mexus-darkMuted">
        <ShieldCheck className="w-4 h-4 text-mexus-success" />
        <span>Mexus Bank • Passkey &amp; 256-Bit Protected Access</span>
      </footer>
    </div>
  );
}