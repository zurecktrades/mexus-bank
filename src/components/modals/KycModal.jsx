import React, { useEffect, useRef, useState } from "react";
import {
  X,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Lock,
  CheckCircle2,
  Upload,
  Camera,
  FileCheck2,
  RefreshCw,
} from "lucide-react";
import { useBankStore } from "../../store/useBankStore";
import { useAuthStore } from "../../store/useAuthStore";
import { supabase } from "../../lib/supabase";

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

function getMissingStep1Fields(form) {
  return {
    legalFirstName: !form.legalFirstName.trim(),
    legalLastName: !form.legalLastName.trim(),
    dateOfBirth: !form.dateOfBirth,
    phoneNumber: !form.phoneNumber.trim(),
  };
}

function getMissingStep2Fields(form) {
  return {
    streetAddress: !form.streetAddress.trim(),
    city: !form.city.trim(),
    state: !form.state.trim(),
    zipCode: !form.zipCode.trim(),
  };
}

function isStep1Complete(form) {
  const m = getMissingStep1Fields(form);
  return (
    !m.legalFirstName &&
    !m.legalLastName &&
    !m.dateOfBirth &&
    !m.phoneNumber
  );
}

function isStep2Complete(form) {
  const m = getMissingStep2Fields(form);
  return !m.streetAddress && !m.city && !m.state && !m.zipCode;
}

function getFirstIncompleteStep(form) {
  if (!isStep1Complete(form)) return 1;
  if (!isStep2Complete(form)) return 2;
  return 3;
}

