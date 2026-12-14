import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  Upload,
  Camera,
  FileCheck2,
  RefreshCw,
  ArrowLeft,
  Clock,
} from "lucide-react";
import { useBankStore } from "../store/useBankStore";
import { useAuthStore } from "../store/useAuthStore";
import { supabase } from "../lib/supabase";

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

const INITIAL_FORM = {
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
  ssnLast4: "",
  idType: "drivers_license",
  idNumber: "",
  idExpiration: "",
  employmentStatus: "Employed",
  sourceOfFunds: "Salary / Wages",
  annualIncomeRange: "$50,000 - $100,000",
};

function buildPrefilledForm(profile, existingSubmission, user) {
  const meta = user?.user_metadata || {};
  const src = { ...meta, ...(profile || {}), ...(existingSubmission || {}) };

  const nameParts = (src.full_name || "").trim().split(/\s+/).filter(Boolean);
  const fallbackFirst = nameParts[0] || "";
  const fallbackLast =
    nameParts.length > 1 ? nameParts[nameParts.length - 1] : "";
  const fallbackMiddle =
    nameParts.length > 2 ? nameParts.slice(1, -1).join(" ") : "";

  return {
    legalFirstName: src.legal_first_name || fallbackFirst,
    legalMiddleName: src.legal_middle_name || fallbackMiddle,
    legalLastName: src.legal_last_name || fallbackLast,
    dateOfBirth: src.date_of_birth || "",
    phoneNumber: src.phone_number || "",
    citizenshipStatus: src.citizenship_status || "us_citizen",
    streetAddress: src.street_address || "",
    aptUnit: src.apt_unit || "",
    city: src.city || "",
    state: src.state || "",
    zipCode: src.zip_code || "",
    ssnLast4: src.ssn_last4 || "",
    idType: src.id_type || "drivers_license",
    idNumber: src.id_number || "",
    idExpiration: src.id_expiration || "",
    employmentStatus: src.employment_status || "Employed",
    sourceOfFunds: src.source_of_funds || "Salary / Wages",
    annualIncomeRange: src.annual_income_range || "$50,000 - $100,000",
  };
}

