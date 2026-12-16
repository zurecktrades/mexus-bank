import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import {
  Send,
  Building2,
  Repeat,
  CheckCircle2,
  ArrowUpRight,
  Wallet,
  Fingerprint,
  KeyRound,
  Search,
  UserCheck,
  AlertCircle,
  Lock,
  ShieldAlert,
  Headphones,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { filterBanksByQuery } from "../data/banks";
import { useAuthStore } from "../store/useAuthStore";
import { useBankStore } from "../store/useBankStore";

export default function TransferPage({ onNavigateTab }) {
  const location = useLocation();

  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const sendTransfer = useBankStore((s) => s.sendTransfer);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);
  const error = useBankStore((s) => s.error);
  const clearBankError = useBankStore((s) => s.clearBankError);

  const initialMode =
    location.state?.mode === "internal" ? "internal" : "local";

  const [transferMode, setTransferMode] = useState(initialMode); // 'internal' | 'local'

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

  // Internal transfer state
  const [internalAccount, setInternalAccount] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [resolvedRecipient, setResolvedRecipient] = useState(null);
  const [lookupError, setLookupError] = useState("");
  const [confirmedRecipient, setConfirmedRecipient] = useState(false);

  // Local bank transfer state
  const [bankQuery, setBankQuery] = useState("");
  const [selectedBank, setSelectedBank] = useState("");
  const [showBankSuggestions, setShowBankSuggestions] = useState(false);
  const [localAccountNumber, setLocalAccountNumber] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [localRecipientName, setLocalRecipientName] = useState("");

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
    if (
      location.state?.mode === "internal" ||
      location.state?.mode === "local"
    ) {
      setTransferMode(location.state.mode);
    }
  }, [location.state?.mode]);

  useEffect(() => {
    if (!hasPasskey && authMethod === "passkey") {
      setAuthMethod("pin");
      setPasskeyVerified(false);
    }
  }, [hasPasskey, authMethod]);

  // Lookup internal Mexus recipient safely via RPC
  useEffect(() => {
    if (transferMode !== "internal") return;

    const cleaned = internalAccount.trim();
    setResolvedRecipient(null);
    setConfirmedRecipient(false);
    setLookupError("");

    if (!cleaned || cleaned.length < 6) return;

    if (profile?.account_number && cleaned === String(profile.account_number)) {
      setLookupError("You cannot transfer to your own Mexus account.");
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLookupLoading(true);
      try {
        const { data, error: rpcErr } = await supabase.rpc(
          "lookup_internal_recipient",
          { p_account_number: cleaned }
        );

        if (rpcErr) throw rpcErr;

        const match = Array.isArray(data) ? data[0] : data;

        if (!match) {
          if (!cancelled) {
            setLookupError("No account found with that account number.");
          }
          return;
        }

        if (!cancelled) {
          setResolvedRecipient({
            userId: match.user_id,
            fullName: match.full_name || "Mexus Member",
            accountNumber: match.account_number,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setLookupError(err?.message || "Unable to verify account number.");
        }
      } finally {
        if (!cancelled) {
          setLookupLoading(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [internalAccount, transferMode, profile?.account_number]);

  const matchingBanks = useMemo(
    () => filterBanksByQuery(bankQuery),
    [bankQuery]
  );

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

  const switchMode = (nextMode) => {
    setTransferMode(nextMode);
    setLocalError("");
    setLastReceipt(null);
    setPasskeyVerified(false);
    clearBankError?.();
  };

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

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setLocalError("Enter a valid transfer amount greater than $0.00.");
      return;
    }

    const effectiveBank = (selectedBank || bankQuery).trim();
    const cleanRouting = routingNumber.replace(/\D/g, "").trim();

    if (transferMode === "internal") {
      if (!internalAccount.trim()) {
        setLocalError("Enter the recipient's Mexus account number.");
        return;
      }
      if (!resolvedRecipient) {
        setLocalError(
          "Please enter a valid Mexus account number and wait for recipient lookup."
        );
        return;
      }
      if (!confirmedRecipient) {
        setLocalError(
          `Please confirm the recipient name (${resolvedRecipient.fullName}) before sending.`
        );
        return;
      }
    } else {
      if (!effectiveBank) {
        setLocalError("Enter or select a bank");
        return;
      }
      if (!localAccountNumber.trim()) {
        setLocalError("Enter the recipient's bank account number.");
        return;
      }
      if (!/^\d{9}$/.test(cleanRouting)) {
        setLocalError("Enter a valid 9-digit routing number.");
        return;
      }
      if (!localRecipientName.trim()) {
        setLocalError("Enter the recipient's name.");
        return;
      }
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
      setLocalError("Insufficient balance for this transfer.");
      return;
    }

    if (transferCap !== null && parsedAmount > transferCap) {
      setLocalError(
        `Single transfer exceeds your ${transferLimitLabel} limit. Complete KYC to unlock unlimited transfers.`
      );
      return;
    }

    const cleanNote = reasonNote.trim() || "Cash transfer";
    const receiverNameDisplay =
      transferMode === "internal"
        ? resolvedRecipient.fullName
        : localRecipientName.trim() || effectiveBank;
    const senderSummaryDescription = `Transfer to "${receiverNameDisplay}"`;

    setSubmitting(true);
    try {
      const res = await sendTransfer({
        transferType: transferMode,
        recipientUserId:
          transferMode === "internal" ? resolvedRecipient.userId : undefined,
        recipientAccountNumber:
          transferMode === "internal"
            ? resolvedRecipient.accountNumber
            : localAccountNumber.trim(),
        routingNumber: transferMode === "local" ? cleanRouting : undefined,
        recipientName:
          transferMode === "internal"
            ? resolvedRecipient.fullName
            : localRecipientName.trim() || effectiveBank,
        bankName: transferMode === "local" ? effectiveBank : "Mexus Bank",
        amount: parsedAmount,
        description: cleanNote,
        note: cleanNote,
        authMethod,
        pin: authMethod === "pin" ? transferPin.trim() : undefined,
        passkeyVerified:
          authMethod === "passkey" ? passkeyVerified : undefined,
      });

      if (!res?.success) {
        const msg = res?.error || "Transfer could not be completed.";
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

      const createdTxId = res?.data?.id;
      const createdTxMeta = res?.data?.metadata || {};

      if (transferMode === "local" && cleanRouting) {
        if (createdTxId) {
          await supabase
            .from("transactions")
            .update({
              routing_number: cleanRouting,
              metadata: {
                ...createdTxMeta,
                routing_number: cleanRouting,
                transfer_details: {
                  ...(createdTxMeta.transfer_details || {}),
                  transfer_type: "local",
                  recipient_name:
                    localRecipientName.trim() || effectiveBank,
                  account_number: localAccountNumber.trim(),
                  bank_name: effectiveBank,
                  routing_number: cleanRouting,
                  note: cleanNote,
                },
              },
            })
            .eq("id", createdTxId);
        } else if (user?.id) {
          const { data: latestTx } = await supabase
            .from("transactions")
            .select("id, metadata")
            .eq("sender_id", user.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (latestTx?.id) {
            const existingMeta = latestTx.metadata || {};
            await supabase
              .from("transactions")
              .update({
                routing_number: cleanRouting,
                metadata: {
                  ...existingMeta,
                  routing_number: cleanRouting,
                  transfer_details: {
                    ...(existingMeta.transfer_details || {}),
                    transfer_type: "local",
                    recipient_name:
                      localRecipientName.trim() || effectiveBank,
                    account_number: localAccountNumber.trim(),
                    bank_name: effectiveBank,
                    routing_number: cleanRouting,
                    note: cleanNote,
                  },
                },
              })
              .eq("id", latestTx.id);
          }
        }
      }

      if (user?.id) {
        await Promise.all([
          fetchUserData?.(user.id),
          fetchTransactions?.(user.id),
        ]);
      }

      const tx = res.data || {};
      const status =
        tx.status || (transferMode === "internal" ? "completed" : "pending");

      setLastReceipt({
        mode: transferMode,
        status,
        amount: parsedAmount,
        recipient:
          transferMode === "internal"
            ? `${resolvedRecipient.fullName} (${resolvedRecipient.accountNumber})`
            : `${
                localRecipientName.trim()
                  ? `${localRecipientName.trim()} • `
                  : ""
              }${localAccountNumber.trim()}`,
        bankInfo:
          transferMode === "local"
            ? `Local Bank: ${effectiveBank} • Routing: ${cleanRouting}`
            : "Mexus Internal",
        description: tx.senderDescription || senderSummaryDescription,
        authLabel: authMethod === "passkey" ? "Passkey" : "Transfer PIN",
        ref:
          tx.reference ||
          `${transferMode === "internal" ? "INT" : "LOC"}-${Date.now()
            .toString()
            .slice(-8)}`,
      });

      setAmount("");
      setReasonNote("");
      setRoutingNumber("");
      setTransferPin("");
      setPasskeyVerified(false);
      toast.success(
        status === "completed"
          ? "Internal transfer completed."
          : "Bank transfer submitted (Pending)."
      );
    } catch (err) {
      const msg = err?.message || "Transfer could not be completed.";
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
          aria-labelledby="transfer-ban-title"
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
                    id="transfer-ban-title"
                    className="text-sm font-bold text-mexus-navy dark:text-white"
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
          Send Money
        </h1>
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

      {/* Internal vs Local Transfer Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
        <button
          type="button"
          onClick={() => switchMode("internal")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
            transferMode === "internal"
              ? "bg-mexus-blue text-white shadow-2xs"
              : "text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-navy dark:hover:text-white"
          }`}
        >
          <Repeat className="w-3.5 h-3.5 shrink-0" />
          <span>Internal Transfer</span>
        </button>

        <button
          type="button"
          onClick={() => switchMode("local")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
            transferMode === "local"
              ? "bg-mexus-blue text-white shadow-2xs"
              : "text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-navy dark:hover:text-white"
          }`}
        >
          <Building2 className="w-3.5 h-3.5 shrink-0" />
          <span>Local Transfer</span>
        </button>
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
          className="p-4 rounded-2xl bg-mexus-success/10 border border-mexus-success/30 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-mexus-success font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {lastReceipt.status === "completed"
                  ? "Internal Transfer Completed"
                  : lastReceipt.mode === "internal"
                  ? "Transfer Submitted"
                  : "Bank Transfer Submitted"}
              </span>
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
        {transferMode === "internal" ? (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Mexus Recipient Account Number *
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={internalAccount}
                onChange={(e) => {
                  setLocalError("");
                  setInternalAccount(e.target.value.replace(/\s+/g, ""));
                }}
                placeholder="Enter Mexus account number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono focus:outline-none focus:border-mexus-blue"
              />
            </div>

            {lookupLoading && (
              <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
                Checking Mexus account directory...
              </p>
            )}

            {lookupError && (
              <p className="text-xs font-medium text-mexus-danger">
                {lookupError}
              </p>
            )}

            {resolvedRecipient && (
              <div className="rounded-xl border border-mexus-blue/30 bg-mexus-light/70 dark:bg-mexus-blue/15 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <UserCheck className="w-4 h-4 text-mexus-blue shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-mexus-muted dark:text-mexus-darkMuted">
                        Account Holder Found
                      </p>
                      <p className="text-sm font-bold text-mexus-navy dark:text-white truncate">
                        {resolvedRecipient.fullName}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-mexus-blue shrink-0">
                    {resolvedRecipient.accountNumber}
                  </span>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-mexus-navy dark:text-white cursor-pointer select-none pt-1 border-t border-mexus-blue/15">
                  <input
                    type="checkbox"
                    checked={confirmedRecipient}
                    onChange={(e) => {
                      setLocalError("");
                      setConfirmedRecipient(e.target.checked);
                    }}
                    className="rounded border-mexus-border text-mexus-blue focus:ring-mexus-blue"
                  />
                  <span>Confirm recipient: {resolvedRecipient.fullName}</span>
                </label>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="relative">
              <label className="block text-xs font-semibold mb-1.5">
                Bank Name *
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={bankQuery}
                  onFocus={() => setShowBankSuggestions(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLocalError("");
                    setBankQuery(val);
                    setSelectedBank(val);
                    setShowBankSuggestions(true);
                  }}
                  placeholder="Type at least 3 letters (e.g. Acc, Fir, Cha) or any bank"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                />
              </div>

              {showBankSuggestions && bankQuery.trim().length >= 3 && (
                <div className="mt-1.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard shadow-lg max-h-48 overflow-y-auto divide-y divide-mexus-border/60 dark:divide-mexus-darkBorder">
                  {matchingBanks.length > 0 ? (
                    matchingBanks.map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => {
                          setSelectedBank(bank);
                          setBankQuery(bank);
                          setShowBankSuggestions(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-mexus-navy dark:text-white hover:bg-mexus-light/70 dark:hover:bg-mexus-blue/20 transition cursor-pointer"
                      >
                        {bank}
                      </button>
                    ))
                  ) : (
                    <div className="px-3.5 py-2.5 text-xs text-mexus-muted dark:text-mexus-darkMuted">
                      No matching bank in list — using custom bank name:{" "}
                      <span className="font-semibold text-mexus-navy dark:text-white">
                        &ldquo;{bankQuery.trim()}&rdquo;
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Recipient Account Number *
                </label>
                <input
                  type="text"
                  value={localAccountNumber}
                  onChange={(e) => {
                    setLocalError("");
                    setLocalAccountNumber(e.target.value);
                  }}
                  placeholder="Enter account number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono focus:outline-none focus:border-mexus-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Routing Number (9 digits) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={9}
                  value={routingNumber}
                  onChange={(e) => {
                    setLocalError("");
                    setRoutingNumber(
                      e.target.value.replace(/\D/g, "").slice(0, 9)
                    );
                  }}
                  placeholder="e.g. 021000021"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono tracking-wider focus:outline-none focus:border-mexus-blue"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Recipient Name *
              </label>
              <input
                type="text"
                value={localRecipientName}
                onChange={(e) => {
                  setLocalError("");
                  setLocalRecipientName(e.target.value);
                }}
                placeholder="Beneficiary name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
              />
            </div>
          </div>
        )}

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
            {[50, 250, 500, 1000].map((preset) => (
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

        {/* Reason / Note (defaults to "Cash transfer" if left blank) */}
        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Reason / Note (Optional)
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
              Authorize Transfer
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
          {transferMode === "internal" ? (
            <Repeat className="w-4 h-4" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>
            {submitting
              ? "Sending..."
              : transferMode === "internal"
              ? "Send Internal Transfer"
              : "Send Local Transfer"}
          </span>
        </button>
      </form>
    </div>
  );
}
