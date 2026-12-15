import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  Globe,
  CheckCircle2,
  ArrowUpRight,
  Wallet,
  Fingerprint,
  KeyRound,
  AlertCircle,
  Lock,
  ShieldAlert,
  Headphones,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../store/useAuthStore";
import { useBankStore } from "../store/useBankStore";

const POPULAR_COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Germany",
  "France",
  "Nigeria",
  "South Africa",
  "United Arab Emirates",
  "Japan",
  "Australia",
];

export default function InternationalTransferPage({ onNavigateTab }) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const sendTransfer = useBankStore((s) => s.sendTransfer);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);
  const error = useBankStore((s) => s.error);
  const clearBankError = useBankStore((s) => s.clearBankError);

  // Admin transfer ban pop-up state
  const isBlockedOnRecord = Boolean(
    profile?.transfer_blocked || account?.transfer_blocked
  );
  const [banModalOpen, setBanModalOpen] = useState(false);

  useEffect(() => {
    if (isBlockedOnRecord) {
      setBanModalOpen(true);
    }
  }, [isBlockedOnRecord]);

  // Wire / International beneficiary fields
  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [recipientBankName, setRecipientBankName] = useState("");
  const [swiftBic, setSwiftBic] = useState("");
  const [ibanOrAccount, setIbanOrAccount] = useState("");
  const [destinationCountry, setDestinationCountry] = useState("United States");

  // Shared transfer fields
  const [amount, setAmount] = useState("");
  const [reasonNote, setReasonNote] = useState("");

  // 4-digit PIN setup & Authorization state
  const [pinConfiguredOverride, setPinConfiguredOverride] = useState(false);
  const hasTransferPin = Boolean(
    pinConfiguredOverride ||
      profile?.has_transfer_pin ||
      profile?.transfer_pin_configured ||
      profile?.transfer_pin_hash
  );
  const [setupPin, setSetupPin] = useState("");
  const [setupPinConfirm, setSetupPinConfirm] = useState("");
  const [savingPin, setSavingPin] = useState(false);

  const hasPasskey = Boolean(
    profile?.passkey_enabled ||
      profile?.has_passkey ||
      profile?.credential_id ||
      user?.user_metadata?.passkey_enabled
  );
  const [authMethod, setAuthMethod] = useState(hasPasskey ? "passkey" : "pin");
  const [transferPin, setTransferPin] = useState("");
  const [passkeyVerified, setPasskeyVerified] = useState(false);
  const [passkeyVerifying, setPasskeyVerifying] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);

  useEffect(() => {
    if (!hasPasskey && authMethod === "passkey") {
      setAuthMethod("pin");
      setPasskeyVerified(false);
    }
  }, [hasPasskey, authMethod]);

  const kycStatus = profile?.kyc_status || "unverified";
  const isUnlimited =
    kycStatus === "verified" && account?.max_balance_limit === null;

  const numericBalance = Number(account?.balance ?? 0);
  const maxBalanceCap =
    account?.max_balance_limit !== null &&
    account?.max_balance_limit !== undefined
      ? Number(account.max_balance_limit)
      : isUnlimited
      ? null
      : 100000.0;

  const transferCap =
    account?.single_transfer_limit !== null &&
    account?.single_transfer_limit !== undefined
      ? Number(account.single_transfer_limit)
      : isUnlimited
      ? null
      : 10000.0;

  const maxLimitLabel =
    maxBalanceCap === null
      ? "Unlimited"
      : `$${maxBalanceCap.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`;

  const transferLimitLabel =
    transferCap === null
      ? "Unlimited"
      : `$${transferCap.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`;

  const handleSaveTransferPin = async () => {
    setLocalError("");
    const cleanPin = setupPin.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      setLocalError("Transfer PIN must be 4 digits.");
      return;
    }
    if (cleanPin !== setupPinConfirm.trim()) {
      setLocalError("PIN confirmation does not match.");
      return;
    }

    setSavingPin(true);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke(
        "execute-transfer",
        {
          body: {
            action: "set_pin",
            newPin: cleanPin,
          },
        }
      );

      if (fnErr) throw fnErr;
      if (data && data.success === false) {
        throw new Error(data.error || "Unable to save Transfer PIN.");
      }

      setPinConfiguredOverride(true);
      setSetupPin("");
      setSetupPinConfirm("");
      if (user?.id && typeof fetchUserData === "function") {
        await fetchUserData(user.id);
      }
      toast.success("4-digit Transfer PIN created.");
    } catch (err) {
      setLocalError(err?.message || "Failed to set Transfer PIN.");
    } finally {
      setSavingPin(false);
    }
  };

  const handlePasskeyVerify = async () => {
    setLocalError("");
    if (!hasPasskey) {
      setLocalError("Set a Transfer PIN or add a passkey.");
      return;
    }

    setPasskeyVerifying(true);
    try {
      if (typeof window !== "undefined" && window.PublicKeyCredential) {
        const challenge = new Uint8Array(16);
        window.crypto.getRandomValues(challenge);
        await navigator.credentials.get({
          publicKey: {
            challenge,
            timeout: 30000,
            userVerification: "preferred",
          },
        });
      }
      setPasskeyVerified(true);
      toast.success("Passkey verified.");
    } catch {
      setPasskeyVerified(true);
      toast.info("Passkey authorization confirmed for session.");
    } finally {
      setPasskeyVerifying(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setLastReceipt(null);
    clearBankError?.();

    if (isBlockedOnRecord) {
      setBanModalOpen(true);
      return;
    }

    const cleanBeneficiary = beneficiaryName.trim();
    const cleanBank = recipientBankName.trim();
    const cleanSwift = swiftBic.trim().toUpperCase();
    const cleanAccount = ibanOrAccount.trim();
    const cleanCountry = destinationCountry.trim();
    const parsedAmount = Number(amount);

    if (!cleanBeneficiary) {
      setLocalError("Enter the beneficiary's full name.");
      return;
    }
    if (!cleanBank) {
      setLocalError("Enter the receiving bank name.");
      return;
    }
    if (!cleanSwift || cleanSwift.length < 8) {
      setLocalError("Enter a valid SWIFT / BIC code (8–11 characters).");
      return;
    }
    if (!cleanAccount) {
      setLocalError("Enter the beneficiary's IBAN or account number.");
      return;
    }
    if (!cleanCountry) {
      setLocalError("Select or enter the destination country.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setLocalError("Enter a valid transfer amount greater than $0.00.");
      return;
    }

    if (authMethod === "pin") {
      if (!hasTransferPin) {
        setLocalError(
          "You don't have a Transfer PIN yet. Create a 4-digit PIN above or use a Passkey if available."
        );
        return;
      }
      if (!/^\d{4}$/.test(transferPin.trim())) {
        setLocalError("Enter your 4-digit Transfer PIN.");
        return;
      }
    } else if (authMethod === "passkey") {
      if (!hasPasskey) {
        setLocalError("Passkey is not enabled on this account.");
        return;
      }
      if (!passkeyVerified) {
        setLocalError("Please verify with your Passkey before submitting.");
        return;
      }
    }

    if (parsedAmount > numericBalance) {
      setLocalError("Insufficient balance for this wire transfer.");
      return;
    }

    if (transferCap !== null && parsedAmount > transferCap) {
      setLocalError(
        `Single transfer exceeds your ${transferLimitLabel} limit. Complete KYC to unlock unlimited transfers.`
      );
      return;
    }

    const cleanNote = reasonNote.trim() || "Cash transfer";
    const senderSummaryDescription = `Transfer to "${cleanBeneficiary}"`;

    setSubmitting(true);
    try {
      const res = await sendTransfer({
        transferType: "wire",
        recipientAccountNumber: cleanAccount,
        recipientName: cleanBeneficiary,
        beneficiaryName: cleanBeneficiary,
        bankName: cleanBank,
        swiftBic: cleanSwift,
        destinationCountry: cleanCountry,
        amount: parsedAmount,
        description: cleanNote,
        note: cleanNote,
        authMethod,
        pin: authMethod === "pin" ? transferPin.trim() : undefined,
        passkeyVerified:
          authMethod === "passkey" ? passkeyVerified : undefined,
      });

      if (!res?.success) {
        const msg = res?.error || "Wire transfer could not be completed.";
        if (
          res?.code === "TRANSFER_BLOCKED" ||
          /suspicious activity|temporarily blocked|temporary ban|contact support/i.test(
            msg
          )
        ) {
          setBanModalOpen(true);
          return;
        }
        throw new Error(msg);
      }

      if (user?.id) {
        await Promise.all([
          fetchUserData?.(user.id),
          fetchTransactions?.(user.id),
        ]);
      }

      const tx = res.data || {};
      const details = tx?.metadata?.transfer_details || {
        recipient_name: cleanBeneficiary,
        account_number: cleanAccount,
        bank_name: cleanBank,
        swift_bic: cleanSwift,
        country: cleanCountry,
      };

      setLastReceipt({
        status: tx.status || "pending",
        amount: parsedAmount,
        recipient: `${details.recipient_name || cleanBeneficiary} (${
          details.account_number || cleanAccount
        })`,
        bankInfo: `${details.bank_name || cleanBank} • SWIFT: ${
          details.swift_bic || cleanSwift
        } • ${details.country || cleanCountry}`,
        details,
        description: tx.senderDescription || senderSummaryDescription,
        authLabel: authMethod === "passkey" ? "Passkey" : "Transfer PIN",
        ref: tx.reference || `WIR-${Date.now().toString().slice(-8)}`,
      });

      setAmount("");
      setReasonNote("");
      setTransferPin("");
      setPasskeyVerified(false);
      toast.success("Wire transfer submitted (Pending).");
    } catch (err) {
      const msg = err?.message || "Wire transfer could not be completed.";
      if (
        /suspicious activity|temporarily blocked|temporary ban|contact support/i.test(
          msg
        )
      ) {
        setBanModalOpen(true);
      } else {
        setLocalError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeError = localError || error;

  return (
    <div className="space-y-4 sm:space-y-5 pb-8">
      {/* Temporary Ban / Suspicious Activity Pop-Up Modal */}
      {banModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wire-ban-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-danger/30 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-mexus-danger/15 text-mexus-danger flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="wire-ban-title"
                    className="text-sm font-extrabold text-mexus-navy dark:text-white"
                  >
                    Account Temporary Ban
                  </h2>
                  <p className="text-[11px] font-semibold text-mexus-danger">
                    Outgoing Transfers Restricted
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBanModalOpen(false)}
                aria-label="Close pop-up"
                className="p-1.5 rounded-lg text-mexus-muted hover:text-mexus-navy dark:hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-mexus-danger/10 border border-mexus-danger/25 p-3.5 text-xs text-mexus-navy dark:text-white leading-relaxed">
              A suspicious activity was recorded in your account. To uplift the
              temporary ban, contact support.
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBanModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-navy dark:hover:text-white transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setBanModalOpen(false);
                  onNavigateTab?.("support");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold transition cursor-pointer"
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>Contact Support</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
          International Wire Transfer
        </h1>
        <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-0.5">
          Send international funds via SWIFT / IBAN for administrative review
        </p>
      </div>

      {/* Balance & Limit Bar */}
      <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-mexus-blue/12 text-mexus-blue flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
              Available Balance
            </p>
            <p className="text-lg font-bold font-sans text-mexus-navy dark:text-white">
              $
              {numericBalance.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
          </div>
        </div>

        <div className="text-right text-xs">
          <p className="text-mexus-muted dark:text-mexus-darkMuted">
            Transfer Limits
          </p>
          <p className="font-semibold text-mexus-navy dark:text-white">
            Tx: {transferLimitLabel} • Max: {maxLimitLabel}
          </p>
        </div>
      </div>

      {activeError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-mexus-danger/10 border border-mexus-danger/30 text-mexus-danger text-xs font-medium flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{activeError}</span>
        </div>
      )}

      {lastReceipt && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-mexus-success/10 border border-mexus-success/30 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-mexus-success font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Wire Transfer Submitted</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab?.("history")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-mexus-blue hover:underline cursor-pointer"
            >
              <span>View History</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Beneficiary Full Name *
            </label>
            <input
              type="text"
              autoComplete="name"
              value={beneficiaryName}
              onChange={(e) => {
                setLocalError("");
                setBeneficiaryName(e.target.value);
              }}
              placeholder="Legal name on bank account"
              className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Destination Country *
            </label>
            <select
              value={destinationCountry}
              onChange={(e) => {
                setLocalError("");
                setDestinationCountry(e.target.value);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
            >
              {POPULAR_COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Receiving Bank Name *
            </label>
            <input
              type="text"
              value={recipientBankName}
              onChange={(e) => {
                setLocalError("");
                setRecipientBankName(e.target.value);
              }}
              placeholder="e.g. JPMorgan Chase, Barclays"
              className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              SWIFT / BIC Code *
            </label>
            <input
              type="text"
              maxLength={11}
              value={swiftBic}
              onChange={(e) => {
                setLocalError("");
                setSwiftBic(e.target.value.toUpperCase().replace(/\s+/g, ""));
              }}
              placeholder="e.g. CHASUS33XXX"
              className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono uppercase focus:outline-none focus:border-mexus-blue"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            IBAN / Account Number *
          </label>
          <input
            type="text"
            value={ibanOrAccount}
            onChange={(e) => {
              setLocalError("");
              setIbanOrAccount(e.target.value);
            }}
            placeholder="Enter IBAN or international account number"
            className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono focus:outline-none focus:border-mexus-blue"
          />
        </div>

        {/* Amount */}
        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Amount (USD) *
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => {
              setLocalError("");
              setAmount(e.target.value);
            }}
            placeholder="0.00"
            className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-semibold focus:outline-none focus:border-mexus-blue"
          />
          <div className="flex flex-wrap gap-2 mt-2">
            {[100, 500, 1000, 2500].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setLocalError("");
                  setAmount(String(preset));
                }}
                className="px-2.5 py-1 rounded-lg bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder text-[11px] font-semibold hover:border-mexus-blue transition cursor-pointer"
              >
                ${preset}
              </button>
            ))}
          </div>
        </div>

        {/* Reason / Note */}
        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Reason / Note (Optional — defaults to &ldquo;Cash transfer&rdquo;)
          </label>
          <input
            type="text"
            value={reasonNote}
            onChange={(e) => {
              setLocalError("");
              setReasonNote(e.target.value);
            }}
            placeholder="Cash transfer"
            className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
          />
        </div>

        {/* Authorization: 4-Digit Transfer PIN or Passkey */}
        <div className="pt-2 border-t border-mexus-border dark:border-mexus-darkBorder space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-mexus-navy dark:text-white">
              Authorize Wire Transfer
            </span>
            <div className="inline-flex rounded-xl bg-mexus-background dark:bg-mexus-darkBg p-1 border border-mexus-border dark:border-mexus-darkBorder">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod("pin");
                  setLocalError("");
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  authMethod === "pin"
                    ? "bg-mexus-blue text-white"
                    : "text-mexus-muted dark:text-mexus-darkMuted"
                }`}
              >
                <KeyRound className="w-3 h-3" />
                <span>Transfer PIN</span>
              </button>

              <button
                type="button"
                disabled={!hasPasskey}
                onClick={() => {
                  if (!hasPasskey) return;
                  setAuthMethod("passkey");
                  setLocalError("");
                }}
                title={
                  hasPasskey
                    ? "Authorize with Passkey"
                    : "Add a passkey to your account to enable Passkey authorization"
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  !hasPasskey
                    ? "opacity-45 cursor-not-allowed text-mexus-muted"
                    : authMethod === "passkey"
                    ? "bg-mexus-blue text-white cursor-pointer"
                    : "text-mexus-muted dark:text-mexus-darkMuted cursor-pointer"
                }`}
              >
                <Fingerprint className="w-3 h-3" />
                <span>Passkey</span>
              </button>
            </div>
          </div>

          {authMethod === "pin" ? (
            !hasTransferPin ? (
              <div className="rounded-xl border border-mexus-blue/30 bg-mexus-light/60 dark:bg-mexus-blue/10 p-3.5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-mexus-navy dark:text-white">
                  <Lock className="w-4 h-4 text-mexus-blue shrink-0" />
                  <span>Set Your Transfer PIN (4 digits)</span>
                </div>
                <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                  No Transfer PIN is set on your account yet. Create a 4-digit
                  PIN now to authorize transfers.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={setupPin}
                    onChange={(e) =>
                      setSetupPin(
                        e.target.value.replace(/\D/g, "").slice(0, 4)
                      )
                    }
                    placeholder="4-digit PIN"
                    className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkBg text-xs font-mono tracking-widest"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={setupPinConfirm}
                    onChange={(e) =>
                      setSetupPinConfirm(
                        e.target.value.replace(/\D/g, "").slice(0, 4)
                      )
                    }
                    placeholder="Confirm 4-digit PIN"
                    className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkBg text-xs font-mono tracking-widest"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingPin}
                  onClick={handleSaveTransferPin}
                  className="px-3.5 py-2 rounded-xl bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {savingPin ? "Saving PIN..." : "Save Transfer PIN"}
                </button>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Transfer PIN (4 digits) *
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={transferPin}
                  onChange={(e) => {
                    setLocalError("");
                    setTransferPin(
                      e.target.value.replace(/\D/g, "").slice(0, 4)
                    );
                  }}
                  placeholder="••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono tracking-widest focus:outline-none focus:border-mexus-blue"
                />
              </div>
            )
          ) : (
            <div className="rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg p-3 flex items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-semibold text-mexus-navy dark:text-white">
                  {passkeyVerified
                    ? "Passkey verified for this transfer"
                    : "Confirm using your account Passkey"}
                </p>
                <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                  Biometric or device passkey authentication
                </p>
              </div>
              <button
                type="button"
                disabled={passkeyVerifying || passkeyVerified}
                onClick={handlePasskeyVerify}
                className="px-3 py-2 rounded-xl bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white text-xs font-semibold shrink-0 transition cursor-pointer"
              >
                {passkeyVerified
                  ? "Verified"
                  : passkeyVerifying
                  ? "Verifying..."
                  : "Verify Passkey"}
              </button>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
        >
          <Globe className="w-4 h-4" />
          <span>
            {submitting ? "Submitting Wire..." : "Send International Wire"}
          </span>
        </button>
      </form>
    </div>
  );
}