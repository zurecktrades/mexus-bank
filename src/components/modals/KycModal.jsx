import React, { useEffect, useState } from "react";
import {
  X,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Lock,
  CheckCircle2,
} from "lucide-react";
import { useBankStore } from "../../store/useBankStore";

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

export default function KycModal({
  isOpen,
  onClose,
  kycStatus = "unverified",
}) {
  const submitKyc = useBankStore((s) => s.submitKyc);
  const actionLoading = useBankStore((s) => s.actionLoading);
  const error = useBankStore((s) => s.error);
  const clearBankError = useBankStore((s) => s.clearBankError);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [localError, setLocalError] = useState("");
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setLocalError("");
      setSubmittedSuccess(false);
      clearBankError();
    }
  }, [isOpen, clearBankError]);

  if (!isOpen) return null;

  const updateField = (key, value) => {
    setLocalError("");
    if (error) clearBankError();
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleNext = () => {
    setLocalError("");

    if (step === 1) {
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
    }

    if (step === 2) {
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
    }

    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!/^\d{4}$/.test(form.ssnLast4.trim())) {
      setLocalError("Enter the last 4 digits of your SSN or Tax ID.");
      return;
    }

    if (!form.idNumber.trim() || !form.idExpiration) {
      setLocalError("Enter your government ID number and expiration date.");
      return;
    }

    const res = await submitKyc(form);
    if (res.success) {
      setSubmittedSuccess(true);
      setForm(INITIAL_FORM);
    }
  };

  const activeError = localError || error;

  const stepLabels = {
    1: "Basic & Contact Info",
    2: "Residential Address",
    3: "ID & Financial Profile",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kyc-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-mexus-text dark:text-mexus-darkText p-6 shadow-2xl transition-colors">
        {/* Top Header */}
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
                Unverified accounts have a{" "}
                <strong className="text-mexus-text dark:text-white">$2,500</strong>{" "}
                max balance and{" "}
                <strong className="text-mexus-text dark:text-white">$500</strong>{" "}
                single transfer limit. Complete verification to unlock{" "}
                <strong className="text-mexus-blue">Unlimited</strong> limits.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close KYC modal"
            className="p-2 rounded-xl text-mexus-muted hover:text-mexus-text dark:hover:text-white hover:bg-mexus-background dark:hover:bg-mexus-darkBg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Confirmation State Once Submitted */}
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
                Your details are in review. This popup will no longer appear
                automatically on login, and your limits will become unlimited
                once approved.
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
            {/* Tier Comparison Strip */}
            <div className="grid grid-cols-2 gap-2.5 my-4 p-3 rounded-2xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder text-[11px]">
              <div>
                <p className="font-semibold text-mexus-danger">Current Limits</p>
                <p className="text-mexus-muted dark:text-mexus-darkMuted mt-0.5">
                  Max: $2,500 • Tx: $500
                </p>
              </div>
              <div className="border-l border-mexus-border dark:border-mexus-darkBorder pl-2.5">
                <p className="font-semibold text-mexus-success">After Approval</p>
                <p className="text-mexus-muted dark:text-mexus-darkMuted mt-0.5">
                  Unlimited Balance &amp; Transfers
                </p>
              </div>
            </div>

            {/* Step Progress Bar */}
            <div className="grid grid-cols-3 gap-2 mb-4">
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

            {/* Error Box */}
            {activeError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-mexus-danger/10 border border-mexus-danger/30 text-mexus-danger text-xs font-medium"
              >
                {activeError}
              </div>
            )}

            {/* Step Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {step === 1 && (
                <>
                  <div className="grid grid-cols-2 gap-3">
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
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Middle Name
                      </label>
                      <input
                        type="text"
                        value={form.legalMiddleName}
                        onChange={(e) =>
                          updateField("legalMiddleName", e.target.value)
                        }
                        placeholder="Optional"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      />
                    </div>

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
                  </div>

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

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Citizenship / Residency Status
                    </label>
                    <select
                      value={form.citizenshipStatus}
                      onChange={(e) =>
                        updateField("citizenshipStatus", e.target.value)
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    >
                      <option value="us_citizen">U.S. Citizen</option>
                      <option value="resident_alien">
                        U.S. Resident Alien
                      </option>
                      <option value="non_resident">Non-Resident Alien</option>
                    </select>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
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

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Apt / Unit
                      </label>
                      <input
                        type="text"
                        value={form.aptUnit}
                        onChange={(e) => updateField("aptUnit", e.target.value)}
                        placeholder="Suite 300"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      />
                    </div>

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
                  </div>

                  <div className="grid grid-cols-2 gap-3">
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
                  </div>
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

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Employment Status
                      </label>
                      <select
                        value={form.employmentStatus}
                        onChange={(e) =>
                          updateField("employmentStatus", e.target.value)
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      >
                        <option value="Employed">Employed</option>
                        <option value="Self-Employed">Self-Employed</option>
                        <option value="Student">Student</option>
                        <option value="Retired">Retired</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Annual Income
                      </label>
                      <select
                        value={form.annualIncomeRange}
                        onChange={(e) =>
                          updateField("annualIncomeRange", e.target.value)
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      >
                        <option value="Under $25,000">Under $25,000</option>
                        <option value="$25,000 - $50,000">
                          $25,000 - $50,000
                        </option>
                        <option value="$50,000 - $100,000">
                          $50,000 - $100,000
                        </option>
                        <option value="$100,000+">$100,000+</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Source of Funds
                    </label>
                    <select
                      value={form.sourceOfFunds}
                      onChange={(e) =>
                        updateField("sourceOfFunds", e.target.value)
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                    >
                      <option value="Salary / Wages">Salary / Wages</option>
                      <option value="Business Income">Business Income</option>
                      <option value="Savings / Investments">
                        Savings / Investments
                      </option>
                    </select>
                  </div>
                </>
              )}

              {/* Footer Navigation Buttons */}
              <div className="flex items-center justify-between gap-3 pt-2">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((prev) => prev - 1)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold hover:bg-mexus-background dark:hover:bg-mexus-darkBg transition cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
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
                    disabled={actionLoading}
                    className="flex items-center gap-1.5 bg-mexus-navy hover:bg-mexus-blue disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {actionLoading ? "Submitting..." : "Submit KYC"}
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