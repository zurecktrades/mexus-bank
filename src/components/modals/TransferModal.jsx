import React, { useEffect, useState } from "react";
import {
  X,
  Send,
  CheckCircle2,
  ShieldAlert,
  BadgeCheck,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";
import { useBankStore } from "../../store/useBankStore";
import { useAuthStore } from "../../store/useAuthStore";

const QUICK_AMOUNTS = [50, 100, 250, 500];

export default function TransferModal({ isOpen, onClose, account }) {
  const profile = useAuthStore((s) => s.profile);

  const sendTransfer = useBankStore((s) => s.sendTransfer);
  const actionLoading = useBankStore((s) => s.actionLoading);
  const error = useBankStore((s) => s.error);
  const lastReceipt = useBankStore((s) => s.lastReceipt);
  const clearBankError = useBankStore((s) => s.clearBankError);
  const clearReceipt = useBankStore((s) => s.clearReceipt);

  const [recipientAccountNumber, setRecipientAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLocalError("");
      setCopiedRef(false);
      clearBankError();
      clearReceipt();
    }
  }, [isOpen, clearBankError, clearReceipt]);

  if (!isOpen) return null;

  const kycStatus = profile?.kyc_status || "unverified";
  const isUnlimited =
    kycStatus === "verified" && account?.single_transfer_limit === null;

  const transferCap =
    account?.single_transfer_limit !== null &&
    account?.single_transfer_limit !== undefined
      ? Number(account.single_transfer_limit)
      : isUnlimited
      ? null
      : 500;

  const availableBalance = Number(account?.balance ?? 0);

  const handleClose = () => {
    clearBankError();
    clearReceipt();
    setLocalError("");
    setRecipientAccountNumber("");
    setAmount("");
    setNote("");
    onClose?.();
  };

  const handleCopyRef = async () => {
    if (!lastReceipt?.reference) return;
    try {
      await navigator.clipboard.writeText(lastReceipt.reference);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      setCopiedRef(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    clearBankError();

    const cleanAcc = recipientAccountNumber.trim();
    const numericAmt = Number(amount);

    if (!/^\d{10}$/.test(cleanAcc)) {
      setLocalError("Enter a valid 10-digit Mexus account number.");
      return;
    }

    if (profile?.account_number && cleanAcc === profile.account_number) {
      setLocalError("You cannot transfer funds to your own account.");
      return;
    }

    if (!Number.isFinite(numericAmt) || numericAmt <= 0) {
      setLocalError("Enter a valid transfer amount greater than $0.00.");
      return;
    }

    if (transferCap !== null && numericAmt > transferCap) {
      setLocalError(
        `Amount exceeds your single transfer limit of $${transferCap.toLocaleString(
          "en-US",
          { minimumFractionDigits: 2 }
        )}. Complete KYC for unlimited transfers.`
      );
      return;
    }

    if (numericAmt > availableBalance) {
      setLocalError("Insufficient available balance for this transfer.");
      return;
    }

    await sendTransfer({
      recipientAccountNumber: cleanAcc,
      amount: numericAmt,
      note,
    });
  };

  const activeError = localError || error;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-mexus-text dark:text-mexus-darkText p-6 shadow-2xl transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2
              id="transfer-modal-title"
              className="text-lg font-bold text-mexus-navy dark:text-white"
            >
              Send Money
            </h2>
            <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
              Instant Mexus-to-Mexus USD transfer • $0.00 Fee
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close transfer modal"
            className="p-2 rounded-xl text-mexus-muted hover:text-mexus-text dark:hover:text-white hover:bg-mexus-background dark:hover:bg-mexus-darkBg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Receipt View After Successful Transfer */}
        {lastReceipt ? (
          <div className="py-5 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-mexus-success/10 text-mexus-success flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-mexus-navy dark:text-white">
                Transfer Successful
              </h3>
              <p className="text-2xl font-bold text-mexus-text dark:text-white mt-1">
                $
                {Number(amount || 0).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
              <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1">
                Sent to Mexus Acct{" "}
                <span className="font-mono font-semibold text-mexus-text dark:text-white">
                  {recipientAccountNumber}
                </span>
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder flex items-center justify-between text-xs">
              <span className="text-mexus-muted dark:text-mexus-darkMuted">
                Reference ID
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-mexus-navy dark:text-white">
                  {lastReceipt.reference}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  aria-label="Copy transaction reference"
                  className="p-1 rounded-lg hover:bg-mexus-white dark:hover:bg-mexus-darkCard text-mexus-blue transition cursor-pointer"
                >
                  {copiedRef ? (
                    <Check className="w-3.5 h-3.5 text-mexus-success" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  clearReceipt();
                  setAmount("");
                  setNote("");
                }}
                className="py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold hover:bg-mexus-background dark:hover:bg-mexus-darkBg transition cursor-pointer"
              >
                Send Another
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="py-2.5 rounded-xl bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Balance & Tier Limit Summary */}
            <div className="p-3.5 rounded-2xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-mexus-muted dark:text-mexus-darkMuted">
                  Available Balance
                </span>
                <span className="font-bold text-mexus-navy dark:text-white">
                  $
                  {availableBalance.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-mexus-border dark:border-mexus-darkBorder">
                <span className="text-mexus-muted dark:text-mexus-darkMuted">
                  Single Transfer Limit
                </span>
                {transferCap === null ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-mexus-success">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Unlimited
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-mexus-warning">
                    <ShieldAlert className="w-3.5 h-3.5" />$
                    {transferCap.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                )}
              </div>
            </div>

            {/* Error Alert */}
            {activeError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-mexus-danger/10 border border-mexus-danger/30 text-mexus-danger text-xs font-medium"
              >
                {activeError}
              </div>
            )}

            {/* Recipient Mexus Account Number */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Recipient Mexus Account Number
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                required
                value={recipientAccountNumber}
                onChange={(e) => {
                  setLocalError("");
                  if (error) clearBankError();
                  setRecipientAccountNumber(
                    e.target.value.replace(/\D/g, "").slice(0, 10)
                  );
                }}
                placeholder="2012345678"
                className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono tracking-wider focus:outline-none focus:border-mexus-blue transition"
              />
            </div>

            {/* Amount (USD) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold">
                  Amount (USD)
                </label>
                {transferCap !== null && (
                  <span className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                    Max ${transferCap.toLocaleString("en-US")}
                  </span>
                )}
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-mexus-muted">
                  $
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => {
                    setLocalError("");
                    if (error) clearBankError();
                    setAmount(e.target.value);
                  }}
                  placeholder="0.00"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-base font-bold focus:outline-none focus:border-mexus-blue transition"
                />
              </div>

              {/* Quick Amount Chips */}
              <div className="grid grid-cols-4 gap-2 mt-2">
                {QUICK_AMOUNTS.map((preset) => {
                  const disabledPreset =
                    (transferCap !== null && preset > transferCap) ||
                    preset > availableBalance;
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={disabledPreset}
                      onClick={() => {
                        setLocalError("");
                        if (error) clearBankError();
                        setAmount(String(preset));
                      }}
                      className="py-1.5 rounded-lg border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg hover:border-mexus-blue disabled:opacity-40 text-xs font-semibold transition cursor-pointer"
                    >
                      ${preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Note / Reference */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Description / Note (Optional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What is this transfer for?"
                className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue transition"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={actionLoading}
              className="w-full flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {actionLoading ? "Sending Transfer..." : "Send Transfer"}
              </span>
              {!actionLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}