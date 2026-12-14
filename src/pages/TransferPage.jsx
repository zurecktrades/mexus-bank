import React, { useState } from "react";
import { toast } from "react-toastify";
import {
  Send,
  Globe,
  Building2,
  CheckCircle2,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useBankStore } from "../store/useBankStore";

export default function TransferPage({ onNavigateTab }) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const sendTransfer = useBankStore((s) => s.sendTransfer);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);
  const actionLoading = useBankStore((s) => s.actionLoading);
  const error = useBankStore((s) => s.error);
  const clearBankError = useBankStore((s) => s.clearBankError);

  const [transferMode, setTransferMode] = useState("local"); // 'local' | 'wire'

  // Shared fields
  const [recipientAccount, setRecipientAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  // International Wire fields
  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [bankName, setBankName] = useState("");
  const [swiftBic, setSwiftBic] = useState("");
  const [ibanOrRouting, setIbanOrRouting] = useState("");
  const [destinationCountry, setDestinationCountry] = useState("United Kingdom");
  const [currency, setCurrency] = useState("USD");

  const [localError, setLocalError] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);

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
    clearBankError?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setLastReceipt(null);
    clearBankError?.();

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setLocalError("Enter a valid transfer amount greater than $0.00.");
      return;
    }

    if (transferMode === "local") {
      if (!recipientAccount.trim()) {
        setLocalError("Enter the recipient's account number.");
        return;
      }

      if (
        profile?.account_number &&
        recipientAccount.trim() === profile.account_number
      ) {
        setLocalError("Choose a different recipient account number.");
        return;
      }
    } else {
      if (!beneficiaryName.trim()) {
        setLocalError("Enter the beneficiary's full legal or business name.");
        return;
      }
      if (!bankName.trim()) {
        setLocalError("Enter the receiving bank name.");
        return;
      }
      if (!swiftBic.trim() || swiftBic.trim().length < 8) {
        setLocalError("Enter a valid 8 or 11-character SWIFT / BIC code.");
        return;
      }
      if (!ibanOrRouting.trim()) {
        setLocalError("Enter the beneficiary IBAN or account/routing number.");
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

    if (typeof sendTransfer !== "function") {
      setLocalError("Transfer action is not configured in useBankStore.");
      return;
    }

    const formattedNote =
      transferMode === "wire"
        ? `Intl Wire (${currency}) • ${beneficiaryName.trim()} • ${bankName.trim()} (${swiftBic
            .trim()
            .toUpperCase()})${
            description.trim() ? ` — ${description.trim()}` : ""
          }`
        : description.trim() || "Mexus Local Transfer";

    const res = await sendTransfer({
      transferType: transferMode,
      recipientAccountNumber:
        transferMode === "local"
          ? recipientAccount.trim()
          : ibanOrRouting.trim(),
      beneficiaryName:
        transferMode === "wire" ? beneficiaryName.trim() : undefined,
      bankName: transferMode === "wire" ? bankName.trim() : undefined,
      swiftBic:
        transferMode === "wire" ? swiftBic.trim().toUpperCase() : undefined,
      country: transferMode === "wire" ? destinationCountry : undefined,
      currency: transferMode === "wire" ? currency : "USD",
      amount: parsedAmount,
      description: formattedNote,
    });

    if (res && res.success === false) {
      setLocalError(res.error || "Transfer could not be completed.");
      return;
    }

    if (user?.id) {
      await Promise.all([
        fetchUserData?.(user.id),
        fetchTransactions?.(user.id),
      ]);
    }

    setLastReceipt({
      mode: transferMode,
      amount: parsedAmount,
      recipient:
        transferMode === "local"
          ? recipientAccount.trim()
          : `${beneficiaryName.trim()} (${ibanOrRouting.trim()})`,
      bankInfo:
        transferMode === "wire"
          ? `${bankName.trim()} • ${swiftBic.trim().toUpperCase()} • ${destinationCountry}`
          : null,
      note: formattedNote,
      ref:
        res?.data?.reference ||
        `${transferMode === "wire" ? "WIRE" : "MX"}-${Date.now()
          .toString()
          .slice(-6)}`,
    });

    setAmount("");
    setDescription("");
    toast.success(
      transferMode === "wire"
        ? "International wire transfer submitted."
        : "Local transfer sent successfully."
    );
  };

  const activeError = localError || error;

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
          Send Money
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
            Transfer Limits
          </p>
          <p className="font-semibold text-mexus-navy dark:text-white">
            Tx: {transferLimitLabel} • Max: {maxLimitLabel}
          </p>
        </div>
      </div>

      {/* Transfer Type Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
        <button
          type="button"
          onClick={() => switchMode("local")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
            transferMode === "local"
              ? "bg-mexus-blue text-white shadow-2xs"
              : "text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-navy dark:hover:text-white"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Local Transfer</span>
        </button>

        <button
          type="button"
          onClick={() => switchMode("wire")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
            transferMode === "wire"
              ? "bg-mexus-blue text-white shadow-2xs"
              : "text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-navy dark:hover:text-white"
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>International Wire</span>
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
                {lastReceipt.mode === "wire"
                  ? "International Wire Initiated"
                  : "Local Transfer Completed"}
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
              $
              {lastReceipt.amount.toLocaleString("en-US", {
                minimumFractionDigits: 2,
              })}
            </strong>{" "}
            sent to <span className="font-mono">{lastReceipt.recipient}</span> •
            Ref: <span className="font-mono">{lastReceipt.ref}</span>
          </p>
          {lastReceipt.bankInfo && (
            <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
              {lastReceipt.bankInfo}
            </p>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-5 space-y-4"
      >
        {transferMode === "local" ? (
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
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Beneficiary Full Name *
                </label>
                <input
                  type="text"
                  value={beneficiaryName}
                  onChange={(e) => {
                    setLocalError("");
                    setBeneficiaryName(e.target.value);
                  }}
                  placeholder="e.g. Jane Doe / Acme Ltd"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Destination Country *
                </label>
                <select
                  value={destinationCountry}
                  onChange={(e) => setDestinationCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                >
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="United States">United States</option>
                  <option value="Canada">Canada</option>
                  <option value="Germany">Germany</option>
                  <option value="France">France</option>
                  <option value="United Arab Emirates">
                    United Arab Emirates
                  </option>
                  <option value="Other">Other International</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Receiving Bank Name *
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => {
                    setLocalError("");
                    setBankName(e.target.value);
                  }}
                  placeholder="e.g. Barclays Bank PLC"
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
                    setSwiftBic(e.target.value.toUpperCase());
                  }}
                  placeholder="e.g. BARCGB22"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono uppercase focus:outline-none focus:border-mexus-blue"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1.5">
                  IBAN / International Account Number *
                </label>
                <input
                  type="text"
                  value={ibanOrRouting}
                  onChange={(e) => {
                    setLocalError("");
                    setIbanOrRouting(e.target.value.toUpperCase());
                  }}
                  placeholder="e.g. GB29NWBK60161331926819"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-mono uppercase focus:outline-none focus:border-mexus-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Settlement Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD ($)</option>
                </select>
              </div>
            </div>
          </>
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

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            {transferMode === "wire"
              ? "Wire Purpose / Payment Reference (Optional)"
              : "Note / Description (Optional)"}
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              transferMode === "wire"
                ? "Invoice #1042 or family support"
                : "What is this transfer for?"
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
          />
        </div>

        <button
          type="submit"
          disabled={actionLoading}
          className="w-full flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
        >
          {transferMode === "wire" ? (
            <Globe className="w-4 h-4" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>
            {actionLoading
              ? transferMode === "wire"
                ? "Submitting Wire..."
                : "Sending..."
              : transferMode === "wire"
              ? "Send"
              : "Send"}
          </span>
        </button>
      </form>
    </div>
  );
}