export default function KycModal({
  isOpen,
  onClose,
  kycStatus = "unverified",
}) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const actionLoading = useBankStore((s) => s.actionLoading);
  const error = useBankStore((s) => s.error);
  const clearBankError = useBankStore((s) => s.clearBankError);

  const [step, setStep] = useState(1);
  const [startStep, setStartStep] = useState(1);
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

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  useEffect(() => {
    let active = true;

    async function loadAndPrefill() {
      if (!isOpen) {
        stopCamera();
        return;
      }

      setLocalError("");
      setSubmittedSuccess(false);
      setIdDocumentFile(null);
      setSelfieFile(null);
      if (selfiePreviewUrl) {
        URL.revokeObjectURL(selfiePreviewUrl);
        setSelfiePreviewUrl("");
      }
      clearBankError();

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

      const prefilled = buildPrefilledForm(profileRow, subRow, user);
      const nextInitialStep = getFirstIncompleteStep(prefilled);

      setExistingSubmission(subRow);
      setForm(prefilled);
      setStartStep(nextInitialStep);
      setStep(nextInitialStep);
    }

    loadAndPrefill();

    return () => {
      active = false;
    };
  }, [isOpen, profile, user, clearBankError]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (selfiePreviewUrl) URL.revokeObjectURL(selfiePreviewUrl);
    };
  }, [selfiePreviewUrl]);

  if (!isOpen) return null;

  const updateField = (key, value) => {
    setLocalError("");
    if (error) clearBankError();
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const applySelfie = (blobOrFile) => {
    if (!blobOrFile) return;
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
    const file = e.target.files?.[0];
    if (!file) return;
    applySelfie(file);
  };

  const handleNext = () => {
    setLocalError("");

    if (step === 1 && !isStep1Complete(form)) {
      setLocalError(
        "Please fill in the missing required fields: legal first name, legal last name, date of birth, and phone number."
      );
      return;
    }

    if (step === 2 && !isStep2Complete(form)) {
      setLocalError(
        "Please fill in the missing address fields: street address, city, state, and ZIP code."
      );
      return;
    }

    if (step === 1 && isStep2Complete(form)) {
      setStep(3);
      return;
    }

    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleBack = () => {
    setLocalError("");
    if (step === 3 && isStep2Complete(form)) {
      setStep(isStep1Complete(form) ? startStep : 1);
      return;
    }
    setStep((prev) => Math.max(startStep, prev - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!isStep1Complete(form)) {
      setStep(1);
      setLocalError(
        "Please complete your missing personal details before submitting."
      );
      return;
    }

    if (!isStep2Complete(form)) {
      setStep(2);
      setLocalError(
        "Please complete your missing residential address fields before submitting."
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

      await fetchUserData(user.id);
      stopCamera();
      setSubmittedSuccess(true);
    } catch (err) {
      setLocalError(err?.message || "Failed to submit KYC verification.");
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = actionLoading || submitting;
  const activeError = localError || error;
  const missing1 = getMissingStep1Fields(form);
  const missing2 = getMissingStep2Fields(form);

  const stepLabels = {
    1: "Missing Personal Info",
    2: "Missing Address Info",
    3: "ID, Document & Selfie",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kyc-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-mexus-text dark:text-mexus-darkText p-6 shadow-2xl transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue">
              <ShieldCheck className="w-3.5 h-3.5" />
              {submittedSuccess
                ? "Verification Submitted"
                : `Step ${step} of 3 • ${stepLabels[step]}`}
            </span>

            <h2
              id="kyc-modal-title"
              className="text-xl font-bold mt-2 text-mexus-navy dark:text-white"
            >
              {submittedSuccess
                ? "KYC Under Review"
                : kycStatus === "rejected"
                ? "Resubmit Identity Verification"
                : "Verify Your Identity"}
            </h2>

            {!submittedSuccess && (
              <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1 leading-relaxed">
                Saved registration details are already included in your KYC
                payload—only complete what&apos;s still missing below to unlock{" "}
                <strong className="text-mexus-blue">Unlimited</strong> limits.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close KYC modal"
            className="p-2 rounded-xl text-mexus-muted hover:text-mexus-text dark:hover:text-white hover:bg-mexus-background dark:hover:bg-mexus-darkBg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedSuccess ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-mexus-success/10 text-mexus-success flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-mexus-navy dark:text-white">
                Verification Now Pending
              </h3>
              <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted leading-relaxed max-w-xs mx-auto">
                Your saved registration details, ID document, and selfie have
                been submitted for review.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full bg-mexus-blue hover:bg-mexus-navy text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
            >
              Back to Dashboard
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 my-4">
              {[1, 2, 3].map((itemStep) => (
                <div
                  key={itemStep}
                  className={`h-1.5 rounded-full transition-colors ${
                    itemStep <= step
                      ? "bg-mexus-blue"
                      : "bg-mexus-border dark:bg-mexus-darkBorder"
                  }`}
                />
              ))}
            </div>

            {activeError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-mexus-danger/10 border border-mexus-danger/30 text-mexus-danger text-xs font-medium"
              >
                {activeError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {step === 1 && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {missing1.legalFirstName && (
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Legal First Name *
                        </label>
                        <input
                          type="text"
                          value={form.legalFirstName}
                          onChange={(e) =>
                            updateField("legalFirstName", e.target.value)
                          }
                          placeholder="First name"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                        />
                      </div>
                    )}

                    {missing1.legalLastName && (
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Legal Last Name *
                        </label>
                        <input
                          type="text"
                          value={form.legalLastName}
                          onChange={(e) =>
                            updateField("legalLastName", e.target.value)
                          }
                          placeholder="Last name"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {missing1.dateOfBirth && (
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Date of Birth *
                        </label>
                        <input
                          type="date"
                          value={form.dateOfBirth}
                          onChange={(e) =>
                            updateField("dateOfBirth", e.target.value)
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                        />
                      </div>
                    )}

                    {missing1.phoneNumber && (
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          value={form.phoneNumber}
                          onChange={(e) =>
                            updateField("phoneNumber", e.target.value)
                          }
                          placeholder="+1 (555) 019-2834"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  {missing2.streetAddress && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Residential Street Address *
                      </label>
                      <input
                        type="text"
                        value={form.streetAddress}
                        onChange={(e) =>
                          updateField("streetAddress", e.target.value)
                        }
                        placeholder="1200 Market Street"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    {missing2.city && (
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          City *
                        </label>
                        <input
                          type="text"
                          value={form.city}
                          onChange={(e) => updateField("city", e.target.value)}
                          placeholder="Philadelphia"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                        />
                      </div>
                    )}

                    {missing2.state && (
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          State *
                        </label>
                        <input
                          type="text"
                          value={form.state}
                          onChange={(e) => updateField("state", e.target.value)}
                          placeholder="PA"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                        />
                      </div>
                    )}
                  </div>

                  {missing2.zipCode && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        ZIP Code *
                      </label>
                      <input
                        type="text"
                        value={form.zipCode}
                        onChange={(e) => updateField("zipCode", e.target.value)}
                        placeholder="19107"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      />
                    </div>
                  )}
                </>
              )}

              {step === 3 && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        SSN Last 4 Digits *
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        inputMode="numeric"
                        value={form.ssnLast4}
                        onChange={(e) =>
                          updateField(
                            "ssnLast4",
                            e.target.value.replace(/\D/g, "")
                          )
                        }
                        placeholder="1234"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono focus:outline-none focus:border-mexus-blue"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Government ID Type
                      </label>
                      <select
                        value={form.idType}
                        onChange={(e) => updateField("idType", e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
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
                        value={form.idNumber}
                        onChange={(e) => updateField("idNumber", e.target.value)}
                        placeholder="DL-998877"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        ID Expiration *
                      </label>
                      <input
                        type="date"
                        value={form.idExpiration}
                        onChange={(e) =>
                          updateField("idExpiration", e.target.value)
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      />
                    </div>
                  </div>

                  {/* KYC ID Document Upload */}
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Upload KYC Document *
                    </label>
                    <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg p-3.5 text-center cursor-pointer hover:border-mexus-blue transition">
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
                        accept="image/*,application/pdf"
                        onChange={handleDocumentChange}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Selfie Capture / Upload */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold">
                      Selfie Verification *
                    </label>

                    {cameraActive && (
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
                      </div>
                    )}

                    {!selfiePreviewUrl && existingSubmission?.selfie_path && (
                      <p className="text-[11px] text-mexus-success font-medium">
                        Selfie already on file — retake or upload to replace.
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={startCamera}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue text-xs font-semibold hover:bg-mexus-blue hover:text-white transition cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{selfieFile ? "Retake Selfie" : "Use Camera"}</span>
                      </button>

                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold hover:border-mexus-blue transition cursor-pointer">
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Upload Selfie</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="user"
                          onChange={handleSelfieUploadChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                {step > startStep ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold hover:bg-mexus-background dark:hover:bg-mexus-darkBg transition cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      onClose();
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-text dark:hover:text-white transition cursor-pointer"
                  >
                    Remind Me Later
                  </button>
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="flex items-center gap-1.5 bg-mexus-blue hover:bg-mexus-navy text-white font-semibold px-5 py-2.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="flex items-center gap-1.5 bg-mexus-navy hover:bg-mexus-blue disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {isBusy ? "Uploading & Submitting..." : "Submit KYC"}
                    </span>
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}