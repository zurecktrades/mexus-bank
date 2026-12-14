import React, { useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  Sun,
  Moon,
  ShieldCheck,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  Briefcase,
  Fingerprint,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import BrandLogo from "../components/brand/BrandLogo";
import { useAuthStore } from "../store/useAuthStore";
import { useThemeStore } from "../store/useThemeStore";
import { supabase } from "../lib/supabase";

const INITIAL_SIGNUP = {
  email: "",
  password: "",
  confirmPassword: "",
  legalFirstName: "",
  legalMiddleName: "",
  legalLastName: "",
  dateOfBirth: "",
  phoneNumber: "",
  citizenshipStatus: "us_citizen",
  streetAddress: "",
  aptUnit: "",
  city: "",
  state: "",
  zipCode: "",
  employmentStatus: "Employed",
  sourceOfFunds: "Salary / Wages",
  annualIncomeRange: "$50,000 - $100,000",
};

const STEP_LABELS = {
  1: "Account Login",
  2: "Personal Details",
  3: "Residential Address",
  4: "Income & Employment",
};

export default function AuthPage() {
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const signInWithPasskey = useAuthStore((s) => s.signInWithPasskey);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  // 'login' | 'signup' | 'forgot'
  const [mode, setMode] = useState("login");
  const [signupStep, setSignupStep] = useState(1);
  const [signupForm, setSignupForm] = useState(INITIAL_SIGNUP);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [localError, setLocalError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const stepTransitionTimeRef = useRef(0);

  const notifyError = (msg) => {
    setLocalError(msg);
    toast.error(msg);
  };

  const switchMode = (nextMode) => {
    clearError();
    setLocalError("");
    setNotice("");
    setSignupStep(1);
    setMode(nextMode);
  };

  const updateSignup = (key, value) => {
    setLocalError("");
    if (error) clearError();
    setSignupForm((prev) => ({ ...prev, [key]: value }));
  };

  const goToStep = (nextStep) => {
    stepTransitionTimeRef.current = Date.now();
    setSignupStep(nextStep);
  };

  const handleNextSignupStep = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    setLocalError("");

    if (signupStep === 1) {
      if (!signupForm.email.trim()) {
        notifyError("Please enter your email address.");
        return;
      }
      if (signupForm.password.length < 6) {
        notifyError("Password must be at least 6 characters.");
        return;
      }
      if (signupForm.password !== signupForm.confirmPassword) {
        notifyError("Passwords do not match.");
        return;
      }
      goToStep(2);
      return;
    }

    if (signupStep === 2) {
      if (
        !signupForm.legalFirstName.trim() ||
        !signupForm.legalLastName.trim() ||
        !signupForm.dateOfBirth ||
        !signupForm.phoneNumber.trim()
      ) {
        notifyError(
          "Please fill in your legal first name, last name, date of birth, and phone number."
        );
        return;
      }
      goToStep(3);
      return;
    }

    if (signupStep === 3) {
      if (
        !signupForm.streetAddress.trim() ||
        !signupForm.city.trim() ||
        !signupForm.state.trim() ||
        !signupForm.zipCode.trim()
      ) {
        notifyError(
          "Please complete your street address, city, state, and ZIP code."
        );
        return;
      }
      goToStep(4);
    }
  };

  const handlePasskeyLogin = async () => {
    setLocalError("");
    setNotice("");
    clearError();
    setPasskeyLoading(true);

    const res = await signInWithPasskey();
    setPasskeyLoading(false);

    if (res.success) {
      toast.success("Signed in with your passkey.");
    } else {
      const shortMsg = res.error || "Operation canceled or failed.";
      setLocalError(shortMsg);
      toast.error(shortMsg);
    }
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setNotice("");
    clearError();

    if (mode === "signup") {
      if (
        signupStep !== 4 ||
        Date.now() - stepTransitionTimeRef.current < 250
      ) {
        return;
      }

      const fullName = [
        signupForm.legalFirstName.trim(),
        signupForm.legalMiddleName.trim(),
        signupForm.legalLastName.trim(),
      ]
        .filter(Boolean)
        .join(" ");

      setSubmitting(true);
      const res = await signUp({
        email: signupForm.email.trim().toLowerCase(),
        password: signupForm.password,
        fullName,
        metadata: {
          legal_first_name: signupForm.legalFirstName.trim(),
          legal_middle_name: signupForm.legalMiddleName.trim() || null,
          legal_last_name: signupForm.legalLastName.trim(),
          date_of_birth: signupForm.dateOfBirth,
          phone_number: signupForm.phoneNumber.trim(),
          citizenship_status: signupForm.citizenshipStatus,
          street_address: signupForm.streetAddress.trim(),
          apt_unit: signupForm.aptUnit.trim() || null,
          city: signupForm.city.trim(),
          state: signupForm.state.trim(),
          zip_code: signupForm.zipCode.trim(),
          employment_status: signupForm.employmentStatus,
          source_of_funds: signupForm.sourceOfFunds,
          annual_income_range: signupForm.annualIncomeRange,
        },
      });
      setSubmitting(false);

      if (!res.success) {
        notifyError(res.error);
        return;
      }

      if (res.data?.session) {
        toast.success(
          "Welcome to Mexus Bank! You can add a passkey anytime in your profile."
        );
      } else {
        const msg =
          "Your Mexus Bank account has been created! Check your email to confirm your address, then sign in and add a passkey in your profile.";
        setNotice(msg);
        toast.success("Account created! Please verify your email.");
        setLoginEmail(signupForm.email.trim().toLowerCase());
        setSignupForm(INITIAL_SIGNUP);
        setSignupStep(1);
        setMode("login");
      }
      return;
    }

    if (mode === "forgot") {
      const cleanEmail = loginEmail.trim().toLowerCase();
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

    const res = await signIn({
      email: loginEmail.trim().toLowerCase(),
      password: loginPassword,
    });

    if (res.success) {
      toast.success("Signed in to Mexus Bank.");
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
        <BrandLogo className="h-9 w-auto object-contain" alt="Mexus Bank" />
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
        <div className="bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder rounded-3xl p-6 shadow-sm">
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

          {mode === "signup" ? (
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-mexus-blue">
                <span>
                  Step {signupStep} of 4 • {STEP_LABELS[signupStep]}
                </span>
                <span>{signupStep * 25}%</span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 mt-2 mb-4">
                {[1, 2, 3, 4].map((s) => (
                  <div
                    key={s}
                    className={`h-1.5 rounded-full transition-colors ${
                      s <= signupStep
                        ? "bg-mexus-blue"
                        : "bg-mexus-border dark:bg-mexus-darkBorder"
                    }`}
                  />
                ))}
              </div>

              <h1 className="text-xl font-bold tracking-tight text-mexus-navy dark:text-white">
                {signupStep === 1 && "Create your login"}
                {signupStep === 2 && "Tell us about yourself"}
                {signupStep === 3 && "Your residential address"}
                {signupStep === 4 && "Employment & income details"}
              </h1>
              <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1 leading-relaxed">
                {signupStep === 1 &&
                  "Set up your email and password to secure your Mexus account."}
                {signupStep === 2 &&
                  "Enter your legal details exactly as they appear on your ID."}
                {signupStep === 3 &&
                  "Required for U.S. banking compliance and account records."}
                {signupStep === 4 &&
                  "Final step—review your financial profile to open your account."}
              </p>
            </div>
          ) : (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white">
                {mode === "forgot" ? "Reset password" : "Welcome back"}
              </h1>
              <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1.5 leading-relaxed">
                {mode === "forgot"
                  ? "Enter your registered email to receive a password recovery link."
                  : "Sign in with your email and password, or tap the fingerprint icon."}
              </p>
            </div>
          )}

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

          <form onSubmit={handleFinalSubmit} noValidate className="mt-5 space-y-4">
            {mode !== "signup" && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      autoComplete="email"
                      value={loginEmail}
                      onChange={(e) => {
                        setLocalError("");
                        if (error) clearError();
                        setLoginEmail(e.target.value);
                      }}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>

                {mode === "login" && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        className="text-xs font-semibold text-mexus-blue hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => {
                          setLocalError("");
                          if (error) clearError();
                          setLoginPassword(e.target.value);
                        }}
                        placeholder="••••••••"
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
                    <span>{busy ? "Please wait..." : "Send Reset Link"}</span>
                    {!busy && <ArrowRight className="w-4 h-4" />}
                  </button>
                )}
              </>
            )}

            {mode === "signup" && signupStep === 1 && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      autoComplete="email"
                      value={signupForm.email}
                      onChange={(e) => updateSignup("email", e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Create Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={signupForm.password}
                      onChange={(e) => updateSignup("password", e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-mexus-muted absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={signupForm.confirmPassword}
                      onChange={(e) =>
                        updateSignup("confirmPassword", e.target.value)
                      }
                      placeholder="Re-enter password"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>
              </>
            )}

            {mode === "signup" && signupStep === 2 && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Legal First Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-mexus-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={signupForm.legalFirstName}
                        onChange={(e) =>
                          updateSignup("legalFirstName", e.target.value)
                        }
                        placeholder="First name"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Legal Last Name *
                    </label>
                    <input
                      type="text"
                      value={signupForm.legalLastName}
                      onChange={(e) =>
                        updateSignup("legalLastName", e.target.value)
                      }
                      placeholder="Last name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Middle Name
                    </label>
                    <input
                      type="text"
                      value={signupForm.legalMiddleName}
                      onChange={(e) =>
                        updateSignup("legalMiddleName", e.target.value)
                      }
                      placeholder="Optional"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Date of Birth *
                    </label>
                    <input
                      type="date"
                      value={signupForm.dateOfBirth}
                      onChange={(e) =>
                        updateSignup("dateOfBirth", e.target.value)
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Phone Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={signupForm.phoneNumber}
                      onChange={(e) =>
                        updateSignup("phoneNumber", e.target.value)
                      }
                      placeholder="+1 (555) 234-5678"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Citizenship / Residency Status
                  </label>
                  <select
                    value={signupForm.citizenshipStatus}
                    onChange={(e) =>
                      updateSignup("citizenshipStatus", e.target.value)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                  >
                    <option value="us_citizen">U.S. Citizen</option>
                    <option value="resident_alien">U.S. Resident Alien</option>
                    <option value="non_resident">Non-Resident Alien</option>
                  </select>
                </div>
              </>
            )}

            {mode === "signup" && signupStep === 3 && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Street Address *
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={signupForm.streetAddress}
                      onChange={(e) =>
                        updateSignup("streetAddress", e.target.value)
                      }
                      placeholder="1200 Market Street"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Apt / Suite / Unit
                    </label>
                    <input
                      type="text"
                      value={signupForm.aptUnit}
                      onChange={(e) => updateSignup("aptUnit", e.target.value)}
                      placeholder="Apt 4B"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      ZIP / Postal Code *
                    </label>
                    <input
                      type="text"
                      value={signupForm.zipCode}
                      onChange={(e) => updateSignup("zipCode", e.target.value)}
                      placeholder="19107"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      City *
                    </label>
                    <input
                      type="text"
                      value={signupForm.city}
                      onChange={(e) => updateSignup("city", e.target.value)}
                      placeholder="Philadelphia"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      State *
                    </label>
                    <input
                      type="text"
                      value={signupForm.state}
                      onChange={(e) => updateSignup("state", e.target.value)}
                      placeholder="PA"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>
              </>
            )}

            {mode === "signup" && signupStep === 4 && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Employment Status *
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      value={signupForm.employmentStatus}
                      onChange={(e) =>
                        updateSignup("employmentStatus", e.target.value)
                      }
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    >
                      <option value="Employed">
                        Employed (Full-Time / Part-Time)
                      </option>
                      <option value="Self-Employed">
                        Self-Employed / Business Owner
                      </option>
                      <option value="Student">Student</option>
                      <option value="Retired">Retired</option>
                      <option value="Unemployed">Unemployed</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Primary Source of Funds *
                  </label>
                  <select
                    value={signupForm.sourceOfFunds}
                    onChange={(e) =>
                      updateSignup("sourceOfFunds", e.target.value)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                  >
                    <option value="Salary / Wages">Salary / Wages</option>
                    <option value="Business Income">Business Revenue</option>
                    <option value="Savings / Investments">
                      Savings / Investments
                    </option>
                    <option value="Family / Allowance">Family / Allowance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Estimated Annual Income *
                  </label>
                  <select
                    value={signupForm.annualIncomeRange}
                    onChange={(e) =>
                      updateSignup("annualIncomeRange", e.target.value)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                  >
                    <option value="Under $25,000">Under $25,000</option>
                    <option value="$25,000 - $50,000">$25,000 - $50,000</option>
                    <option value="$50,000 - $100,000">$50,000 - $100,000</option>
                    <option value="$100,000 - $250,000">
                      $100,000 - $250,000
                    </option>
                    <option value="$250,000+">$250,000+</option>
                  </select>
                </div>

                <div className="p-3 rounded-xl bg-mexus-light/70 dark:bg-mexus-blue/10 border border-mexus-blue/20 text-[11px] text-mexus-text dark:text-mexus-darkText leading-relaxed">
                  New accounts start with a <strong>$2,500</strong> max balance
                  and <strong>$500</strong> transfer cap. Complete KYC
                  verification on the dashboard to unlock{" "}
                  <strong className="text-mexus-blue">Unlimited</strong> limits,
                  and enroll a passkey in your profile for one-tap sign-in.
                </div>
              </>
            )}

            {mode === "signup" && (
              <div className="flex items-center justify-between gap-3 pt-2">
                {signupStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLocalError("");
                      goToStep(signupStep - 1);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold hover:bg-mexus-background dark:hover:bg-mexus-darkBg transition cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                    Step 1 of 4
                  </span>
                )}

                {signupStep < 4 ? (
                  <button
                    key={`next-step-${signupStep}`}
                    type="button"
                    onClick={handleNextSignupStep}
                    className="flex items-center gap-1.5 bg-mexus-blue hover:bg-mexus-navy text-white font-semibold px-5 py-2.5 rounded-xl text-xs transition cursor-pointer ml-auto"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    key="submit-signup"
                    type="submit"
                    disabled={busy}
                    className="flex items-center gap-1.5 bg-mexus-navy hover:bg-mexus-blue disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-xl text-xs transition cursor-pointer ml-auto"
                  >
                    <span>
                      {busy ? "Creating Account..." : "Complete Sign Up"}
                    </span>
                    {!busy && <ArrowRight className="w-4 h-4" />}
                  </button>
                )}
              </div>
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