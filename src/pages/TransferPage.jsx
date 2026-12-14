import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  Send,
  Plus,
  ShieldAlert,
  CheckCircle2,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useBankStore } from "../store/useBankStore";

export default function TransfersPage({
  initialMode = "send",
  onOpenKyc,
  onNavigateTab,
}) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const sendTransfer = useBankStore((s) => s.sendTransfer);
  const addMoney = useBankStore((s) => s.addMoney);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);
  const actionLoading = useBankStore((s) => s.actionLoading);
  const error = useBankStore((s) => s.error);
  const clearBankError = useBankStore((s) => s.clearBankError);

  const [mode, setMode] = useState(initialMode === "add" ? "add" : "send");
  const [recipientAccount, setRecipientAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [fundingMethod, setFundingMethod] = useState("Instant Bank Link");
  const [localError, setLocalError] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);

  useEffect(() => {
    setMode(initialMode === "add" ? "add" : "send");
    setLocalError("");
    clearBankError?.();
  }, [initialMode, clearBankError]);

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
      : 2500;

  const transferCap =
    account?.single_transfer_limit !== null &&
    account?.single_transfer_limit !== undefined
      ? Number(account.single_transfer_limit)
      : isUnlimited
      ? null
      : 500;

  const maxLimitLabel =
    maxBalanceCap === null
      ? "Unlimited"
      : `$${maxBalanceCap.toLocaleString("en-US", { minimumFractionDigits: 0 })}`;

  const transferLimitLabel =
    transferCap === null
      ? "Unlimited"
      : `$${transferCap.toLocaleString("en-US", { minimumFractionDigits: 0 })}`;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setLocalError("");
    setLastReceipt(null);
    clearBankError?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setLastReceipt(null);
    clearBankError?.();

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setLocalError("Enter a valid amount greater than $0.00.");
      return;
    }

    if (mode === "send") {
      if (!recipientAccount.trim()) {
        setLocalError("Enter the recipient's Mexus account number.");
        return;
      }
      if (
        profile?.account_number &&
        recipientAccount.trim() === profile.account_number
      ) {
        setLocalError("Use Add Money or choose a different recipient account.");
        return;
      }
      if (parsedAmount > numericBalance) {
        setLocalError("Insufficient balance for this transfer.");
        return;
      }
      if (transferCap !== null && parsedAmount > transferCap) {
        setLocalError(
          `Single transfer exceeds your ${transferLimitLabel} limit. Verify KYC to unlock unlimited transfers.`
        );
        return;
      }

      const fn = sendTransfer;
      if (typeof fn !== "function") {
        setLocalError("Transfer action is not configured in useBankStore.");
        return;
      }

      const res = await fn({
        recipientAccountNumber: recipientAccount.trim(),
        amount: parsedAmount,
        description: description.trim() || "Mexus Bank Transfer",
      });

      if (res && res.success === false) {
        setLocalError(res.error || "Transfer could not be completed.");
        return;
      }

      if (user?.id) {
        await Promise.all([fetchUserData(user.id), fetchTransactions(user.id)]);
      }

      setLastReceipt({
        kind: "send",
        amount: parsedAmount,
        target: recipientAccount.trim(),
        note: description.trim() || "Mexus Bank Transfer",
        ref: res?.data?.reference || `MX-${Date.now().toString().slice(-6)}`,
      });
      setAmount("");
      setDescription("");
      toast.success("Transfer sent successfully.");
      return;
    }

    // Add money flow
    if (maxBalanceCap !== null && numericBalance + parsedAmount > maxBalanceCap) {
      setLocalError(
        `Adding $${parsedAmount.toLocaleString()} would exceed your ${maxLimitLabel} balance cap. Verify KYC for unlimited balance.`
      );
      return;
    }

    const addFn = addMoney;
    if (typeof addFn !== "function") {
      setLocalError("Add Money action is not configured in useBankStore.");
      return;
    }

    const res = await addFn({
      amount: parsedAmount,
      method: fundingMethod,
      description: description.trim() || `Deposit via ${fundingMethod}`,
    });

    if (res && res.success === false) {
      setLocalError(res.error || "Unable to add funds.");
      return;
    }

    if (user?.id) {
      await Promise.all([fetchUserData(user.id), fetchTransactions(user.id)]);
    }

    setLastReceipt({
      kind: "add",
      amount: parsedAmount,
      target: fundingMethod,
      note: description.trim() || `Deposit via ${fundingMethod}`,
      ref: res?.data?.reference || `DEP-${Date.now().toString().slice(-6)}`,
    });
    setAmount("");
    setDescription("");
    toast.success("Funds added to your balance.");
  };

  const activeError = localError || error;

  return (
    <div className="space-y-5 pb-8">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mexus-blue">
          MOVING FUNDS
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
          {mode === "send" ? "Send Money" : "Add Money"}
        </h1>
      </div>

      {/* Balance & Limit Bar */}
      <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-mexus-blue/12 text-mexus-blue flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
              Available Balance
            </p>
            <p className="text-lg font-extrabold text-mexus-navy dark:text-white">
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
            Current Limits
          </p>
          <p className="font-semibold text-mexus-navy dark:text-white">
            Max: {maxLimitLabel} • Tx: {transferLimitLabel}
          </p>
        </div>
      </div>

      {!isUnlimited && (
        <div className="rounded-2xl bg-mexus-warning/10 border border-mexus-warning/35 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <ShieldAlert className="w-4 h-4 text-mexus-warning shrink-0 mt-0.5" />
            <p className="text-mexus-text dark:text-mexus-darkText leading-snug">
              Your account is capped at <strong>{maxLimitLabel}</strong> balance
              and <strong>{transferLimitLabel}</strong> per transfer. Verify KYC
              to unlock unlimited limits.
            </p>
          </div>
          {kycStatus !== "pending" && (
            <button
              type="button"
              onClick={onOpenKyc}
              className="shrink-0 bg-mexus-warning text-white text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
            >
              Verify
            </button>
          )}
        </div>
      )}

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
        <button
          type="button"
          onClick={() => switchMode("send")}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            mode === "send"
              ? "bg-mexus-blue text-white"
              : "text-mexus-muted dark:text-mexus-darkMuted"
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send Transfer</span>
        </button>

        <button
          type="button"
          onClick={() => switchMode("add")}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            mode === "add"
              ? "bg-mexus-blue text-white"
              : "text-mexus-muted dark:text-mexus-darkMuted"
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Money</span>
        </button>
      </div>

      {activeError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-mexus-danger/10 border border-mexus-danger/30 text-mexus-danger text-xs font-medium"
        >
          {activeError}
        </div>
      )}

      {lastReceipt && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-mexus-success/10 border border-mexus-success/30 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-mexus-success font-bold text-xs">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {lastReceipt.kind === "send"
                  ? "Transfer Completed"
                  : "Deposit Completed"}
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
          <p className="text-xs text-mexus-text dark:text-mexus-darkText">
            <strong>
              ${lastReceipt.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </strong>{" "}
            {lastReceipt.kind === "send" ? "sent to" : "added via"}{" "}
            <span className="font-mono">{lastReceipt.target}</span> • Ref:{" "}
            <span className="font-mono">{lastReceipt.ref}</span>
          </p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-5 space-y-4"
      >
        {mode === "send" ? (
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Recipient Account Number *
            </label>
            <input
              type="text"
              value={recipientAccount}
              onChange={(e) => {
                setLocalError("");
                setRecipientAccount(e.target.value);
              }}
              placeholder="e.g. 4829104756"
              className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono focus:outline-none focus:border-mexus-blue"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Funding Source
            </label>
            <select
              value={fundingMethod}
              onChange={(e) => setFundingMethod(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
            >
              <option value="Instant Bank Link">Instant Bank Link</option>
              <option value="Linked Debit Card">Linked Debit Card</option>
              <option value="Wire / ACH Deposit">Wire / ACH Deposit</option>
            </select>
          </div>
        )}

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
            {[25, 100, 250, 500].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setLocalError("");
                  setAmount(String(preset));
                }}
                className="px-2.5 py-1 rounded-lg bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder text-[11px] font-semibold hover:border-mexus-blue transition cursor-pointer"
              >
                +${preset}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Note / Description (Optional)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              mode === "send"
                ? "What is this transfer for?"
                : "Deposit reference or note"
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
          />
        </div>

        <button
          type="submit"
          disabled={actionLoading}
          className="w-full flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
        >
          {mode === "send" ? (
            <>
              <Send className="w-4 h-4" />
              <span>{actionLoading ? "Sending..." : "Send Money Now"}</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>{actionLoading ? "Adding Funds..." : "Add Money Now"}</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}