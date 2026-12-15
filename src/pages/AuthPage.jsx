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
  ArrowLeft,
  CheckCircle2,
  Loader2,
  User,
  Phone,
  FileText,
  X,
} from "lucide-react";
import BrandLogo from "../components/brand/BrandLogo";
import { useAuthStore } from "../store/useAuthStore";
import { useThemeStore } from "../store/useThemeStore";
import { supabase } from "../lib/supabase";

export const UNVERIFIED_LIMITS = {
  max_balance_limit: 500000.0,
  single_transfer_limit: 50000.0,
};

const TERMS_SECTIONS = [
  {
    heading: "I. Introduction",
    paragraphs: [
      'Mexus Bank endeavors to provide you with the highest quality Mobile Banking (the "Service") available. By enrolling in the Service, you agree to all the terms and conditions contained in this Agreement and Disclosure (the "Agreement").',
      "We may offer additional Mobile Banking services and features in the future. Any such added Mobile Banking services and features will be governed by this Agreement and by any terms and conditions provided to you at the time the new Mobile Banking service or feature is added and/or at the time of enrollment for the feature or service, if applicable. From time to time, we may amend these terms and modify or cancel the Mobile Banking services we offer without notice, except as may be required by Law.",
    ],
  },
  {
    heading: "II. Definitions",
    paragraphs: [
      'As used in this Agreement and Mobile Banking services, the following words have the meanings given below:',
      '"Account(s)" means your eligible Mexus Bank checking, savings, loan, certificate of deposit or safe deposit box information and other Mexus Bank products that can be accessed through Mobile Banking.',
      '"Device" means a supportable mobile device including a cellular phone or other mobile device that is web-enabled and allows secure SSL traffic which is also capable of receiving text messages. Your wireless carrier may assess you fees for data or text messaging services. Please consult your wireless plan or provider for details. "Mobile Banking" means the banking services accessible from the Device you have registered with us for Mobile Banking.',
      '"You" and "Your(s)," mean each person with authorized access to your Account(s) who applies and uses the Mobile Banking service.',
      '"We," "Us," and "Bank" means Mexus Bank.',
    ],
  },
  {
    heading: "III. Mobile Banking Service",
    paragraphs: [
      "A. Description of Service. Mobile Banking is offered as a convenience and supplemental service to our Online Banking services. It is not intended to replace access to Online Banking from your personal computer or other methods you use for managing your accounts and services with us. Mobile Banking allows you to access your Mexus Bank account information and transfer funds. To utilize the Mobile Banking Service, you must be enrolled to use Online Banking and then activate your Device within the Online Banking system. Information about Mexus Bank's Mobile Banking service is available on our website at www.MexusBank.com.",
      "We reserve the right to limit the types and number of accounts eligible and the right to refuse to make any transaction you request through Mobile Banking. We may also reserve the right to modify the scope of the Service at any time.",
      'Mobile Banking may not be accessible or may have limited utility over some network carriers. In addition, the Service may not be supportable for all Devices. Mexus Bank cannot guarantee and is not responsible for the availability of data services provided by your mobile carrier, such as data outages or "out of range" issues.',
      "B. Use of Service. In order to properly use Mobile Banking, you should review and follow the instructions provided on our website. You agree to accept responsibility for learning how to use Mobile Banking in accordance with the online instructions and agree that you will contact us directly if you have any problems with Mobile Banking. We may modify the Service from time to time at our sole discretion. In the event of any modifications, you are responsible for making sure you understand how to use Mobile Banking as modified. You also accept responsibility for making sure that you know how to properly use your Device and we will not be liable to you for any losses caused by your failure to properly use the Service or your Device.",
      "C. Other Agreements. You agree that, when you use Mobile Banking, you remain subject to the terms and conditions of your existing agreements with any unaffiliated service providers, including, but not limited to, your mobile service provider and that this Agreement does not amend or supersede any of those agreements. You understand that those agreements may provide for fees, limitations and restrictions which might impact your use of Mobile Banking (such as data usage or text messaging charges imposed on you by your mobile service provider for your use of or interaction with Mobile Banking), and you agree to be solely responsible for all such fees, limitations and restrictions. You agree that only your mobile service provider is responsible for its products and services. Accordingly, you agree to resolve any problems with your provider directly without involving us.",
      "Any deposit account, loan or other banking product accessed through this Service is also subject to the Account Agreements and Disclosures provided at the time of Account opening. You should review the Account disclosures carefully, as they may include transaction limitations and fees which might apply to your use of Mobile Banking.",
    ],
  },
  {
    heading: "IV. Permitted Mobile Banking Transfers",
    paragraphs: [
      'You may use the Service to transfer funds between your eligible Mexus Bank accounts ("Internal Transfer"). You may not transfer to or from an Account at another financial institution using Mobile Banking.',
      "If you submit your transfer request prior to the deadline established by us for Mobile Banking transfer service, you will initiate an immediate Internal Transfer via Mobile Banking. Transfer transaction requests received after 6:00 p.m. CST on business days and all transactions which are requested on Saturdays, Sundays, or holidays on which the Bank chooses to remain closed, will be processed on the Bank's next business day.",
      "You must have sufficient funds available in the selected account at the time the transfer request is received, including any available overdraft protection. We may process transfers that exceed your available balance at our sole discretion. If we process the transfer and unless your overdraft protection is provided via an Overdraft Line of Credit, you agree to cover any overdraft amount plus any applicable fees.",
      "Federal regulations require financial institutions to limit the way withdrawals may be made from a savings or money market account. Each transfer from a savings or money market account using Mobile Banking is counted as one of the six limited transactions permitted each monthly statement cycle period, as described in the Deposit Account Agreement and Disclosures. You may be subject to fees or account conversion if you exceed the transactions limits of your Account using Mobile Banking or any other methods outlined in your Deposit Account Agreement and Disclosures.",
      "We may also limit the type, frequency and amount of transfers for security purposes and may change or impose the limits without notice, at our option.",
      "You agree to confirm the completion of each transfer in your account balance and transaction history before withdrawing transferred funds.",
    ],
  },
  {
    heading: "V. Your Responsibilities",
    paragraphs: [
      "You represent and agree to the following by enrolling for Mobile Banking or by using the Service:",
      "A. Account Ownership/Accurate Information. You represent that you are the legal owner of the Accounts and other financial information which may be accessed via Mobile Banking. You represent and agree that all information you provide to us in connection with Mobile Banking is accurate, current and complete, and that you have the right to provide such information to us for the purpose of using Mobile Banking. You agree not to misrepresent your identity or your account information. You agree to keep your account information up to date and accurate. You represent that you are an authorized user of the Device you will use to access Mobile Banking.",
      "B. User Security. You agree to take every precaution to ensure the safety, security and integrity of your account and transactions when using Mobile Banking. You agree not to leave your Device unattended while logged into Mobile Banking and to log off immediately at the completion of each access by you. You agree not to provide your username, password or other access information to any unauthorized person. If you permit other persons to use your Device, login information, or other means to access Mobile Banking, you are responsible for any transactions they authorize and we will not be liable for any damages resulting to you. You agree not to use any personally identifiable information when creating shortcuts to your Account.",
      "We make no representation that any content or use of Mobile Banking is available for use in locations outside of the United States. Accessing Mobile Banking from locations outside of the United States is at your own risk.",
      "C. User Conduct. You agree not to use Mobile Banking or the content or information delivered through Mobile Banking in any way that would: (a) infringe any third-party copyright, patent, trademark, trade secret or other proprietary rights or rights of privacy, including any rights in the Software; (b) be fraudulent or involve the sale of counterfeit or stolen items, including, but not limited to, use of Mobile Banking to impersonate another person or entity; (c) violate any law, statute, ordinance or regulation (including, but not limited to, those governing export control, consumer protection, unfair competition, anti-discrimination or false advertising); (d) be false, misleading or inaccurate; (e) create liability for us or our affiliates or service providers, or cause us to lose (in whole or in part) the services of any of our service providers; (f) be defamatory, trade libelous, unlawfully threatening or unlawfully harassing; (g) potentially be perceived as illegal, offensive or objectionable; (h) interfere with or disrupt computer networks connected to Mobile Banking; (i) interfere with or disrupt the use of Mobile Banking by any other user; or (j) use Mobile Banking in such a manner as to gain unauthorized entry or access to the computer systems of others.",
      "D. No Commercial Use or Re-Sale. You agree that the Service is only for the personal or business use of individuals authorized to access your account information. You agree not to make any commercial use of Mobile Banking or resell, lease, rent or distribute access to Mobile Banking.",
      "E. Indemnification. Unless caused by our intentional misconduct or gross negligence, you agree to indemnify, defend and hold harmless Mexus Bank its affiliates, officers, directors, employees, consultants, agents, service providers, and licensors from any and all third party claims, liability, damages, expenses and costs (including, but not limited to, reasonable attorneys' fees) caused by or arising from (a) a third party claim, dispute, action, or allegation of infringement, misuse, or misappropriation based on information, data, files, or otherwise in connection with the Service; (b) your violation of any law or rights of a third party; or (c) your use, or use by a third party, of Mobile Banking.",
    ],
  },
];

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
  const [signupStep, setSignupStep] = useState(1); // 1: Identity & Phone | 2: Email, Password & Terms

  // Step 1 fields
  const [legalFirstName, setLegalFirstName] = useState("");
  const [legalMiddleName, setLegalMiddleName] = useState("");
  const [legalLastName, setLegalLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  // Step 2 & Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);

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
    setSignupStep(1);
    setAcceptedTerms(false);
    setMode(nextMode);
  };

  const handleNextSignupStep = () => {
    setLocalError("");
    if (error) clearError?.();

    const first = legalFirstName.trim();
    const last = legalLastName.trim();
    const phone = phoneNumber.trim();

    if (!first) {
      notifyError("Please enter your legal first name.");
      return;
    }
    if (!last) {
      notifyError("Please enter your legal last name.");
      return;
    }
    if (!phone) {
      notifyError("Please enter your phone number.");
      return;
    }

    setSignupStep(2);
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
      if (signupStep === 1) {
        handleNextSignupStep();
        return;
      }

      const first = legalFirstName.trim();
      const middle = legalMiddleName.trim();
      const last = legalLastName.trim();
      const phone = phoneNumber.trim();

      if (!first || !last || !phone) {
        setSignupStep(1);
        notifyError(
          "Please complete your legal first name, legal last name, and phone number."
        );
        return;
      }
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
      if (!acceptedTerms) {
        notifyError(
          "You must accept the Terms & Conditions to create an account."
        );
        return;
      }

      const combinedFullName = [first, middle, last].filter(Boolean).join(" ");
      const termsAcceptedAt = new Date().toISOString();

      setSubmitting(true);
      const res = await signUp({
        email: cleanEmail,
        password,
        fullName: combinedFullName,
        metadata: {
          legal_first_name: first,
          legal_middle_name: middle || null,
          legal_last_name: last,
          full_name: combinedFullName,
          phone_number: phone,
          terms_accepted: true,
          terms_accepted_at: termsAcceptedAt,
          kyc_status: "unverified",
          ...UNVERIFIED_LIMITS,
        },
      });

      const createdUserId = res.data?.user?.id;
      const savedPrivacyChoice = (() => {
        try {
          return localStorage.getItem("mexus_privacy_security_choice_v1");
        } catch {
          return null;
        }
      })();

      if (res.success && createdUserId) {
        await supabase
          .from("profiles")
          .update({
            email: cleanEmail,
            full_name: combinedFullName,
            legal_first_name: first,
            legal_middle_name: middle || null,
            legal_last_name: last,
            phone_number: phone,
            terms_accepted: true,
            terms_accepted_at: termsAcceptedAt,
            ...(savedPrivacyChoice === "accepted" ||
            savedPrivacyChoice === "rejected"
              ? {
                  privacy_security_consent: savedPrivacyChoice,
                  privacy_security_updated_at: termsAcceptedAt,
                }
              : {}),
          })
          .eq("id", createdUserId);
      }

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
        setSignupStep(1);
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
      {/* Terms & Conditions Modal */}
      {termsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="terms-modal-title"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-2xs flex items-center justify-center p-4"
          onClick={() => setTermsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-mexus-border dark:border-mexus-darkBorder">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-mexus-blue" />
                <h2
                  id="terms-modal-title"
                  className="text-sm font-bold text-mexus-navy dark:text-white"
                >
                  Mexus Bank Mobile Banking Agreement &amp; Disclosure
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                aria-label="Close Terms and Conditions"
                className="p-1.5 rounded-lg text-mexus-muted hover:text-mexus-navy dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs leading-relaxed text-mexus-muted dark:text-mexus-darkMuted">
              {TERMS_SECTIONS.map((sec) => (
                <div key={sec.heading} className="space-y-2">
                  <h3 className="text-sm font-bold text-mexus-navy dark:text-white">
                    {sec.heading}
                  </h3>
                  {sec.paragraphs.map((text, idx) => (
                    <p key={idx}>{text}</p>
                  ))}
                </div>
              ))}
            </div>

            <div className="px-5 py-3.5 border-t border-mexus-border dark:border-mexus-darkBorder flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold text-mexus-navy dark:text-white hover:bg-mexus-background dark:hover:bg-mexus-darkBg transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setAcceptedTerms(true);
                  setTermsModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold transition cursor-pointer"
              >
                Accept Terms
              </button>
            </div>
          </div>
        </div>
      )}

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
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white">
                {mode === "forgot"
                  ? "Reset password"
                  : mode === "signup"
                  ? "Create your account"
                  : "Welcome back"}
              </h1>
              {mode === "signup" && (
                <span className="px-2.5 py-1 rounded-full bg-mexus-blue/12 text-mexus-blue text-[11px] font-bold">
                  Step {signupStep} of 2
                </span>
              )}
            </div>

            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1.5 leading-relaxed">
              {mode === "forgot"
                ? "Enter your registered email to receive a password recovery link."
                : mode === "signup"
                ? signupStep === 1
                  ? "Enter your legal name and phone number."
                  : "Set your email and password, and accept the Terms & Conditions. Starts with $50,000 single transfer and $500,000 max balance limits."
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
            {/* Step 1 of Registration: First Name, Middle Name, Last Name, Phone Number */}
            {mode === "signup" && signupStep === 1 && (
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    First Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoComplete="given-name"
                      value={legalFirstName}
                      onChange={(e) => {
                        setLocalError("");
                        if (error) clearError?.();
                        setLegalFirstName(e.target.value);
                      }}
                      placeholder="First name"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Middle Name (Optional)
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoComplete="additional-name"
                      value={legalMiddleName}
                      onChange={(e) => {
                        setLocalError("");
                        if (error) clearError?.();
                        setLegalMiddleName(e.target.value);
                      }}
                      placeholder="Middle name"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Last Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoComplete="family-name"
                      value={legalLastName}
                      onChange={(e) => {
                        setLocalError("");
                        if (error) clearError?.();
                        setLegalLastName(e.target.value);
                      }}
                      placeholder="Last name"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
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
                      autoComplete="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        setLocalError("");
                        if (error) clearError?.();
                        setPhoneNumber(e.target.value);
                      }}
                      placeholder="+1 (555) 234-5678"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Login, Forgot Password, or Step 2 of Registration */}
            {(mode !== "signup" || signupStep === 2) && (
              <>
                {mode === "signup" && (
                  <div className="flex items-center justify-between rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder px-3.5 py-2 text-xs">
                    <div className="truncate space-y-0.5">
                      <p className="text-mexus-muted dark:text-mexus-darkMuted truncate">
                        Name:{" "}
                        <strong className="text-mexus-navy dark:text-white">
                          {[
                            legalFirstName.trim(),
                            legalMiddleName.trim(),
                            legalLastName.trim(),
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        </strong>
                      </p>
                      <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted truncate">
                        Phone: {phoneNumber.trim()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSignupStep(1)}
                      className="text-mexus-blue font-semibold hover:underline shrink-0 ml-2 cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                )}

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
                  <>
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

                    <div className="rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder p-3">
                      <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(e) => {
                            setLocalError("");
                            setAcceptedTerms(e.target.checked);
                          }}
                          className="mt-0.5 h-4 w-4 rounded border-mexus-border text-mexus-blue focus:ring-mexus-blue cursor-pointer"
                        />
                        <span className="text-mexus-muted dark:text-mexus-darkMuted leading-relaxed">
                          I agree to the{" "}
                          <button
                            type="button"
                            onClick={() => setTermsModalOpen(true)}
                            className="font-semibold text-mexus-blue hover:underline cursor-pointer"
                          >
                            Terms &amp; Conditions
                          </button>{" "}
                          of Mexus Bank. *
                        </span>
                      </label>
                    </div>
                  </>
                )}
              </>
            )}

            {/* Submit / Step Buttons */}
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
            ) : mode === "signup" && signupStep === 1 ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleNextSignupStep}
                className="w-full flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
              >
                <span>Continue to Step 2</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                {mode === "signup" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setSignupStep(1)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-xs font-semibold hover:border-mexus-blue transition cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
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
        <span>Mexus Bank • 256-Bit Protected Access</span>
      </footer>
    </div>
  );
}