export default function KycPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const actionLoading = useBankStore((s) => s.actionLoading);
  const error = useBankStore((s) => s.error);
  const clearBankError = useBankStore((s) => s.clearBankError);

  const [form, setForm] = useState(INITIAL_FORM);
  const [existingSubmission, setExistingSubmission] = useState(null);
  const [idDocumentFile, setIdDocumentFile] = useState(null);
  const [selfieFile, setSelfieFile] = useState(null);
  const [selfiePreviewUrl, setSelfiePreviewUrl] = useState("");
  const [cameraActive, setCameraActive] = useState(false);

  const [localError, setLocalError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const kycStatus =
    existingSubmission?.status || profile?.kyc_status || "unverified";
  const isKycLocked = kycStatus === "pending";

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (isKycLocked) {
      stopCamera();
    }
  }, [isKycLocked]);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  useEffect(() => {
    let active = true;

    async function loadData() {
      clearBankError?.();
      let profileRow = profile || null;
      let subRow = null;

      if (user?.id) {
        const [freshProfileRes, subRes] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
          supabase
            .from("kyc_submissions")
            .select("*")
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);
        if (freshProfileRes.data) profileRow = freshProfileRes.data;
        subRow = subRes.data || null;
      }

      if (!active) return;
      setExistingSubmission(subRow);
      setForm(buildPrefilledForm(profileRow, subRow, user));
    }

    loadData();

    return () => {
      active = false;
    };
  }, [user, profile, clearBankError]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (selfiePreviewUrl) URL.revokeObjectURL(selfiePreviewUrl);
    };
  }, [selfiePreviewUrl]);

  const updateField = (key, value) => {
    if (isKycLocked) return;
    setLocalError("");
    if (error) clearBankError?.();
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const applySelfie = (blobOrFile) => {
    if (isKycLocked || !blobOrFile) return;
    if (blobOrFile.size > MAX_FILE_BYTES) {
      setLocalError("Selfie image must be 8 MB or smaller.");
      return;
    }
    const file =
      blobOrFile instanceof File
        ? blobOrFile
        : new File([blobOrFile], "kyc-selfie.jpg", { type: "image/jpeg" });

    if (selfiePreviewUrl) URL.revokeObjectURL(selfiePreviewUrl);
    setLocalError("");
    setSelfieFile(file);
    setSelfiePreviewUrl(URL.createObjectURL(file));
  };

  const startCamera = async () => {
    if (isKycLocked) return;
    setLocalError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setLocalError(
        "Unable to access camera. You can upload a selfie image instead."
      );
    }
  };

  const captureSelfie = () => {
    if (isKycLocked) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          applySelfie(blob);
          stopCamera();
        }
      },
      "image/jpeg",
      0.9
    );
  };

  const handleDocumentChange = (e) => {
    if (isKycLocked) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setLocalError("KYC document must be 8 MB or smaller.");
      return;
    }
    setLocalError("");
    setIdDocumentFile(file);
  };

  const handleSelfieUploadChange = (e) => {
    if (isKycLocked) return;
    const file = e.target.files?.[0];
    if (!file) return;
    applySelfie(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isKycLocked) {
      setLocalError(
        "Your KYC submission is pending review and is locked until review completes."
      );
      return;
    }
    setLocalError("");

    if (
      !form.legalFirstName.trim() ||
      !form.legalLastName.trim() ||
      !form.dateOfBirth ||
      !form.phoneNumber.trim()
    ) {
      setLocalError(
        "Please fill in your legal first name, legal last name, date of birth, and phone number."
      );
      return;
    }

    if (
      !form.streetAddress.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.zipCode.trim()
    ) {
      setLocalError(
        "Please provide your complete residential street address, city, state, and ZIP code."
      );
      return;
    }

    if (!/^\d{4}$/.test(form.ssnLast4.trim())) {
      setLocalError("Enter the last 4 digits of your SSN or Tax ID.");
      return;
    }

    if (!form.idNumber.trim() || !form.idExpiration) {
      setLocalError("Enter your government ID number and expiration date.");
      return;
    }

    const hasExistingDoc = Boolean(existingSubmission?.id_document_path);
    const hasExistingSelfie = Boolean(existingSubmission?.selfie_path);

    if (!idDocumentFile && !hasExistingDoc) {
      setLocalError("Please upload your KYC ID document.");
      return;
    }

    if (!selfieFile && !hasExistingSelfie) {
      setLocalError("Please take or upload a selfie for verification.");
      return;
    }

    if (!user?.id) {
      setLocalError("You must be signed in to submit KYC.");
      return;
    }

    setSubmitting(true);
    try {
      let docPath = existingSubmission?.id_document_path || null;
      let selfiePath = existingSubmission?.selfie_path || null;

      if (idDocumentFile) {
        const docExt = idDocumentFile.name.split(".").pop() || "jpg";
        const nextDocPath = `${user.id}/kyc-id-${Date.now()}.${docExt}`;
        const { error: docErr } = await supabase.storage
          .from("kyc-documents")
          .upload(nextDocPath, idDocumentFile, { upsert: true });
        if (docErr) throw docErr;
        docPath = nextDocPath;
      }

      if (selfieFile) {
        const selfieExt = selfieFile.name.split(".").pop() || "jpg";
        const nextSelfiePath = `${user.id}/kyc-selfie-${Date.now()}.${selfieExt}`;
        const { error: selfieErr } = await supabase.storage
          .from("kyc-documents")
          .upload(nextSelfiePath, selfieFile, { upsert: true });
        if (selfieErr) throw selfieErr;
        selfiePath = nextSelfiePath;
      }

      const nowIso = new Date().toISOString();

      const { error: subErr } = await supabase
        .from("kyc_submissions")
        .upsert(
          {
            user_id: user.id,
            legal_first_name: form.legalFirstName.trim(),
            legal_middle_name: form.legalMiddleName.trim() || null,
            legal_last_name: form.legalLastName.trim(),
            date_of_birth: form.dateOfBirth,
            phone_number: form.phoneNumber.trim(),
            street_address: form.streetAddress.trim(),
            apt_unit: form.aptUnit.trim() || null,
            city: form.city.trim(),
            state: form.state.trim(),
            zip_code: form.zipCode.trim(),
            citizenship_status: form.citizenshipStatus,
            ssn_last4: form.ssnLast4.trim(),
            id_type: form.idType,
            id_number: form.idNumber.trim(),
            id_expiration: form.idExpiration,
            employment_status: form.employmentStatus,
            source_of_funds: form.sourceOfFunds,
            annual_income_range: form.annualIncomeRange,
            id_document_path: docPath,
            selfie_path: selfiePath,
            status: "pending",
            submitted_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: "user_id" }
        );

      if (subErr) throw subErr;

      const fullName = [
        form.legalFirstName.trim(),
        form.legalMiddleName.trim(),
        form.legalLastName.trim(),
      ]
        .filter(Boolean)
        .join(" ");

      const { error: profileErr } = await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          legal_first_name: form.legalFirstName.trim(),
          legal_middle_name: form.legalMiddleName.trim() || null,
          legal_last_name: form.legalLastName.trim(),
          date_of_birth: form.dateOfBirth,
          phone_number: form.phoneNumber.trim(),
          citizenship_status: form.citizenshipStatus,
          street_address: form.streetAddress.trim(),
          apt_unit: form.aptUnit.trim() || null,
          city: form.city.trim(),
          state: form.state.trim(),
          zip_code: form.zipCode.trim(),
          employment_status: form.employmentStatus,
          source_of_funds: form.sourceOfFunds,
          annual_income_range: form.annualIncomeRange,
          kyc_status: "pending",
        })
        .eq("id", user.id);

      if (profileErr) throw profileErr;

      await fetchUserData?.(user.id);
      stopCamera();
      setSubmittedSuccess(true);
      toast.success("KYC verification submitted.");
    } catch (err) {
      setLocalError(err?.message || "Failed to submit KYC verification.");
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = actionLoading || submitting;
  const activeError = localError || error;

  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              navigate("/dashboard");
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-mexus-blue hover:underline mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white">
            {kycStatus === "rejected"
              ? "Resubmit Identity Verification"
              : "Identity Verification (KYC)"}
          </h1>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full capitalize ${
            isKycLocked
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
              : "bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue"
          }`}
        >
          {isKycLocked ? (
            <Lock className="w-3.5 h-3.5" />
          ) : (
            <ShieldCheck className="w-3.5 h-3.5" />
          )}
          <span>{kycStatus}</span>
        </span>
      </div>

      {isKycLocked ? (
        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-amber-500/35 p-6 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-mexus-navy dark:text-white">
                  KYC Locked — Under Review
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400">
                  <Lock className="w-3 h-3" />
                  Pending
                </span>
              </div>
              <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted leading-relaxed">
                Your identity verification is currently pending review and
                locked from edits. You cannot modify details or resubmit until
                the review is completed.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-mexus-muted dark:text-mexus-darkMuted">
                Full Legal Name
              </p>
              <p className="font-semibold text-mexus-navy dark:text-white mt-0.5">
                {[form.legalFirstName, form.legalMiddleName, form.legalLastName]
                  .filter(Boolean)
                  .join(" ") || "—"}
              </p>
            </div>
            <div>
              <p className="text-mexus-muted dark:text-mexus-darkMuted">
                Submitted At
              </p>
              <p className="font-semibold text-mexus-navy dark:text-white mt-0.5">
                {existingSubmission?.submitted_at
                  ? new Date(existingSubmission.submitted_at).toLocaleString()
                  : "Recently submitted"}
              </p>
            </div>
            <div>
              <p className="text-mexus-muted dark:text-mexus-darkMuted">
                ID Document
              </p>
              <p className="font-semibold text-mexus-navy dark:text-white mt-0.5">
                {existingSubmission?.id_document_path ? "Uploaded" : "On file"}
              </p>
            </div>
            <div>
              <p className="text-mexus-muted dark:text-mexus-darkMuted">
                Selfie Verification
              </p>
              <p className="font-semibold text-mexus-navy dark:text-white mt-0.5">
                {existingSubmission?.selfie_path ? "Uploaded" : "On file"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="w-full sm:w-auto bg-mexus-blue hover:bg-mexus-navy text-white font-semibold px-6 py-2.5 rounded-xl text-xs transition cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      ) : submittedSuccess ? (
        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-mexus-success/10 text-mexus-success flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-mexus-navy dark:text-white">
              Verification Now Pending
            </h2>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted leading-relaxed max-w-sm mx-auto">
              Your details, ID document, and selfie have been submitted for
              review and your KYC form is now locked while pending. Once
              approved, your account limits will be upgraded to Unlimited.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="w-full sm:w-auto bg-mexus-blue hover:bg-mexus-navy text-white font-semibold px-6 py-3 rounded-xl text-sm transition cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-[11px]">
            <div>
              <p className="font-semibold text-mexus-warning">
                Unverified Tier Limits
              </p>
              <p className="text-mexus-muted dark:text-mexus-darkMuted mt-0.5">
                Max: $100,000.00 • Tx: $10,000.00
              </p>
            </div>
            <div className="border-l border-mexus-border dark:border-mexus-darkBorder pl-2.5">
              <p className="font-semibold text-mexus-success">After Approval</p>
              <p className="text-mexus-muted dark:text-mexus-darkMuted mt-0.5">
                Unlimited Balance &amp; Transfers
              </p>
            </div>
          </div>

          {activeError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-mexus-danger/10 border border-mexus-danger/30 text-mexus-danger text-xs font-medium"
            >
              {activeError}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-5 space-y-5"
          >
            {/* Personal Details */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
                Personal &amp; Contact Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Legal First Name *
                  </label>
                  <input
                    type="text"
                    disabled={isKycLocked || isBusy}
                    value={form.legalFirstName}
                    onChange={(e) =>
                      updateField("legalFirstName", e.target.value)
                    }
                    placeholder="First name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Legal Last Name *
                  </label>
                  <input
                    type="text"
                    disabled={isKycLocked || isBusy}
                    value={form.legalLastName}
                    onChange={(e) =>
                      updateField("legalLastName", e.target.value)
                    }
                    placeholder="Last name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Date of Birth *
                  </label>
                  <input
                    type="date"
                    disabled={isKycLocked || isBusy}
                    value={form.dateOfBirth}
                    onChange={(e) => updateField("dateOfBirth", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    disabled={isKycLocked || isBusy}
                    value={form.phoneNumber}
                    onChange={(e) => updateField("phoneNumber", e.target.value)}
                    placeholder="+1 (555) 019-2834"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>
              </div>
            </div>

            {/* Residential Address */}
            <div className="space-y-3 pt-2 border-t border-mexus-border dark:border-mexus-darkBorder">
              <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
                Residential Address
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Street Address *
                </label>
                <input
                  type="text"
                  disabled={isKycLocked || isBusy}
                  value={form.streetAddress}
                  onChange={(e) => updateField("streetAddress", e.target.value)}
                  placeholder="1200 Market Street"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    disabled={isKycLocked || isBusy}
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="City"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    disabled={isKycLocked || isBusy}
                    value={form.state}
                    onChange={(e) => updateField("state", e.target.value)}
                    placeholder="State"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    ZIP Code *
                  </label>
                  <input
                    type="text"
                    disabled={isKycLocked || isBusy}
                    value={form.zipCode}
                    onChange={(e) => updateField("zipCode", e.target.value)}
                    placeholder="19107"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>
              </div>
            </div>

            {/* Government ID, Document & Selfie */}
            <div className="space-y-3 pt-2 border-t border-mexus-border dark:border-mexus-darkBorder">
              <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
                Government ID, Document &amp; Selfie
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    SSN Last 4 Digits *
                  </label>
                  <input
                    type="text"
                    disabled={isKycLocked || isBusy}
                    maxLength={4}
                    inputMode="numeric"
                    value={form.ssnLast4}
                    onChange={(e) =>
                      updateField("ssnLast4", e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="1234"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Government ID Type
                  </label>
                  <select
                    disabled={isKycLocked || isBusy}
                    value={form.idType}
                    onChange={(e) => updateField("idType", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  >
                    <option value="drivers_license">
                      Driver&apos;s License
                    </option>
                    <option value="state_id">State ID</option>
                    <option value="passport">Passport</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    ID Number *
                  </label>
                  <input
                    type="text"
                    disabled={isKycLocked || isBusy}
                    value={form.idNumber}
                    onChange={(e) => updateField("idNumber", e.target.value)}
                    placeholder="DL-998877"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    ID Expiration *
                  </label>
                  <input
                    type="date"
                    disabled={isKycLocked || isBusy}
                    value={form.idExpiration}
                    onChange={(e) => updateField("idExpiration", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm disabled:opacity-60 focus:outline-none focus:border-mexus-blue"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Upload KYC Document *
                </label>
                <label
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg p-3.5 text-center transition ${
                    isKycLocked || isBusy
                      ? "opacity-60 cursor-not-allowed"
                      : "cursor-pointer hover:border-mexus-blue"
                  }`}
                >
                  <Upload className="w-4 h-4 text-mexus-blue" />
                  <span className="text-xs font-medium text-mexus-text dark:text-white">
                    {idDocumentFile
                      ? idDocumentFile.name
                      : existingSubmission?.id_document_path
                      ? "ID document already on file (choose to replace)"
                      : "Choose ID document (JPG, PNG, or PDF)"}
                  </span>
                  <span className="text-[10px] text-mexus-muted dark:text-mexus-darkMuted">
                    Max 8 MB
                  </span>
                  <input
                    type="file"
                    disabled={isKycLocked || isBusy}
                    accept="image/*,application/pdf"
                    onChange={handleDocumentChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  Selfie Verification *
                </label>

                {cameraActive && !isKycLocked && (
                  <div className="space-y-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder p-2.5 bg-mexus-background dark:bg-mexus-darkBg">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full max-h-48 rounded-lg object-cover bg-black"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={captureSelfie}
                        className="flex-1 py-2 rounded-lg bg-mexus-blue text-white text-xs font-semibold cursor-pointer"
                      >
                        Take Selfie
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="px-3 py-2 rounded-lg border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}

                <canvas ref={canvasRef} className="hidden" />

                {selfiePreviewUrl && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder p-2.5 bg-mexus-background dark:bg-mexus-darkBg">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={selfiePreviewUrl}
                        alt="Selfie preview"
                        className="w-11 h-11 rounded-lg object-cover"
                      />
                      <div>
                        <p className="text-xs font-semibold flex items-center gap-1 text-mexus-success">
                          <FileCheck2 className="w-3.5 h-3.5" />
                          Selfie attached
                        </p>
                        <p className="text-[10px] text-mexus-muted dark:text-mexus-darkMuted">
                          {selfieFile?.name}
                        </p>
                      </div>
                    </div>
                    {!isKycLocked && (
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(selfiePreviewUrl);
                          setSelfiePreviewUrl("");
                          setSelfieFile(null);
                        }}
                        className="text-[11px] font-semibold text-mexus-danger hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isKycLocked || isBusy}
                    onClick={startCamera}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue text-xs font-semibold hover:bg-mexus-blue hover:text-white disabled:opacity-60 transition cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{selfieFile ? "Retake Selfie" : "Use Camera"}</span>
                  </button>

                  <label
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold transition ${
                      isKycLocked || isBusy
                        ? "opacity-60 cursor-not-allowed"
                        : "hover:border-mexus-blue cursor-pointer"
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Upload Selfie</span>
                    <input
                      type="file"
                      disabled={isKycLocked || isBusy}
                      accept="image/*"
                      capture="user"
                      onChange={handleSelfieUploadChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy || isKycLocked}
              className="w-full flex items-center justify-center gap-2 bg-mexus-navy hover:bg-mexus-blue disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {isKycLocked
                  ? "KYC Locked (Pending Review)"
                  : isBusy
                  ? "Uploading & Submitting..."
                  : "Submit KYC Verification"}
              </span>
            </button>
          </form>
        </>
      )}
    </div>
  );
}
